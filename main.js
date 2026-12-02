(() => {
  const USER = "TrapNouz";
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const narrow = window.matchMedia("(max-width: 760px)");

  // Snapshot shown if the GitHub API is unreachable or rate-limited (taken 2026-12-02).
  const FALLBACK = [
    { name: "deadwake", description: "A zombie apocalypse mod for fabric", language: "Java", stargazers_count: 1, forks_count: 0, updated_at: "2026-11-29T00:19:24Z", default_branch: "main" },
    { name: "Subvelle", description: "", language: "Swift", stargazers_count: 1, forks_count: 0, updated_at: "2026-11-28T02:08:20Z", default_branch: "main" },
    { name: "GlassDock", description: "", language: null, stargazers_count: 0, forks_count: 0, updated_at: "2026-11-15T22:16:02Z", default_branch: "main" },
    { name: "spotlightui-releases", description: "Official SpotlightUI installers and signed updates. Source is maintained separately.", language: null, stargazers_count: 0, forks_count: 0, updated_at: "2026-11-14T02:59:05Z", default_branch: "main" },
    { name: "nixos-dotfiles", description: "", language: "Nix", stargazers_count: 0, forks_count: 0, updated_at: "2026-11-04T23:29:55Z", default_branch: "main" },
  ].map((r) => ({ ...r, html_url: `https://github.com/${USER}/${r.name}`, fork: false }));

  const LANG_COLORS = {
    Java: "#e76f00", Swift: "#f05138", Nix: "#5277c3", JavaScript: "#d9b600", TypeScript: "#3178c6",
    Python: "#3572a5", Lua: "#2c2d72", Luau: "#00a2ff", Rust: "#b7410e", Go: "#00add8", "C#": "#9b4f96",
    "C++": "#f34b7d", C: "#6e6e6e", HTML: "#e34c26", CSS: "#663399", Shell: "#4eaa25", Kotlin: "#a97bff",
  };
  const NO_LANG = "#6b6380";

  const $ = (s) => document.querySelector(s);
  const input = $("#search");
  const win = $(".window");
  const list = $("#results");
  const highlight = list.querySelector(".highlight");
  const preview = $("#preview");
  const countEl = $("#count");
  const emptyEl = $("#empty");
  $("#year").textContent = new Date().getFullYear();

  let all = [];
  let shown = [];
  let sel = -1;

  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const color = (r) => LANG_COLORS[r.language] || NO_LANG;
  const initial = (r) => esc(r.name.replace(/[^a-z0-9]/gi, "").charAt(0).toUpperCase() || "?");

  const ago = (iso) => {
    const days = Math.floor((Date.now() - new Date(iso)) / 86400000);
    if (days < 1) return "today";
    if (days === 1) return "yesterday";
    if (days < 30) return `${days} days ago`;
    const m = Math.floor(days / 30);
    if (m < 12) return `${m} month${m === 1 ? "" : "s"} ago`;
    const y = Math.floor(m / 12);
    return `${y} year${y === 1 ? "" : "s"} ago`;
  };
  const longDate = (iso) => new Date(iso).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });

  /* ---------- List ---------- */
  const renderList = (intro = false) => {
    list.querySelectorAll(".row").forEach((el) => el.remove());
    const frag = document.createDocumentFragment();
    shown.forEach((r, i) => {
      const li = document.createElement("li");
      li.className = "row";
      li.id = `opt-${i}`;
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", "false");
      li.style.setProperty("--i", i);
      li.innerHTML = `
        <span class="tile" style="--c:${color(r)}" aria-hidden="true">${initial(r)}</span>
        <span class="row-text">
          <span class="row-name">${esc(r.name)}</span>
          <span class="row-desc">${esc(r.description || r.language || "No description yet")}</span>
        </span>
        <span class="row-lang">${esc(r.language || "")}</span>`;
      li.addEventListener("mousemove", () => { if (sel !== i) select(i); });
      li.addEventListener("click", () => {
        if (narrow.matches || sel === i) openRepo(i);
        else select(i);
      });
      frag.appendChild(li);
    });
    list.appendChild(frag);
    list.classList.toggle("intro", intro && !reduceMotion);
    if (intro) setTimeout(() => list.classList.remove("intro"), 1400);
  };

  const moveHighlight = () => {
    const row = list.querySelector(`#opt-${sel}`);
    list.classList.toggle("has-selection", !!row);
    if (!row) return;
    highlight.style.height = `${row.offsetHeight}px`;
    highlight.style.transform = `translateY(${row.offsetTop}px)`;
  };

  /* ---------- Preview ---------- */
  const icon = {
    open: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z"/></svg>',
    copy: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 1.75C5 .78 5.78 0 6.75 0h7.5C15.22 0 16 .78 16 1.75v7.5A1.75 1.75 0 0 1 14.25 11h-7.5A1.75 1.75 0 0 1 5 9.25Zm1.75-.25a.25.25 0 0 0-.25.25v7.5c0 .14.11.25.25.25h7.5a.25.25 0 0 0 .25-.25v-7.5a.25.25 0 0 0-.25-.25ZM1.75 5H3v1.5H1.75a.25.25 0 0 0-.25.25v7.5c0 .14.11.25.25.25h7.5a.25.25 0 0 0 .25-.25V13H11v1.25A1.75 1.75 0 0 1 9.25 16h-7.5A1.75 1.75 0 0 1 0 14.25v-7.5C0 5.78.78 5 1.75 5Z"/></svg>',
  };

  const renderPreview = () => {
    const r = shown[sel];
    if (!r) { preview.innerHTML = ""; return; }
    const stars = r.stargazers_count;
    preview.innerHTML = `
      <div class="pv-head">
        <span class="tile big" style="--c:${color(r)}" aria-hidden="true">${initial(r)}</span>
        <h2 class="pv-name">${esc(r.name)}</h2>
      </div>
      <p class="pv-desc${r.description ? "" : " none"}">${r.description ? esc(r.description) : "No description yet. The code is on GitHub."}</p>
      <dl class="facts">
        <dt>Language</dt><dd>${esc(r.language || "Not detected")}</dd>
        <dt>Stars</dt><dd>${stars}</dd>
        <dt>Forks</dt><dd>${r.forks_count}</dd>
        <dt>Last updated</dt><dd><time datetime="${esc(r.updated_at)}" title="${longDate(r.updated_at)}">${ago(r.updated_at)}</time></dd>
      </dl>
      <div class="actions">
        <a class="btn btn-main" href="${esc(r.html_url)}" target="_blank" rel="noopener">${icon.open}Open on GitHub</a>
        <button class="btn btn-quiet" type="button" data-copy="git clone ${esc(r.html_url)}.git">${icon.copy}<span>Copy clone command</span></button>
      </div>`;
    preview.classList.remove("swap");
    void preview.offsetWidth; // restart the crossfade
    if (!reduceMotion) preview.classList.add("swap");
  };

  preview.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-copy]");
    if (!btn) return;
    const label = btn.querySelector("span");
    try {
      await navigator.clipboard.writeText(btn.dataset.copy);
      label.textContent = "Copied clone command";
    } catch {
      label.textContent = "Copy failed. Select the URL on GitHub instead.";
    }
    setTimeout(() => { label.textContent = "Copy clone command"; }, 1800);
  });

  /* ---------- Selection ---------- */
  const select = (i) => {
    if (!shown.length) { sel = -1; input.removeAttribute("aria-activedescendant"); moveHighlight(); renderPreview(); return; }
    sel = (i + shown.length) % shown.length;
    list.querySelectorAll(".row").forEach((el, k) => el.setAttribute("aria-selected", String(k === sel)));
    input.setAttribute("aria-activedescendant", `opt-${sel}`);
    moveHighlight();
    renderPreview();
  };

  const openRepo = (i = sel) => {
    const r = shown[i];
    if (r) window.open(r.html_url, "_blank", "noopener");
  };

  /* ---------- Search ---------- */
  const plural = (n) => `${n} project${n === 1 ? "" : "s"}`;

  const applySearch = (intro = false) => {
    const raw = input.value.trim();
    const terms = raw.toLowerCase().split(/\s+/).filter(Boolean);
    win.classList.toggle("has-query", input.value.length > 0);
    shown = terms.length
      ? all.filter((r) => {
          const hay = `${r.name} ${r.description || ""} ${r.language || ""}`.toLowerCase();
          return terms.every((t) => hay.includes(t));
        })
      : all;
    countEl.textContent = terms.length ? `${shown.length} of ${all.length}` : plural(all.length);
    emptyEl.hidden = shown.length > 0;
    if (!shown.length) {
      const langs = [...new Set(all.map((r) => r.language).filter(Boolean))].slice(0, 2);
      emptyEl.innerHTML = `Nothing matches <b>${esc(raw)}</b>. Try a project name${langs.length ? ` or a language like ${langs.map(esc).join(" or ")}` : ""}.`;
    }
    renderList(intro);
    select(0);
  };

  input.addEventListener("input", () => applySearch());
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); select(sel + 1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); select(sel - 1); }
    else if (e.key === "Enter") { e.preventDefault(); openRepo(); }
    else if (e.key === "Escape") { input.value = ""; applySearch(); }
  });
  $("#clear").addEventListener("click", () => { input.value = ""; applySearch(); input.focus(); });

  // "/" from anywhere jumps to the search field.
  document.addEventListener("keydown", (e) => {
    if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
    if (["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName)) return;
    e.preventDefault();
    input.focus();
  });

  window.addEventListener("resize", moveHighlight);
  // The long placeholder doesn't fit on phones.
  const setPlaceholder = () => { input.placeholder = narrow.matches ? "Search projects" : "Search my Swift apps, Fabric mod and NixOS setup"; };
  setPlaceholder();
  narrow.addEventListener("change", setPlaceholder);

  /* ---------- Load ---------- */
  const start = (repos) => {
    all = repos;
    applySearch(true);
    // Recalculate once the web font has settled row heights.
    document.fonts?.ready.then(moveHighlight);
  };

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
