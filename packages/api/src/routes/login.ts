import crypto from "crypto";
import { app, db, SESSION_LIFETIME } from "..";
import type { Request, Response } from "express";
import { botReq } from "./internal/ws";
import type { Collection } from "mongodb";
import { badRequest, isAuthenticated, requireAuth } from "../utils";
import { RateLimiter } from "../middlewares/ratelimit";

let _pendingLogins: Collection | null = null;
let _sessions: Collection | null = null;

async function pendingLogins() {
	if (!_pendingLogins) _pendingLogins = (await db).collection("pending_logins");
	return _pendingLogins;
}

async function sessions() {
	if (!_sessions) _sessions = (await db).collection("sessions");
	return _sessions;
}

class BeginReqBody {
	user!: string;
}

class CompleteReqBody {
	user!: string;
	nonce!: string;
	code!: string;
}

const beginRatelimiter = new RateLimiter("/login/begin", { limit: 10, timeframe: 300 });
const completeRatelimiter = new RateLimiter("/login/complete", { limit: 5, timeframe: 30 });

app.post(
	"/login/begin",
	(...args) => beginRatelimiter.execute(...args),
	requireAuth({ noAuthOnly: true }),
	async (req: Request, res: Response) => {
		if (typeof (await isAuthenticated(req)) == "string") return res.status(403).send({ error: "You are already authenticated" });
		const body = req.body as BeginReqBody;
		if (!body.user || typeof body.user != "string") return badRequest(res);
		const r = await botReq("requestLogin", { user: body.user.toLowerCase() });
		if (!r.success) return res.status(r.statusCode ?? 500).send(JSON.stringify({ error: r.error }, null, 4));
		res.status(200).send({ success: true, nonce: r["nonce"], code: r["code"], uid: r["uid"] });
	},
);

app.post(
	"/login/complete",
	(...args) => completeRatelimiter.execute(...args),
	requireAuth({ noAuthOnly: true }),
	async (req: Request, res: Response) => {
		const body = req.body as CompleteReqBody;
		if (!body.user || typeof body.user != "string" || !body.nonce || typeof body.nonce != "string" || !body.code || typeof body.code != "string") return badRequest(res);

		const loginAttempt = await (
			await pendingLogins()
		).findOne({
			code: body.code,
			user: body.user,
			nonce: body.nonce,
			exchanged: false,
			invalid: false,
			expires: { $gt: Date.now() },
		});

		if (!loginAttempt) return res.status(404).send({ error: "The provided login info could not be found." });
		if (!loginAttempt["confirmed"]) {
			return res.status(400).send({ error: "This code is not yet valid." });
		}

		const sessionToken = crypto.randomBytes(48).toString("base64").replace(/=/g, "");

		await Promise.all([
			(await sessions()).insertOne({
				user: body.user.toUpperCase(),
				token: sessionToken,
				nonce: body.nonce,
				invalid: false,
				expires: Date.now() + SESSION_LIFETIME,
			}),
			(await pendingLogins()).updateOne({ _id: loginAttempt._id }, { $set: { exchanged: true } }),
		]);

		res.status(200).send({ success: true, user: body.user.toUpperCase(), token: sessionToken });
	},
);

// ---- Gangio: log in with an existing Gangio session ----
// The dashboard runs on the Gangio domain, so it can read the user's Gangio
// session. We verify it once against the Gangio API (internal network) and
// hand out a dashboard session. The Gangio token itself is never stored.
const GANGIO_API_URL = (process.env["GANGIO_API_URL"] || "http://api:14702").replace(/\/$/, "");
const gangioRatelimiter = new RateLimiter("/login/gangio", { limit: 10, timeframe: 60 });

app.post(
	"/login/gangio",
	(...args) => gangioRatelimiter.execute(...args),
	async (req: Request, res: Response) => {
		const token = req.body?.token;
		if (!token || typeof token != "string" || token.length > 256) return badRequest(res);

		let me: { _id?: string; bot?: unknown } | null = null;
		try {
			const r = await fetch(`${GANGIO_API_URL}/users/@me`, { headers: { "x-session-token": token } });
			if (r.ok) me = await r.json();
		} catch (e) {
			console.error("Gangio session check failed:", e);
			return res.status(502).send({ error: "Couldn't reach Gangio. Try again in a moment." });
		}
		if (!me?._id || me.bot) return res.status(401).send({ error: "Your Gangio session has expired. Log in to Gangio again." });

		const user = me._id.toUpperCase();
		const sessionToken = crypto.randomBytes(48).toString("base64").replace(/=/g, "");
		await (await sessions()).insertOne({
			user,
			token: sessionToken,
			nonce: crypto.randomBytes(16).toString("hex"),
			invalid: false,
			expires: Date.now() + SESSION_LIFETIME,
		});
		res.status(200).send({ success: true, user, token: sessionToken });
	},
);
