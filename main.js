(() => {
  const USER = "TrapNouz";
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Snapshot used if the GitHub API is unreachable or rate-limited (taken 2026-12-02).
  const FALLBACK = [
    { name: "deadwake", description: "A zombie apocalypse mod for fabric", language: "Java", stargazers_count: 1, forks_count: 0, updated_at: "2026-11-29T00:19:24Z" },
    { name: "Subvelle", description: "", language: "Swift", stargazers_count: 1, forks_count: 0, updated_at: "2026-11-28T02:08:20Z" },
    { name: "GlassDock", description: "", language: null, stargazers_count: 0, forks_count: 0, updated_at: "2026-11-15T22:16:02Z" },
    { name: "spotlightui-releases", description: "Official SpotlightUI installers and signed updates. Source is maintained separately.", language: null, stargazers_count: 0, forks_count: 0, updated_at: "2026-11-14T02:59:05Z" },
    { name: "nixos-dotfiles", description: "", language: "Nix", stargazers_count: 0, forks_count: 0, updated_at: "2026-11-04T23:29:55Z" },
  ].map((r) => ({ ...r, html_url: `https://github.com/${USER}/${r.name}`, fork: false }));

  const LANG_COLORS = {
    Java: "#f89820", Swift: "#ff5e3a", Nix: "#7e7eff", JavaScript: "#f1e05a", TypeScript: "#3178c6",
    Python: "#3572a5", Lua: "#2c7bff", Luau: "#00a2ff", Rust: "#dea584", Go: "#00add8", "C#": "#9b4f96",
    "C++": "#f34b7d", C: "#8f8f8f", HTML: "#e34c26", CSS: "#663399", Shell: "#89e051", Kotlin: "#a97bff",
  };
  const DEFAULT_ACCENT = "#2997ff";

  const $ = (s, el = document) => el.querySelector(s);
  const grid = $("#repoGrid");
  $("#year").textContent = new Date().getFullYear();

  /* ---------- Nav background on scroll ---------- */
  const nav = $("#nav");
  const onNav = () => nav.classList.toggle("scrolled", window.scrollY > 10);
  onNav();
  window.addEventListener("scroll", onNav, { passive: true });

  /* ---------- Scroll reveal ---------- */
  const io = new IntersectionObserver(
    (entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }),
    { threshold: 0.15, rootMargin: "0px 0px -8% 0px" }
  );
  const observeReveals = () => document.querySelectorAll(".reveal:not(.in)").forEach((el) => io.observe(el));
  observeReveals();

  /* ---------- Scroll-linked statement (words light up) ---------- */
  const statement = $("#statement");
  const textEl = $("#statementText");
  const words = textEl.textContent.trim().split(/\s+/);
  textEl.innerHTML = words.map((w) => `<span class="sw">${w}</span>`).join(" ");
  const wordEls = textEl.querySelectorAll(".sw");

  let ticking = false;
  const updateStatement = () => {
    ticking = false;
    const rect = statement.getBoundingClientRect();
    const total = statement.offsetHeight - window.innerHeight;
    const p = Math.min(1, Math.max(0, -rect.top / (total * 0.8)));
    const lit = Math.round(p * wordEls.length);
    wordEls.forEach((el, i) => el.classList.toggle("on", i < lit));
  };
  if (!reduceMotion) {
    window.addEventListener("scroll", () => {
      if (!ticking) { ticking = true; requestAnimationFrame(updateStatement); }
    }, { passive: true });
    updateStatement();
  }

  /* ---------- Repos ---------- */
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const timeAgo = (iso) => {
    const days = Math.floor((Date.now() - new Date(iso)) / 86400000);
    if (days < 1) return "Updated today";
    if (days < 30) return `Updated ${days}d ago`;
    const months = Math.floor(days / 30);
    if (months < 12) return `Updated ${months}mo ago`;
    return `Updated ${Math.floor(months / 12)}y ago`;
  };

  const starIcon = '<svg viewBox="0 0 16 16"><path d="M8 .25a.75.75 0 0 1 .673.418l1.882 3.815 4.21.612a.75.75 0 0 1 .416 1.279l-3.046 2.97.719 4.192a.75.75 0 0 1-1.088.791L8 12.347l-3.766 1.98a.75.75 0 0 1-1.088-.79l.72-4.194L.818 6.374a.75.75 0 0 1 .416-1.28l4.21-.611L7.327.668A.75.75 0 0 1 8 .25Z"/></svg>';
  const forkIcon = '<svg viewBox="0 0 16 16"><path d="M5 5.372v.878c0 .414.336.75.75.75h4.5a.75.75 0 0 0 .75-.75v-.878a2.25 2.25 0 1 1 1.5 0v.878a2.25 2.25 0 0 1-2.25 2.25h-1.5v2.128a2.251 2.251 0 1 1-1.5 0V8.5h-1.5A2.25 2.25 0 0 1 3.5 6.25v-.878a2.25 2.25 0 1 1 1.5 0ZM5 3.25a.75.75 0 1 0-1.5 0 .75.75 0 0 0 1.5 0Zm6.75.75a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Zm-3 8.75a.75.75 0 1 0-1.5 0 .75.75 0 0 0 1.5 0Z"/></svg>';

  // Bento layout: first repo spans the full row, then rows of halves ("wide") and thirds,
  // picking how many halves are needed so every row is filled with no gaps.
  const sizeFor = (i, n) => {
    const rest = n - 1;
    if (i === 0 || rest === 1) return "feature";
    const halves = [0, 4, 2][rest % 3];
    return i - 1 < halves ? "wide" : "";
  };

  const renderGrid = (repos) => {
    grid.innerHTML = repos.map((r, i) => {
      const accent = LANG_COLORS[r.language] || DEFAULT_ACCENT;
      const desc = r.description ? esc(r.description) : "No description yet.";
      return `
        <article class="card reveal ${sizeFor(i, repos.length)}" style="--accent:${accent};--d:${i % 3}">
          <a class="stretch" href="${esc(r.html_url)}" target="_blank" rel="noopener" aria-label="Open ${esc(r.name)} on GitHub"></a>
          <div class="card-top">
            <span class="lang"><i></i>${esc(r.language || "Project")}</span>
            <span>${timeAgo(r.updated_at)}</span>
          </div>
          <h3>${esc(r.name)}</h3>
          <p class="desc${r.description ? "" : " empty"}">${desc}</p>
          <div class="card-foot">
            <div class="meta">
              <span title="Stars">${starIcon}${r.stargazers_count}</span>
              <span title="Forks">${forkIcon}${r.forks_count}</span>
            </div>
            <span class="arrow" aria-hidden="true">→</span>
          </div>
        </article>`;
    }).join("");
    observeReveals();
    bindTilt();
  };

  /* ---------- Search ---------- */
  let allRepos = [];
  const searchBox = $(".search");
  const input = $("#search");
  const statusEl = $("#searchStatus");
  const emptyEl = $("#emptyState");

  const plural = (n) => `${n} project${n === 1 ? "" : "s"}`;

  const applySearch = () => {
    const q = input.value.trim().toLowerCase();
    searchBox.classList.toggle("has-value", input.value.length > 0);
    const terms = q.split(/\s+/).filter(Boolean);
    const list = terms.length
      ? allRepos.filter((r) => {
          const hay = `${r.name} ${r.description || ""} ${r.language || ""}`.toLowerCase();
          return terms.every((t) => hay.includes(t));
        })
      : allRepos;
    renderGrid(list);
    emptyEl.hidden = list.length > 0;
    $("#emptyQuery").textContent = input.value.trim();
    statusEl.textContent = terms.length ? `${list.length} of ${plural(allRepos.length)}` : plural(allRepos.length);
  };

  let searchTimer;
  input.addEventListener("input", () => { clearTimeout(searchTimer); searchTimer = setTimeout(applySearch, 120); });
  input.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { input.value = ""; applySearch(); input.blur(); }
  });
  $("#searchClear").addEventListener("click", () => { input.value = ""; applySearch(); input.focus(); });
  // Press "/" anywhere to jump to search.
  document.addEventListener("keydown", (e) => {
    if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = document.activeElement?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    e.preventDefault();
    input.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
    input.focus({ preventScroll: true });
  });

  const render = (repos) => {
    allRepos = repos;
    setStats(repos);
    applySearch();
  };

  /* ---------- Card spotlight + subtle 3D tilt ---------- */
  const bindTilt = () => {
    if (reduceMotion || !window.matchMedia("(hover: hover)").matches) return;
    grid.querySelectorAll(".card").forEach((card) => {
      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;
        const y = (e.clientY - r.top) / r.height;
        card.style.setProperty("--mx", `${x * 100}%`);
        card.style.setProperty("--my", `${y * 100}%`);
        card.style.transform = `perspective(1200px) rotateX(${(0.5 - y) * 4}deg) rotateY(${(x - 0.5) * 4}deg) translateY(-4px)`;
      });
      card.addEventListener("pointerleave", () => { card.style.transform = ""; });
    });
  };

  /* ---------- Animated counters ---------- */
  const setStats = (repos) => {
    const stats = {
      repos: repos.length,
      languages: new Set(repos.map((r) => r.language).filter(Boolean)).size,
      stars: repos.reduce((s, r) => s + r.stargazers_count, 0),
    };
    document.querySelectorAll("[data-count]").forEach((el) => {
      const target = stats[el.dataset.count];
      const run = () => {
        if (reduceMotion) { el.textContent = target; return; }
        const start = performance.now();
        const dur = 1600;
        const step = (t) => {
          const k = Math.min(1, (t - start) / dur);
          const eased = 1 - Math.pow(1 - k, 4);
          el.textContent = Math.round(target * eased);
          if (k < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      };
      const cio = new IntersectionObserver(([e]) => { if (e.isIntersecting) { run(); cio.disconnect(); } }, { threshold: 0.5 });
      cio.observe(el);
    });
  };

  /* ---------- Load ---------- */
  grid.innerHTML = Array.from({ length: 3 }, () => '<div class="card skeleton"></div>').join("");

  fetch(`https://api.github.com/users/${USER}/repos?per_page=100&type=owner&sort=updated`, {
    headers: { Accept: "application/vnd.github+json" },
  })
    .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
    .then((data) => {
      // Hide forks and this site's own repo so real projects lead the grid.
      const repos = data.filter((r) => !r.fork && !r.private && r.name.toLowerCase() !== `${USER.toLowerCase()}.github.io`);
      render(repos.length ? repos : FALLBACK);
    })
    .catch(() => render(FALLBACK));
})();
