if (!isLoggedIn()) {
	window.location.href = BASE_PATH + "/login";
} else {
	(async () => {
		const main = document.getElementById("content");
		const loadingEl = document.querySelector(".loading");
		if (loadingEl) {
			loadingEl.insertAdjacentHTML(
				"beforebegin",
				`<div class="g-head">
				<hgroup>
					<h1>Your servers</h1>
					<p>Manage Gangio AutoMod in the servers you moderate.</p>
				</hgroup>
				<a class="btn btn-primary" id="add-bot" href="/discover" hidden>+ Add AutoMod to a server</a>
			</div>`,
			);
		}
		request("GET", "/stats")
			.then((st) => {
				const a = document.getElementById("add-bot");
				if (a && st.botId) {
					a.href = "/bot/" + encodeURIComponent(st.botId);
					a.hidden = false;
				}
			})
			.catch(() => {});
		try {
			const data = await request("GET", "/dash/servers");
			const servers = (data.servers || []).sort((a, b) => b.perms - a.perms || a.name.localeCompare(b.name));
			document.querySelector(".loading")?.remove();

			if (!servers.length) {
				main.innerHTML += `<p class="empty">You don't moderate any servers with AutoMod yet.<br>Use <strong>Add AutoMod to a server</strong> above to invite it to a server you manage.</p>`;
				return;
			}

			main.innerHTML +=
				`<div class="server-grid">` +
				servers
					.map(
						(s) => `<div class="server-card" style="background-image: url('${escHtml(safeUrl(s.bannerURL))}')">
					<div class="title">
						${s.iconURL ? `<img src="${escHtml(safeUrl(s.iconURL))}" alt="" class="server-card-icon">` : `<div class="server-card-icon server-card-icon-empty"></div>`}
						<h2><a href="${BASE_PATH}/${s.id}">${escHtml(s.name)}</a></h2>
					</div>
					<ul>
						<li class="perm-badge perm-${s.perms}">${PERMS[s.perms]}</li>
						<li class="server-card-sub">${fmtServerSub(s)}</li>
					</ul>
				</div>`,
					)
					.join("") +
				`</div>`;
		} catch (e) {
			main.innerHTML += `<p>Failed to load: ${escHtml(e.message)}</p><a href="${BASE_PATH}/" class="btn btn-primary">Retry</a>`;
		}
	})();
}
