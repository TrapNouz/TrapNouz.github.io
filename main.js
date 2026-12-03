(() => {
  const USER = "TrapNouz";
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Snapshot shown if the GitHub API is unreachable or rate-limited (taken 2026-12-03).
  const FALLBACK = [
    { name: "Wipe", description: "", language: null, stargazers_count: 0, forks_count: 0, updated_at: "2026-12-02T22:52:10Z" },
    { name: "deadwake", description: "A zombie apocalypse mod for fabric", language: "Java", stargazers_count: 1, forks_count: 0, updated_at: "2026-11-29T00:19:24Z" },
    { name: "Subvelle", description: "", language: "Swift", stargazers_count: 1, forks_count: 0, updated_at: "2026-11-28T02:08:20Z" },
    { name: "GlassDock", description: "", language: null, stargazers_count: 0, forks_count: 0, updated_at: "2026-11-15T22:16:02Z" },
    { name: "spotlightui-releases", description: "Official SpotlightUI installers and signed updates. Source is maintained separately.", language: null, stargazers_count: 0, forks_count: 0, updated_at: "2026-11-14T02:59:05Z" },
    { name: "nixos-dotfiles", description: "", language: "Nix", stargazers_count: 0, forks_count: 0, updated_at: "2026-11-04T23:29:55Z" },
  ].map((r) => ({ ...r, html_url: `https://github.com/${USER}/${r.name}`, fork: false }));

  const LANG_COLORS = {
    Java: "#f0883e", Swift: "#ff4f6d", Nix: "#7e9cff", JavaScript: "#f1e05a", TypeScript: "#3d8bff",
    Python: "#4b8bbe", Lua: "#5a6cff", Luau: "#00a2ff", Rust: "#e2b25c", Go: "#00add8", "C#": "#b45fc0",
    "C++": "#f34b7d", C: "#9a9a9a", HTML: "#e96a3c", CSS: "#a26bff", Shell: "#6fd16f", Kotlin: "#a97bff",
  };
  // Projects with no detected language still get a distinct light of their own.
  const SPARE = ["#b04dff", "#24c4b0", "#ff5a8a", "#5a6cff", "#ffb84d"];

  const $ = (s) => document.querySelector(s);
  const list = $("#repos");
  const input = $("#search");
  const countEl = $("#count");
  const emptyEl = $("#empty");
  $("#year").textContent = new Date().getFullYear();

  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const colorFor = (r) => {
    if (LANG_COLORS[r.language]) return LANG_COLORS[r.language];
    let h = 0;
    for (const ch of r.name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return SPARE[h % SPARE.length];
  };
  const ago = (iso) => {
    const days = Math.floor((Date.now() - new Date(iso)) / 86400000);
    if (days < 1) return "Updated today";
    if (days === 1) return "Updated yesterday";
    if (days < 30) return `Updated ${days} days ago`;
    const m = Math.floor(days / 30);
    if (m < 12) return `Updated ${m} month${m === 1 ? "" : "s"} ago`;
    const y = Math.floor(m / 12);
    return `Updated ${y} year${y === 1 ? "" : "s"} ago`;
  };

  const star = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 .25a.75.75 0 0 1 .673.418l1.882 3.815 4.21.612a.75.75 0 0 1 .416 1.279l-3.046 2.97.719 4.192a.75.75 0 0 1-1.088.791L8 12.347l-3.766 1.98a.75.75 0 0 1-1.088-.79l.72-4.194L.818 6.374a.75.75 0 0 1 .416-1.28l4.21-.611L7.327.668A.75.75 0 0 1 8 .25Z"/></svg>';
  const fork = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 5.372v.878c0 .414.336.75.75.75h4.5a.75.75 0 0 0 .75-.75v-.878a2.25 2.25 0 1 1 1.5 0v.878a2.25 2.25 0 0 1-2.25 2.25h-1.5v2.128a2.251 2.251 0 1 1-1.5 0V8.5h-1.5A2.25 2.25 0 0 1 3.5 6.25v-.878a2.25 2.25 0 1 1 1.5 0ZM5 3.25a.75.75 0 1 0-1.5 0 .75.75 0 0 0 1.5 0Zm6.75.75a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Zm-3 8.75a.75.75 0 1 0-1.5 0 .75.75 0 0 0 1.5 0Z"/></svg>';
  const arrow = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.53 12.53a.75.75 0 0 1-1.06-1.06L9.94 5H5.75a.75.75 0 0 1 0-1.5h6a.75.75 0 0 1 .75.75v6a.75.75 0 0 1-1.5 0V6.06l-6.47 6.47Z"/></svg>';

  let all = [];

  const render = (repos, intro = false) => {
    list.innerHTML = repos.map((r, i) => `
      <li class="repo" style="--c:${colorFor(r)};--i:${i}">
        <a href="${esc(r.html_url)}" target="_blank" rel="noopener">
          <div class="repo-top">
            <span class="lang${r.language ? "" : " none"}">${r.language ? `<i aria-hidden="true"></i>${esc(r.language)}` : "Language not detected"}</span>
            <time datetime="${esc(r.updated_at)}">${ago(r.updated_at)}</time>
          </div>
          <h2>${esc(r.name)}</h2>
          <p class="${r.description ? "" : "none"}">${r.description ? esc(r.description) : "No description yet."}</p>
          <div class="repo-foot">
            <span class="stats">
              <span aria-label="${r.stargazers_count} stars">${star}${r.stargazers_count}</span>
              <span aria-label="${r.forks_count} forks">${fork}${r.forks_count}</span>
            </span>
            <span class="open">View code${arrow}</span>
          </div>
        </a>
      </li>`).join("");
    if (intro && !reduceMotion) {
      list.classList.add("intro");
      // Drop the intro animation afterwards so it can't override the hover effect.
      setTimeout(() => list.classList.remove("intro"), 1400);
    }
  };

  const applySearch = (intro = false) => {
    const raw = input.value.trim();
    const terms = raw.toLowerCase().split(/\s+/).filter(Boolean);
    const shown = terms.length
      ? all.filter((r) => {
          const hay = `${r.name} ${r.description || ""} ${r.language || ""}`.toLowerCase();
          return terms.every((t) => hay.includes(t));
        })
      : all;
    render(shown, intro);
    countEl.textContent = terms.length
      ? `${shown.length} of ${all.length} projects`
      : `${all.length} project${all.length === 1 ? "" : "s"}`;
    emptyEl.hidden = shown.length > 0;
    if (!shown.length) emptyEl.innerHTML = `Nothing matches <b>${esc(raw)}</b>. Try a project name or a language like Swift or Java.`;
  };

  input.addEventListener("input", () => applySearch());
  input.addEventListener("keydown", (e) => { if (e.key === "Escape") { input.value = ""; applySearch(); } });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
    if (["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName)) return;
    e.preventDefault();
    input.focus();
  });

  const start = (repos) => { all = repos; applySearch(true); };

  fetch(`https://api.github.com/users/${USER}/repos?per_page=100&type=owner&sort=updated`, {
    headers: { Accept: "application/vnd.github+json" },
  })
    .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
    .then((data) => {
      // Hide forks and this site's own repo so real projects lead.
      const repos = data.filter((r) => !r.fork && !r.private && r.name.toLowerCase() !== `${USER.toLowerCase()}.github.io`);
      start(repos.length ? repos : FALLBACK);
    })
    .catch(() => start(FALLBACK));
})();
