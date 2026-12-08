import type { Request, Response, NextFunction } from "express";
import { app } from "..";

const ALLOWED_ORIGIN = process.env["PUBLIC_WEB_ORIGIN"] || "https://gangio.chromemt2.fun";
const ALLOWED_LOCAL = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/;

app.use("*", (req: Request, res: Response, next: NextFunction) => {
	const origin = req.headers.origin;

	if (origin && (origin === ALLOWED_ORIGIN || ALLOWED_LOCAL.test(origin))) {
		res.header("Access-Control-Allow-Origin", origin);
		res.header("Access-Control-Allow-Credentials", "true");
	}
	res.header("Access-Control-Allow-Headers", "Origin, X-Requested-With, Content-Type, Accept, x-auth-user, x-auth-token");
	res.header("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");

	if (req.method === "OPTIONS") {
		res.status(200).end();
		return;
	}

	next();
});
