// Gangio AutoMod: log in with your Gangio account.
// The dashboard lives on the Gangio domain, so we can reuse the session the
// Gangio app already stored in this browser.

if (isLoggedIn()) {
	window.location.href = BASE_PATH + "/";
} else {
	(async () => {
		const main = document.getElementById("content");
		document.querySelector(".loading")?.remove();

		const gangioToken = await readGangioToken();
		const me = gangioToken ? await fetchGangioUser(gangioToken) : null;

		if (!me) {
			main.innerHTML = `<div class="login-card">
				<hgroup>
					<h1>Gangio AutoMod</h1>
					<p>Log in to Gangio first, then come back here to manage your servers.</p>
				</hgroup>
				<a class="btn btn-primary btn-block" href="/login">Log in to Gangio</a>
				<button class="btn btn-secondary btn-block" id="retry-btn">I've logged in</button>
			</div>`;
			document.getElementById("retry-btn").addEventListener("click", () => window.location.reload());
			return;
		}

		const name = me.display_name || me.username;
		const avatar = me.avatar ? `/autumn/avatars/${encodeURIComponent(me.avatar._id)}` : `/api/users/${encodeURIComponent(me._id)}/default_avatar`;

		main.innerHTML = `<div class="login-card">
			<hgroup>
				<h1>Gangio AutoMod</h1>
				<p>Manage moderation for your servers.</p>
			</hgroup>
			<div class="gangio-account">
				<img src="${escHtml(avatar)}" alt="" />
				<div>
					<strong>${escHtml(name)}</strong>
					<span>${escHtml(me.username)}#${escHtml(me.discriminator || "")}</span>
				</div>
			</div>
			<button class="btn btn-primary btn-block" id="continue-btn">Continue as ${escHtml(name)}</button>
			<p class="error" id="login-error" hidden></p>
			<p class="hint">Not you? <a href="/login">Switch account in Gangio</a></p>
		</div>`;

		const btn = document.getElementById("continue-btn");
		const errorEl = document.getElementById("login-error");
		btn.addEventListener("click", async () => {
			btn.disabled = true;
			btn.textContent = "Logging in…";
			errorEl.hidden = true;
			try {
				const res = await fetch(API_BASE + "/login/gangio", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ token: gangioToken }),
				});
				const data = await res.json().catch(() => ({}));
				if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
				saveSession(data.user, data.token);
				window.location.href = BASE_PATH + "/";
			} catch (err) {
				errorEl.textContent = err.message || "Something went wrong. Please try again.";
				errorEl.hidden = false;
				btn.disabled = false;
				btn.textContent = `Continue as ${name}`;
			}
		});
	})();
}

/** Read the session the Gangio web app saved (localforage → IndexedDB "localforage"/"keyvaluepairs", key "auth"). */
function readGangioToken() {
	return new Promise((resolve) => {
		let req;
		try {
			req = indexedDB.open("localforage");
		} catch (_) {
			return resolve(null);
		}
		req.onerror = () => resolve(null);
		req.onsuccess = () => {
			const idb = req.result;
			if (!idb.objectStoreNames.contains("keyvaluepairs")) return resolve(null);
			const get = idb.transaction("keyvaluepairs", "readonly").objectStore("keyvaluepairs").get("auth");
			get.onerror = () => resolve(null);
			get.onsuccess = () => resolve(get.result?.session?.token ?? null);
		};
	});
}

async function fetchGangioUser(token) {
	try {
		const res = await fetch("/api/users/@me", { headers: { "x-session-token": token } });
		return res.ok ? await res.json() : null;
	} catch (_) {
		return null;
	}
}
