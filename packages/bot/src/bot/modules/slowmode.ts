// Gangio: channel slowmode enforcement.
// The upstream API has no slowmode, so Gangio stores it in the admin-panel service
// (/api/slowmode/public). The web client shows the cooldown; this module deletes
// messages that arrive too soon, so the limit can't be bypassed.

import { Message } from "../../stoat/index.js";

const SLOWMODE_URL = process.env["GANGIO_SLOWMODE_URL"] || "http://admin-panel:3200/api/slowmode/public";
const REFRESH_MS = 60_000;

let slowmodes: Record<string, number> = {};
const lastSent = new Map<string, number>();

async function refresh() {
	try {
		const res = await fetch(SLOWMODE_URL);
		if (!res.ok) return;
		const data = (await res.json()) as { slowmode?: Record<string, number> };
		slowmodes = data.slowmode ?? {};
	} catch (e) {
		console.warn("Slowmode: could not refresh settings", e);
	}
}
refresh();
setInterval(refresh, REFRESH_MS);

// Drop old entries so the map can't grow forever
setInterval(() => {
	const cutoff = Date.now() - 6 * 60 * 60 * 1000;
	for (const [key, at] of lastSent) if (at < cutoff) lastSent.delete(key);
}, 10 * 60_000);

/**
 * @returns false if the message was removed for breaking slowmode
 */
async function enforceSlowmode(message: Message): Promise<boolean> {
	const seconds = slowmodes[message.channelId];
	if (!seconds || !message.authorId || !message.channel?.server) return true;

	const member = message.member;
	if (member?.hasPermission(message.channel, "ManageMessages") || member?.hasPermission(message.channel, "BypassSlowmode")) return true;

	const key = `${message.channelId}:${message.authorId}`;
	const now = Date.now();
	const previous = lastSent.get(key);

	if (previous && now - previous < seconds * 1000) {
		if (message.channel.havePermission("ManageMessages")) {
			await message.delete().catch(() => {});
			return false;
		}
		return true;
	}

	lastSent.set(key, now);
	return true;
}

export { enforceSlowmode };
