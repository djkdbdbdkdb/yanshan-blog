/* ==========================================================================
   砚山手记 (Yanshan Journal) — Complete Hand-Crafted Blog Application Engine
   ========================================================================== */

(function () {
  const STORAGE_KEY = "yanshan_blog_state_v1";
  const MD = window.BlogMarkdown;
  const esc = MD.escapeHtml;

  function loadPersistedState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return null;
  }

  const saved = loadPersistedState();
  const seed = window.BLOG_SEED;

  const state = {
    view: "home", // home | reader | garden | memos | archive | community | studio
    activePostId: seed.posts[0].id,
    theme: (saved && saved.theme) || (document.documentElement.classList.contains("dark") ? "night" : "paper"),
    userPickedTheme: Boolean(saved && saved.userPickedTheme),
    readerFont: (saved && saved.readerFont) || "serif",
    readerSize: (saved && saved.readerSize) || 17,
    readerWidth: (saved && saved.readerWidth) || "normal",
    zenMode: false,
    spotlightMode: false,

    // Stream filters
    categoryFilter: "全部",
    tagFilter: "",
    seriesFilter: "",
    onlyBookmarks: false,
    searchQuery: "",
    sortBy: "newest",
    listLayout: (saved && saved.listLayout) || "editorial", // editorial | minimal | grid
    mottoIdx: 0,

    // Garden filters
    gardenIncludeTags: true,
    gardenMaturity: "all",

    // Content stores (persisted)
    posts: (saved && Array.isArray(saved.posts) && saved.posts.length ? saved.posts : JSON.parse(JSON.stringify(seed.posts))),
    memos: (saved && Array.isArray(saved.memos) ? saved.memos : JSON.parse(JSON.stringify(seed.memos))),
    guestbook: (saved && Array.isArray(saved.guestbook) ? saved.guestbook : JSON.parse(JSON.stringify(seed.guestbook))),
    comments: (saved && saved.comments ? saved.comments : JSON.parse(JSON.stringify(seed.comments))),
    bookmarks: (saved && Array.isArray(saved.bookmarks) ? saved.bookmarks : ["handcrafted-digital-study"]),
    reactedMap: (saved && saved.reactedMap) || {},
    highlights: (saved && saved.highlights) || {}, // { [postId]: [{ id, quote, note, date }] }

    // Studio draft
    studioEditId: "",
    studioDraft: (saved && saved.studioDraft) || {
      title: "",
      subtitle: "",
      category: "技术手记",
      series: "手搓万物指南",
      maturity: "budding",
      coverKey: "craftDesk",
      tags: "手搓博客, 随笔",
      tldr: "",
      content: `在这里用 Markdown 开启一篇新文章，右侧会实时渲染排版预览。\n\n你可以随时使用双括号连接到已有文章，例如 [[手搓一间数字书房]] 或 [[数字花园拓扑学]]，发布后它会自动生长在「花园图谱」里[^1]。\n\n## 一、可运行的代码块\n\n\`\`\`js\nconst greeting = "你好，手搓博客的世界！";\nconsole.log(greeting, "当前时间戳：", Date.now());\n\`\`\`\n\n:::callout 写作小贴士\n支持旁注、折叠框、表格与在线 JS 运行。\n:::\n\n[^1]: 这是写在正文底部的旁注定义，大屏下会自动浮动到右侧页边。`
    },

    // Runtime ephemerals
    currentSnippets: [],
    selectedText: "",
    ttsSpeaking: false,
    ttsRate: 1.0,
    pomodoroSeconds: 25 * 60,
    pomodoroRunning: false,
    cmdQuery: "",
    cmdIndex: 0
  };

  function persist() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          theme: state.theme,
          userPickedTheme: state.userPickedTheme,
          readerFont: state.readerFont,
          readerSize: state.readerSize,
          readerWidth: state.readerWidth,
          listLayout: state.listLayout,
          posts: state.posts,
          memos: state.memos,
          guestbook: state.guestbook,
          comments: state.comments,
          bookmarks: state.bookmarks,
          reactedMap: state.reactedMap,
          highlights: state.highlights,
          studioDraft: state.studioDraft
        })
      );
    } catch (_) {}
  }

  function showToast(msg) {
    const stack = document.getElementById("toast-stack");
    if (!stack) return;
    const el = document.createElement("div");
    el.className = "toast-msg";
    el.textContent = msg;
    stack.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transition = "opacity 0.25s ease";
      setTimeout(() => el.remove(), 260);
    }, 2400);
  }

  function applyShellAttributes() {
    const shell = document.getElementById("blog-app");
    if (!shell) return;
    shell.setAttribute("data-theme", state.theme);
    shell.setAttribute("data-font", state.readerFont);
    shell.setAttribute("data-width", state.readerWidth);
    shell.setAttribute("data-zen", state.zenMode ? "true" : "false");
    shell.setAttribute("data-spotlight", state.spotlightMode ? "true" : "false");
    shell.style.setProperty("--reader-size", `${state.readerSize}px`);

    document.querySelectorAll(".theme-dot").forEach((btn) => {
      btn.classList.toggle("is-active", btn.getAttribute("data-set-theme") === state.theme);
    });
  }

  function maturityLabel(m) {
    if (m === "evergreen") return "🌳 常青";
    if (m === "seedling") return "🌱 幼苗";
    return "🌿 生长中";
  }

  function totalWordCount() {
    return state.posts.reduce((acc, p) => acc + MD.countWords(p.content), 0);
  }

  function navigateTo(view, postId) {
    if (state.ttsSpeaking && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      state.ttsSpeaking = false;
    }
    if (view !== "reader") {
      state.zenMode = false;
      state.spotlightMode = false;
    }
    state.view = view;
    if (postId) {
      state.activePostId = postId;
      const target = state.posts.find((p) => p.id === postId);
      if (target) {
        target.views = (target.views || 0) + 1;
        persist();
      }
    }
    applyShellAttributes();
    renderHeaderNav();
    renderMainStage();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function renderHeaderNav() {
    document.querySelectorAll(".nav-tab[data-nav]").forEach((tab) => {
      const target = tab.getAttribute("data-nav");
      const active = state.view === target || (state.view === "reader" && target === "home");
      tab.classList.toggle("is-active", active);
    });
    const postCountEl = document.getElementById("nav-count-posts");
    const memoCountEl = document.getElementById("nav-count-memos");
    if (postCountEl) postCountEl.textContent = state.posts.length;
    if (memoCountEl) memoCountEl.textContent = state.memos.length;
  }

  /* ========================================================================
     VIEW 1: HOME EDITORIAL STREAM
     ======================================================================== */
  function getFilteredPosts() {
    const q = state.searchQuery.trim().toLowerCase();
    return state.posts
      .filter((p) => {
        if (state.onlyBookmarks && !state.bookmarks.includes(p.id)) return false;
        if (state.categoryFilter !== "全部" && p.category !== state.categoryFilter) return false;
        if (state.tagFilter && !(p.tags || []).includes(state.tagFilter)) return false;
        if (state.seriesFilter && p.series !== state.seriesFilter) return false;
        if (q) {
          const hay = `${p.title} ${p.subtitle || ""} ${p.content} ${(p.tags || []).join(" ")}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (state.sortBy === "views") return (b.views || 0) - (a.views || 0);
        if (state.sortBy === "reactions") {
          const sumR = (x) => Object.values(x.reactions || {}).reduce((s, n) => s + n, 0);
          return sumR(b) - sumR(a);
        }
        if (state.sortBy === "shortest") return MD.countWords(a.content) - MD.countWords(b.content);
        if (a.pinned !== b.pinned && !q && state.categoryFilter === "全部") return a.pinned ? -1 : 1;
        return String(b.date).localeCompare(String(a.date));
      });
  }

  function renderHomeView() {
    const featured = state.posts.find((p) => p.featured) || state.posts[0];
    const categories = ["全部", ...Array.from(new Set(state.posts.map((p) => p.category)))];
    const allTags = {};
    const allSeries = {};
    state.posts.forEach((p) => {
      (p.tags || []).forEach((t) => { allTags[t] = (allTags[t] || 0) + 1; });
      if (p.series) allSeries[p.series] = (allSeries[p.series] || 0) + 1;
    });

    const filtered = getFilteredPosts();
    const showHero = !state.searchQuery && state.categoryFilter === "全部" && !state.tagFilter && !state.seriesFilter && !state.onlyBookmarks;
    const motto = seed.site.mottoList[state.mottoIdx % seed.site.mottoList.length];

    let streamHtml = "";
    if (!filtered.length) {
      streamHtml = `
        <div class="sidebar-module" style="text-align:center;padding:42px 20px;">
          <p style="font-family:var(--font-serif);font-size:17px;margin:0 0 8px;">未寻得匹配的文章</p>
          <p style="color:var(--ink-muted);font-size:13px;margin:0 0 16px;">试试清空筛选条件，或者直接去「写文章」工作台手搓一篇。</p>
          <button type="button" class="btn" id="btn-reset-filters">重置全部筛选</button>
        </div>
      `;
    } else if (state.listLayout === "minimal") {
      streamHtml = `<div class="posts-minimal">
        ${filtered.map((p) => `
          <div class="minimal-row" data-open-post="${esc(p.id)}">
            <span style="font-family:var(--font-mono);font-size:12px;color:var(--ink-muted);">${esc(p.date)}</span>
            <div>
              <span style="font-family:var(--font-serif);font-weight:700;font-size:16px;color:var(--ink-primary);">${p.pinned ? "📌 " : ""}${esc(p.title)}</span>
              <span style="font-size:12px;color:var(--ink-muted);margin-left:8px;">${esc(p.category)}</span>
            </div>
            <span style="font-size:12px;color:var(--ink-muted);font-family:var(--font-mono);">${MD.estimateReadMinutes(p.content)} min</span>
          </div>
        `).join("")}
      </div>`;
    } else {
      const containerClass = state.listLayout === "grid" ? "posts-grid" : "posts-editorial";
      streamHtml = `<div class="${containerClass}">
        ${filtered.map((p) => {
          const words = MD.countWords(p.content);
          const mins = MD.estimateReadMinutes(p.content);
          const isBookmarked = state.bookmarks.includes(p.id);
          return `
            <article class="post-card ${state.listLayout === "grid" ? "no-thumb" : ""}">
              <div>
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:12px;color:var(--ink-muted);">
                  ${p.pinned ? `<span class="stamp-badge">置顶</span>` : ""}
                  <span>${esc(p.category)}</span>
                  <span>·</span>
                  <span style="font-family:var(--font-mono);">${esc(p.date)}</span>
                  <span>·</span>
                  <span class="maturity-badge">${maturityLabel(p.maturity)}</span>
                </div>
                <h2 class="post-card-title" data-open-post="${esc(p.id)}">${esc(p.title)}</h2>
                <p class="post-card-summary">${esc(p.subtitle || p.tldr || "")}</p>
                <div class="post-meta-bar">
                  <div style="display:flex;gap:5px;flex-wrap:wrap;">
                    ${(p.tags || []).map((t) => `<button type="button" class="tag-chip ${state.tagFilter === t ? "is-active" : ""}" data-filter-tag="${esc(t)}">#${esc(t)}</button>`).join("")}
                  </div>
                  <div style="display:flex;align-items:center;gap:10px;">
                    <span>${words} 字 · 约 ${mins} 分钟</span>
                    <button type="button" class="btn-ghost" data-toggle-bookmark="${esc(p.id)}" title="收藏稍后读" style="border:none;cursor:pointer;padding:2px 5px;color:${isBookmarked ? "var(--accent)" : "var(--ink-muted)"};font-size:14px;">
                      ${isBookmarked ? "★" : "☆"}
                    </button>
                  </div>
                </div>
              </div>
              ${state.listLayout !== "grid" ? `<div class="post-card-thumb" data-open-post="${esc(p.id)}">${MD.renderCoverSvg(p.coverKey, p.title)}</div>` : ""}
            </article>
          `;
        }).join("")}
      </div>`;
    }

    return `
      <section class="editorial-intro">
        <div class="editorial-intro-copy">
          <div class="editorial-issue-line">VOL. 2026 · WINTER EDITION · HANDCRAFTED INDIE JOURNAL</div>
          <h1 class="editorial-headline">一间用原生代码亲手打磨的数字书房</h1>
          <p class="editorial-subcopy">记录软件工程、排印显微学、物理交互实验与冬夜慢阅读。无追踪器、无算法投喂，每一处旁注、双向链接与窗台雨声皆为沉浸阅读而生。</p>
        </div>
        <div class="intro-quote-box">
          <div id="motto-text">${esc(motto)}</div>
          <div class="intro-quote-author">
            <span>书斋格言</span>
            <button type="button" class="btn-ghost" id="btn-next-motto" style="border:none;cursor:pointer;font-size:12px;color:var(--accent);padding:2px 6px;">↻ 换一句</button>
          </div>
        </div>
      </section>

      ${showHero && featured ? `
        <section class="featured-story">
          <div class="featured-media" data-open-post="${esc(featured.id)}">
            ${MD.renderCoverSvg(featured.coverKey, featured.title)}
          </div>
          <div>
            <div class="featured-meta-row">
              <span class="stamp-badge">主编特选 · 刊首语</span>
              <span class="maturity-badge">${maturityLabel(featured.maturity)}</span>
              <span style="font-family:var(--font-mono);">${esc(featured.date)}</span>
            </div>
            <h2 class="featured-title" data-open-post="${esc(featured.id)}">${esc(featured.title)}</h2>
            <p class="featured-excerpt">${esc(featured.tldr || featured.subtitle)}</p>
            <div class="featured-footer">
              <span style="font-size:12px;color:var(--ink-muted);">${MD.countWords(featured.content)} 字 · 预计阅读 ${MD.estimateReadMinutes(featured.content)} 分钟 · ${featured.views} 次展卷</span>
              <button type="button" class="btn btn-primary" id="btn-read-featured" data-open-post="${esc(featured.id)}">展卷深读 →</button>
            </div>
          </div>
        </section>
      ` : ""}

      <div class="stream-controls">
        <div class="category-pills">
          ${categories.map((cat) => `
            <button type="button" class="filter-pill ${!state.onlyBookmarks && state.categoryFilter === cat ? "is-active" : ""}" data-filter-cat="${esc(cat)}">${esc(cat)}</button>
          `).join("")}
          <button type="button" class="filter-pill ${state.onlyBookmarks ? "is-active" : ""}" id="btn-filter-bookmarks">★ 收藏夹 (${state.bookmarks.length})</button>
          ${(state.tagFilter || state.seriesFilter) ? `
            <button type="button" class="filter-pill is-active" id="btn-clear-subfilter">
              ${state.tagFilter ? `#${esc(state.tagFilter)}` : `专栏:${esc(state.seriesFilter)}`} ✕
            </button>
          ` : ""}
        </div>

        <div class="stream-right-tools">
          <input type="search" id="home-search-input" class="inline-search-input" placeholder="检索全文或标签 ( / )..." value="${esc(state.searchQuery)}" aria-label="搜索文章" />
          <select id="home-sort-select" class="select-control" aria-label="排序方式">
            <option value="newest" ${state.sortBy === "newest" ? "selected" : ""}>最新刊发</option>
            <option value="views" ${state.sortBy === "views" ? "selected" : ""}>最多展卷</option>
            <option value="reactions" ${state.sortBy === "reactions" ? "selected" : ""}>最多共鸣</option>
            <option value="shortest" ${state.sortBy === "shortest" ? "selected" : ""}>短篇优先</option>
          </select>
          <div style="display:inline-flex;border:1px solid var(--line-hairline);border-radius:6px;overflow:hidden;">
            <button type="button" class="btn-ghost" data-set-layout="editorial" style="border:none;padding:5px 9px;font-size:12px;background:${state.listLayout === "editorial" ? "var(--bg-subtle)" : "transparent"};cursor:pointer;" title="杂志图文视图">杂志</button>
            <button type="button" class="btn-ghost" data-set-layout="minimal" style="border:none;padding:5px 9px;font-size:12px;background:${state.listLayout === "minimal" ? "var(--bg-subtle)" : "transparent"};cursor:pointer;" title="极简索引目录">目录</button>
            <button type="button" class="btn-ghost" data-set-layout="grid" style="border:none;padding:5px 9px;font-size:12px;background:${state.listLayout === "grid" ? "var(--bg-subtle)" : "transparent"};cursor:pointer;" title="紧凑双栏卡片">双栏</button>
          </div>
        </div>
      </div>

      <div class="home-layout">
        <div>${streamHtml}</div>

        <aside class="editorial-sidebar">
          <div class="sidebar-module">
            <div class="author-bio-header">
              <div class="author-avatar">砚</div>
              <div>
                <div style="font-family:var(--font-serif);font-weight:700;font-size:15.5px;">${esc(seed.site.author)}</div>
                <div style="font-size:12px;color:var(--ink-muted);">${esc(seed.site.location)}</div>
              </div>
            </div>
            <p style="font-size:13px;color:var(--ink-secondary);margin:0;line-height:1.65;">${esc(seed.site.bio)}</p>
            <div class="stats-row-mini">
              <div><span class="stat-num">${state.posts.length}</span><span class="stat-lbl">长文手记</span></div>
              <div><span class="stat-num">${(totalWordCount() / 1000).toFixed(1)}k</span><span class="stat-lbl">累计字数</span></div>
              <div><span class="stat-num">${state.memos.length}</span><span class="stat-lbl">日常闪念</span></div>
            </div>
          </div>

          <div class="sidebar-module">
            <h3 class="module-heading">
              <span>专栏合集 · Series</span>
              <span style="font-size:11px;font-weight:400;color:var(--ink-muted);">连载</span>
            </h3>
            ${Object.entries(allSeries).map(([sName, count]) => `
              <div class="series-item ${state.seriesFilter === sName ? "is-active" : ""}" data-filter-series="${esc(sName)}">
                <span>《${esc(sName)}》</span>
                <span style="font-family:var(--font-mono);font-size:11.5px;color:var(--ink-muted);">${count} 篇</span>
              </div>
            `).join("")}
          </div>

          <div class="sidebar-module">
            <h3 class="module-heading">
              <span>最近闪念 · Memos</span>
              <button type="button" class="btn-ghost" data-goto-view="memos" style="border:none;font-size:12px;color:var(--accent);cursor:pointer;">全部 →</button>
            </h3>
            ${state.memos.slice(0, 2).map((m) => `
              <div style="padding:8px 0;border-bottom:1px dashed var(--line-hairline);font-size:12.5px;color:var(--ink-secondary);">
                <div style="font-size:11px;color:var(--ink-muted);margin-bottom:3px;">${esc(m.mood)} · ${esc(m.date.slice(5, 16))}</div>
                <div>${esc(m.text.slice(0, 66))}${m.text.length > 66 ? "…" : ""}</div>
              </div>
            `).join("")}
          </div>

          <div class="sidebar-module">
            <h3 class="module-heading"><span>主题索引 · Tags</span></h3>
            <div style="display:flex;flex-wrap:wrap;gap:6px;">
              ${Object.entries(allTags).map(([t, c]) => `
                <button type="button" class="tag-chip ${state.tagFilter === t ? "is-active" : ""}" data-filter-tag="${esc(t)}">#${esc(t)} <span style="opacity:0.6;">${c}</span></button>
              `).join("")}
            </div>
          </div>
        </aside>
      </div>
    `;
  }

  /* ========================================================================
     VIEW 2: DEEP IMMERSIVE ARTICLE READER
     ======================================================================== */
  function renderReaderView() {
    const post = state.posts.find((p) => p.id === state.activePostId) || state.posts[0];
    const parsed = MD.parseMarkdown(post.content, {
      allPosts: state.posts,
      sidenotes: post.sidenotes
    });
    state.currentSnippets = parsed.codeSnippets;

    const words = MD.countWords(post.content);
    const mins = MD.estimateReadMinutes(post.content);
    const isBookmarked = state.bookmarks.includes(post.id);
    const outbound = MD.extractOutboundLinks(post, state.posts);
    const backlinks = MD.getBacklinks(post, state.posts);
    const postHighlights = state.highlights[post.id] || [];
    const postComments = state.comments[post.id] || [];

    // Related posts by shared tags or series
    const related = state.posts
      .filter((p) => p.id !== post.id)
      .map((p) => {
        const shared = (p.tags || []).filter((t) => (post.tags || []).includes(t)).length + (p.series === post.series ? 1.5 : 0);
        return { post: p, score: shared };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 2)
      .map((x) => x.post);

    const reactionDefs = [
      { key: "fire", icon: "🔥", label: "醍醐灌顶" },
      { key: "bulb", icon: "💡", label: "有启发" },
      { key: "heart", icon: "❤️", label: "心有戚戚" },
      { key: "coffee", icon: "🍵", label: "好茶好文" },
      { key: "mind", icon: "🤯", label: "硬核手搓" }
    ];

    return `
      <div class="reader-toolbar">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn" id="btn-back-home" data-goto-view="home">← 返回书目</button>
          <button type="button" class="btn" id="btn-edit-current-post" data-edit-post="${esc(post.id)}">✎ 编辑本文</button>
          <button type="button" class="btn" id="btn-bookmark-reader" data-toggle-bookmark="${esc(post.id)}">
            ${isBookmarked ? "★ 已收藏" : "☆ 收藏"}
          </button>
        </div>

        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
          <button type="button" class="btn ${state.readerFont === "serif" ? "btn-primary" : ""}" data-set-font="serif">衬线</button>
          <button type="button" class="btn ${state.readerFont === "sans" ? "btn-primary" : ""}" data-set-font="sans">无衬线</button>
          <button type="button" class="btn ${state.readerFont === "mono" ? "btn-primary" : ""}" data-set-font="mono">等宽</button>
          <button type="button" class="btn" id="btn-font-smaller" title="缩小字号">A-</button>
          <button type="button" class="btn" id="btn-font-larger" title="放大字号">A+</button>
          <button type="button" class="btn" id="btn-toggle-width">${state.readerWidth === "wide" ? "标准行宽" : "宽屏阅读"}</button>
          <button type="button" class="btn ${state.ttsSpeaking ? "btn-primary" : ""}" id="btn-tts-read">
            ${state.ttsSpeaking ? "⏹ 停止朗读" : "🔊 语音朗读"}
          </button>
          <button type="button" class="btn ${state.spotlightMode ? "btn-primary" : ""}" id="btn-toggle-spotlight" title="仅高亮鼠标所在段落">🔦 聚光灯</button>
          <button type="button" class="btn" id="btn-enter-zen" title="隐藏导航进入沉浸禅模式">🧘 禅模式</button>
        </div>
      </div>

      <div class="reader-layout">
        <aside class="reader-sidebar">
          <div class="toc-box">
            <div style="font-weight:700;font-family:var(--font-serif);margin-bottom:8px;display:flex;justify-content:space-between;">
              <span>章节目录</span>
              <span id="reader-pct-badge" style="font-family:var(--font-mono);font-size:11px;color:var(--accent);">0%</span>
            </div>
            ${parsed.toc.length ? `
              <ul class="toc-list">
                ${parsed.toc.map((item) => `
                  <li><a href="#${item.id}" class="toc-link ${item.level === 3 ? "toc-h3" : ""}" data-toc-jump="${item.id}">${esc(item.text)}</a></li>
                `).join("")}
              </ul>
            ` : `<div style="color:var(--ink-muted);font-size:12px;">短篇随笔，一气呵成</div>`}
          </div>

          <div class="toc-box" style="font-size:12px;color:var(--ink-secondary);">
            <div style="font-weight:600;color:var(--ink-primary);margin-bottom:6px;">划词百宝箱提示</div>
            <div>在正文中用鼠标<strong>划选任意句子</strong>，即可一键荧光笔摘录或生成<strong>可下载的 PNG 金句海报</strong>。</div>
          </div>
        </aside>

        <article class="article-paper ${parsed.hasSidenotes ? "has-sidenotes" : ""}" id="reader-article-paper">
          <header class="article-header">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:12.5px;color:var(--ink-muted);">
              <span class="stamp-badge">${esc(post.category)}</span>
              ${post.series ? `<span>专栏：《${esc(post.series)}》</span><span>·</span>` : ""}
              <span class="maturity-badge">${maturityLabel(post.maturity)}</span>
              <span>·</span>
              <span style="font-family:var(--font-mono);">刊于 ${esc(post.date)}</span>
              <span>·</span>
              <span>${words} 字 / 约 ${mins} 分钟</span>
              <span>·</span>
              <span>${post.views || 1} 阅读</span>
            </div>
            <h1 class="article-h1">${esc(post.title)}</h1>
            ${post.subtitle ? `<p class="article-subtitle">${esc(post.subtitle)}</p>` : ""}
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              ${(post.tags || []).map((t) => `<button type="button" class="tag-chip" data-reader-tag="${esc(t)}">#${esc(t)}</button>`).join("")}
            </div>
          </header>

          ${post.coverKey ? `
            <figure style="max-width:var(--reader-measure);margin:0 0 26px;">
              <div id="article-cover-zoom" style="border-radius:8px;overflow:hidden;border:1px solid var(--line-hairline);max-height:360px;cursor:zoom-in;">
                ${MD.renderCoverSvg(post.coverKey, post.title)}
              </div>
              ${post.coverCaption ? `<figcaption style="font-size:12px;color:var(--ink-muted);text-align:center;margin-top:7px;">▲ ${esc(post.coverCaption)}（点击插画可放大端详）</figcaption>` : ""}
            </figure>
          ` : ""}

          ${post.tldr ? `
            <div class="tldr-card">
              <div class="tldr-title">✦ 核心导读 · TL;DR</div>
              <div>${esc(post.tldr)}</div>
            </div>
          ` : ""}

          <div class="prose" id="reader-prose-body">
            ${parsed.html}
          </div>

          <!-- Saved Reader Highlights & Margin Notes for this Post -->
          <div id="reader-highlights-box" style="max-width:var(--reader-measure);margin-top:28px;${postHighlights.length ? "" : "display:none;"}">
            <div class="backlinks-panel" style="border-color:var(--amber);">
              <div style="font-weight:700;font-family:var(--font-serif);margin-bottom:8px;font-size:14px;">🖍 我的划线与私人批注 (${postHighlights.length})</div>
              ${postHighlights.map((h) => `
                <div style="padding:8px 0;border-bottom:1px dashed var(--line-hairline);font-size:13px;">
                  <div style="background:var(--highlight);padding:4px 8px;border-radius:4px;font-family:var(--font-serif);">“${esc(h.quote)}”</div>
                  ${h.note ? `<div style="margin-top:4px;color:var(--ink-secondary);">批注：${esc(h.note)}</div>` : ""}
                  <div style="display:flex;justify-content:space-between;margin-top:4px;font-size:11px;color:var(--ink-muted);">
                    <span>${esc(h.date)}</span>
                    <button type="button" class="btn-ghost" data-del-highlight="${esc(h.id)}" style="border:none;color:var(--accent);cursor:pointer;font-size:11px;">删除</button>
                  </div>
                </div>
              `).join("")}
            </div>
          </div>

          <!-- Emoji Micro-Reactions + Virtual Tea/Coffee Tip Jar + Share Tools -->
          <div class="reactions-bar" style="max-width:var(--reader-measure);">
            <div class="reaction-pills">
              ${reactionDefs.map((r) => {
                const rKey = `${post.id}:${r.key}`;
                const reacted = Boolean(state.reactedMap[rKey]);
                const count = (post.reactions && post.reactions[r.key]) || 0;
                return `
                  <button type="button" class="reaction-btn ${reacted ? "is-reacted" : ""}" data-react-key="${r.key}" title="${r.label}">
                    <span>${r.icon}</span>
                    <span>${count}</span>
                  </button>
                `;
              }).join("")}
            </div>

            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="btn" id="btn-copy-post-md">复制全文 MD</button>
              <button type="button" class="btn" id="btn-make-post-poster">生成分享海报</button>
              <button type="button" class="btn btn-primary" id="btn-open-tipjar">🍵 请博主煮壶茶</button>
            </div>
          </div>

          <!-- Bi-directional Links (Outbound & Backlinks) -->
          <div class="backlinks-panel" style="max-width:var(--reader-measure);">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
              <strong style="font-family:var(--font-serif);font-size:14.5px;">⇄ 数字花园双向链接拓扑</strong>
              <button type="button" class="btn-ghost" data-goto-view="garden" style="border:none;color:var(--pine);font-size:12px;cursor:pointer;">在知识图谱中查看 →</button>
            </div>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px;font-size:13px;">
              <div>
                <div style="color:var(--ink-muted);font-size:11.5px;margin-bottom:5px;">本文引用的节点 (${outbound.length})</div>
                ${outbound.length ? outbound.map((p) => `<div style="margin-bottom:4px;"><button type="button" class="wikilink" data-open-post="${esc(p.id)}">→ ${esc(p.title.split("：")[0])}</button></div>`).join("") : `<div style="color:var(--ink-muted);">暂无出链</div>`}
              </div>
              <div>
                <div style="color:var(--ink-muted);font-size:11.5px;margin-bottom:5px;">反向链接提及本文 (${backlinks.length})</div>
                ${backlinks.length ? backlinks.map((p) => `<div style="margin-bottom:4px;"><button type="button" class="wikilink" data-open-post="${esc(p.id)}">← ${esc(p.title.split("：")[0])}</button></div>`).join("") : `<div style="color:var(--ink-muted);">暂无反向提及</div>`}
              </div>
            </div>
          </div>

          <!-- Related Essays -->
          ${related.length ? `
            <div style="max-width:var(--reader-measure);margin-top:22px;">
              <div style="font-family:var(--font-serif);font-weight:700;font-size:14.5px;margin-bottom:10px;">延伸阅读推荐</div>
              <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px;">
                ${related.map((rp) => `
                  <div class="sidebar-module" style="padding:13px;cursor:pointer;" data-open-post="${esc(rp.id)}">
                    <div style="font-size:11px;color:var(--ink-muted);">${esc(rp.category)} · ${esc(rp.date)}</div>
                    <div style="font-family:var(--font-serif);font-weight:700;font-size:14px;margin-top:4px;">${esc(rp.title)}</div>
                  </div>
                `).join("")}
              </div>
            </div>
          ` : ""}

          <!-- Threaded Comments Section -->
          <section class="comments-section" style="max-width:var(--reader-measure);">
            <h3 style="font-family:var(--font-serif);font-size:18px;margin:0 0 14px;">书友批注与讨论 (${postComments.length})</h3>
            <form class="comment-form" id="reader-comment-form">
              <input type="hidden" id="comment-reply-to" value="" />
              <div id="reply-banner" style="display:none;font-size:12px;color:var(--accent);margin-bottom:8px;"></div>
              <div class="form-row">
                <input type="text" id="comment-author-input" class="input-field" placeholder="你的称呼（如：山间客）" required />
                <input type="text" id="comment-site-input" class="input-field" placeholder="个人博客或寄语（选填）" />
              </div>
              <textarea id="comment-body-input" class="textarea-field" rows="3" placeholder="写下读后感、探讨或补充见解..." required></textarea>
              <div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px;">
                <span style="font-size:11.5px;color:var(--ink-muted);">评论实时保存在本地书房存储中</span>
                <button type="submit" class="btn btn-primary" id="btn-submit-comment">发表批注</button>
              </div>
            </form>

            <div>
              ${postComments.length ? postComments.map((c) => `
                <div class="comment-item">
                  <div style="display:flex;align-items:center;justify-content:space-between;font-size:12.5px;">
                    <div>
                      <strong>${esc(c.author)}</strong>
                      ${c.isOwner ? `<span class="stamp-badge" style="margin-left:5px;">博主</span>` : ""}
                      <span style="color:var(--ink-muted);margin-left:8px;font-family:var(--font-mono);font-size:11.5px;">${esc(c.date)}</span>
                    </div>
                    <div style="display:flex;gap:8px;">
                      <button type="button" class="btn-ghost" data-like-comment="${esc(c.id)}" style="border:none;cursor:pointer;font-size:12px;color:var(--ink-muted);">♥ ${c.likes || 0}</button>
                      <button type="button" class="btn-ghost" data-reply-comment="${esc(c.id)}" data-reply-author="${esc(c.author)}" style="border:none;cursor:pointer;font-size:12px;color:var(--accent);">回复</button>
                    </div>
                  </div>
                  <p style="margin:6px 0 0;font-size:14px;color:var(--ink-primary);line-height:1.65;">${esc(c.text)}</p>
                  ${(c.replies && c.replies.length) ? `
                    <div class="comment-replies">
                      ${c.replies.map((r) => `
                        <div style="padding:6px 0;">
                          <div style="font-size:12px;">
                            <strong>${esc(r.author)}</strong>
                            ${r.isOwner ? `<span class="stamp-badge" style="margin-left:4px;">博主</span>` : ""}
                            <span style="color:var(--ink-muted);margin-left:8px;font-family:var(--font-mono);">${esc(r.date)}</span>
                          </div>
                          <div style="font-size:13.5px;margin-top:3px;color:var(--ink-secondary);">${esc(r.text)}</div>
                        </div>
                      `).join("")}
                    </div>
                  ` : ""}
                </div>
              `).join("") : `<div style="color:var(--ink-muted);font-size:13px;padding:12px 0;">虚席以待，留下第一条共鸣吧。</div>`}
            </div>
          </section>
        </article>
      </div>
    `;
  }

  /* ========================================================================
     VIEW 3: DIGITAL GARDEN KNOWLEDGE GRAPH & WRITING HEATMAP
     ======================================================================== */
  function renderGardenView() {
    const filteredGardenPosts = state.posts.filter((p) => state.gardenMaturity === "all" || p.maturity === state.gardenMaturity);
    return `
      <section class="editorial-intro">
        <div class="editorial-intro-copy">
          <div class="editorial-issue-line">DIGITAL GARDEN · FORCE-DIRECTED TOPOLOGY</div>
          <h1 class="editorial-headline">常青知识花园与双向链接星图</h1>
          <p class="editorial-subcopy">每一篇文章与标签都是一颗带质量的物理节点。<strong>拖拽节点</strong>观察引力回弹，<strong>点击任意文章圆点</strong>直接展卷阅读。</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="filter-pill ${state.gardenMaturity === "all" ? "is-active" : ""}" data-garden-mat="all">全部节点 (${state.posts.length})</button>
          <button type="button" class="filter-pill ${state.gardenMaturity === "evergreen" ? "is-active" : ""}" data-garden-mat="evergreen">🌳 常青</button>
          <button type="button" class="filter-pill ${state.gardenMaturity === "budding" ? "is-active" : ""}" data-garden-mat="budding">🌿 生长中</button>
          <button type="button" class="filter-pill ${state.gardenMaturity === "seedling" ? "is-active" : ""}" data-garden-mat="seedling">🌱 幼苗</button>
        </div>
      </section>

      <div class="garden-grid">
        <div>
          <div class="graph-stage-card">
            <div class="embed-header">
              <span><strong>实时力导向图谱</strong> · 松烟绿=常青 · 朱砂红=生长中 · 琥珀黄=幼苗</span>
              <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;font-size:12px;">
                <input type="checkbox" id="toggle-graph-tags" ${state.gardenIncludeTags ? "checked" : ""} style="accent-color:var(--accent);" />
                显示 #标签 枢纽节点
              </label>
            </div>
            <div class="graph-canvas-wrap">
              <canvas id="garden-graph-canvas"></canvas>
            </div>
          </div>

          <div class="heatmap-card">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;flex-wrap:wrap;gap:8px;">
              <strong style="font-family:var(--font-serif);font-size:15px;">年度耕耘热力图 · Writing Cadence</strong>
              <span style="font-size:12px;color:var(--ink-muted);">悬停方块查看当日字数 · 累计 ${(totalWordCount()).toLocaleString()} 字</span>
            </div>
            ${window.BlogGraph.renderWritingHeatmapSvg(state.posts, state.memos)}
          </div>
        </div>

        <aside class="editorial-sidebar">
          <div class="sidebar-module">
            <h3 class="module-heading"><span>花园卡片目录 (${filteredGardenPosts.length})</span></h3>
            <div style="display:flex;flex-direction:column;gap:10px;">
              ${filteredGardenPosts.map((p) => {
                const outCount = MD.extractOutboundLinks(p, state.posts).length;
                const inCount = MD.getBacklinks(p, state.posts).length;
                return `
                  <div style="padding-bottom:9px;border-bottom:1px dashed var(--line-hairline);cursor:pointer;" data-open-post="${esc(p.id)}">
                    <div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--ink-muted);">
                      <span>${maturityLabel(p.maturity)}</span>
                      <span style="font-family:var(--font-mono);">⇄ ${outCount + inCount} 连接</span>
                    </div>
                    <div style="font-family:var(--font-serif);font-weight:700;font-size:14px;margin-top:3px;color:var(--ink-primary);">${esc(p.title)}</div>
                  </div>
                `;
              }).join("")}
            </div>
          </div>
        </aside>
      </div>
    `;
  }

  /* ========================================================================
     VIEW 4: MEMOS (碎碎念闪念笔记)
     ======================================================================== */
  function renderMemosView() {
    return `
      <section class="editorial-intro">
        <div class="editorial-intro-copy">
          <div class="editorial-issue-line">EPHEMERAL SPARKS · MICROBLOG &amp; FIELD NOTES</div>
          <h1 class="editorial-headline">碎碎念与日常吉光片羽</h1>
          <p class="editorial-subcopy">不值得写成三千字长文的半截灵感、深夜调试顿悟、街角风物与读书摘句，都先收纳进这只随身卡片盒。</p>
        </div>
      </section>

      <div style="max-width:760px;margin:0 auto;">
        <form class="memo-composer" id="memo-publish-form">
          <textarea id="memo-input-text" class="textarea-field" rows="3" placeholder="记录此刻一闪而过的念头...（支持输入话题，发布后即时存入书房）" required></textarea>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-top:10px;">
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
              <select id="memo-input-mood" class="select-control">
                <option value="🍵 煮茶">🍵 煮茶</option>
                <option value="💡 顿悟">💡 顿悟</option>
                <option value="⌨️ 手搓">⌨️ 手搓</option>
                <option value="🌙 夜读">🌙 夜读</option>
                <option value="🌿 散步">🌿 散步</option>
              </select>
              <input type="text" id="memo-input-tags" class="inline-search-input" placeholder="标签，逗号分隔" value="灵感随记" />
            </div>
            <button type="submit" class="btn btn-primary" id="btn-publish-memo">记下一笔</button>
          </div>
        </form>

        <div class="memo-stream">
          ${state.memos.map((m) => `
            <div class="memo-card">
              <div style="display:flex;align-items:center;justify-content:space-between;font-size:12px;color:var(--ink-muted);margin-bottom:8px;">
                <div>
                  <span class="stamp-badge">${esc(m.mood)}</span>
                  <span style="font-family:var(--font-mono);margin-left:8px;">${esc(m.date)}</span>
                </div>
                <button type="button" class="btn-ghost" data-like-memo="${esc(m.id)}" style="border:none;cursor:pointer;color:var(--accent);font-size:12.5px;">♥ ${m.likes || 0}</button>
              </div>
              <p style="margin:0 0 10px;font-size:14.5px;line-height:1.72;color:var(--ink-primary);">${esc(m.text)}</p>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                ${(m.tags || []).map((t) => `<span class="tag-chip">#${esc(t)}</span>`).join("")}
              </div>
            </div>
          `).join("")}
        </div>
      </div>
    `;
  }

  /* ========================================================================
     VIEW 5: ARCHIVE TIMELINE, /NOW & MEDIA SHELF (归档与此刻)
     ======================================================================== */
  function renderArchiveView() {
    const sorted = [...state.posts].sort((a, b) => String(b.date).localeCompare(String(a.date)));
    const byMonth = {};
    sorted.forEach((p) => {
      const ym = String(p.date).slice(0, 7);
      if (!byMonth[ym]) byMonth[ym] = [];
      byMonth[ym].push(p);
    });

    const now = seed.now;
    return `
      <section class="editorial-intro">
        <div class="editorial-intro-copy">
          <div class="editorial-issue-line">CHRONICLE &amp; /NOW PAGE · INSPIRED BY DEREK SIVERS</div>
          <h1 class="editorial-headline">此刻近况、书影音架与编年归档</h1>
          <p class="editorial-subcopy">左栏记录我最近在读什么、听什么、手搓什么玩具；右栏按年月编排本站全部文章的时间切片。</p>
        </div>
      </section>

      <div class="home-layout" style="grid-template-columns:1fr 1.1fr;">
        <div style="display:flex;flex-direction:column;gap:18px;">
          <div class="sidebar-module">
            <h2 class="module-heading"><span>此刻 · /Now</span><span style="font-family:var(--font-mono);font-size:11.5px;font-weight:400;color:var(--ink-muted);">更新于 ${esc(now.updatedAt)}</span></h2>
            <p style="margin:0 0 10px;font-size:14px;"><strong>状态：</strong>${esc(now.status)}</p>
            <p style="margin:0 0 14px;font-size:13px;color:var(--ink-secondary);"><strong>坐标：</strong>${esc(now.location)}</p>

            <div style="background:var(--bg-subtle);padding:12px;border-radius:7px;margin-bottom:10px;">
              <div style="display:flex;justify-content:space-between;font-size:12.5px;font-weight:600;">
                <span>📖 正在阅读：${esc(now.reading.title)}</span>
                <span style="font-family:var(--font-mono);color:var(--accent);">${now.reading.progress}%</span>
              </div>
              <div style="height:5px;background:var(--line-hairline);border-radius:99px;margin:7px 0;">
                <div style="height:100%;width:${now.reading.progress}%;background:var(--pine);border-radius:99px;"></div>
              </div>
              <div style="font-size:12px;color:var(--ink-secondary);">${esc(now.reading.note)}</div>
            </div>

            <div style="font-size:13px;margin-top:12px;">
              <div style="font-weight:600;margin-bottom:6px;">🛠 正在手搓的计划</div>
              ${now.building.map((b) => `
                <div style="padding:5px 0;font-size:12.5px;color:var(--ink-secondary);">
                  ${b.done ? "✅" : "⏳"} <strong>${esc(b.name)}</strong> — ${esc(b.desc)}
                </div>
              `).join("")}
            </div>
          </div>

          <div class="sidebar-module">
            <h2 class="module-heading"><span>近期精神食粮 · 书影音架</span></h2>
            <div style="display:flex;flex-direction:column;gap:12px;">
              ${now.mediaShelf.map((item) => `
                <div style="padding-bottom:10px;border-bottom:1px dashed var(--line-hairline);">
                  <div style="display:flex;justify-content:space-between;align-items:center;">
                    <span style="font-weight:600;font-size:13.5px;"><span class="stamp-badge" style="margin-right:6px;">${esc(item.type)}</span>${esc(item.title)}</span>
                    <span style="color:var(--amber);font-size:12px;">${esc(item.rating)}</span>
                  </div>
                  <div style="font-size:12px;color:var(--ink-muted);margin-top:2px;">${esc(item.creator)}</div>
                  <div style="font-size:12.5px;color:var(--ink-secondary);margin-top:4px;">${esc(item.comment)}</div>
                </div>
              `).join("")}
            </div>
          </div>
        </div>

        <div class="sidebar-module">
          <h2 class="module-heading"><span>编年史归档 · ${state.posts.length} 篇长文</span><span style="font-family:var(--font-mono);font-size:11.5px;font-weight:400;">${totalWordCount().toLocaleString()} 字</span></h2>
          ${Object.entries(byMonth).map(([ym, list]) => `
            <div style="margin-bottom:20px;">
              <div style="font-family:var(--font-mono);font-size:13px;font-weight:700;color:var(--accent);margin-bottom:8px;">${esc(ym)}</div>
              <div style="border-left:2px solid var(--line-hairline);padding-left:14px;display:flex;flex-direction:column;gap:10px;">
                ${list.map((p) => `
                  <div style="cursor:pointer;" data-open-post="${esc(p.id)}">
                    <div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px;">
                      <span style="font-family:var(--font-serif);font-weight:700;font-size:15px;color:var(--ink-primary);">${esc(p.title)}</span>
                      <span style="font-family:var(--font-mono);font-size:11.5px;color:var(--ink-muted);white-space:nowrap;">${esc(p.date.slice(5))} · ${MD.countWords(p.content)}字</span>
                    </div>
                    <div style="font-size:12px;color:var(--ink-muted);">${esc(p.category)} · ${maturityLabel(p.maturity)}</div>
                  </div>
                `).join("")}
              </div>
            </div>
          `).join("")}
        </div>
      </div>
    `;
  }

  /* ========================================================================
     VIEW 6: GUESTBOOK WITH CINNABAR STAMPS & FRIEND LINKS (留言与友链)
     ======================================================================== */
  function renderCommunityView() {
    return `
      <section class="editorial-intro">
        <div class="editorial-intro-copy">
          <div class="editorial-issue-line">GUESTBOOK &amp; INDIEWEB BLOGROLL</div>
          <h1 class="editorial-headline">茶寮签字簿与独立博客友链</h1>
          <p class="editorial-subcopy">路过这间书房的朋友，不妨定制一枚你的两字朱砂私印，在墙上留张便签；也可以顺着友链去拜访其他有趣的独立灵魂。</p>
        </div>
      </section>

      <div class="sidebar-module" style="margin-bottom:26px;">
        <h2 class="module-heading"><span>盖印留笺 · 写下你的足迹</span></h2>
        <form id="guestbook-form" style="display:grid;grid-template-columns:1fr 130px 1fr;gap:10px;align-items:start;">
          <input type="text" id="gb-author" class="input-field" placeholder="署名（如：云游散人）" required />
          <input type="text" id="gb-stamp" class="input-field" maxlength="2" placeholder="两字印文" />
          <div style="grid-column:1 / -1;">
            <textarea id="gb-message" class="textarea-field" rows="2" placeholder="留下一句问候、读后感或你的博客地址..." required></textarea>
          </div>
          <div style="grid-column:1 / -1;display:flex;justify-content:flex-end;">
            <button type="submit" class="btn btn-primary" id="btn-submit-guestbook">钤印张贴</button>
          </div>
        </form>

        <div class="guestbook-wall">
          ${state.guestbook.map((g) => `
            <div class="sticky-note">
              <p style="margin:0 0 14px;font-family:var(--font-serif);font-size:14px;line-height:1.7;color:var(--ink-primary);">“${esc(g.message)}”</p>
              <div style="display:flex;align-items:center;justify-content:space-between;padding-top:10px;border-top:1px dashed var(--line-hairline);">
                <div>
                  <div style="font-weight:600;font-size:13px;">${esc(g.author)}</div>
                  <div style="font-family:var(--font-mono);font-size:11px;color:var(--ink-muted);">${esc(g.date)}</div>
                </div>
                <div class="note-seal" title="${esc(g.author)}之印">${esc(g.stamp || g.author.slice(0, 2))}</div>
              </div>
            </div>
          `).join("")}
        </div>
      </div>

      <div class="sidebar-module">
        <div class="module-heading">
          <span>独立博客邻里 · Blogroll (${seed.friends.length})</span>
          <button type="button" class="btn" id="btn-copy-friend-spec" style="padding:3px 9px;font-size:11.5px;">复制本站友链信息</button>
        </div>
        <div class="friends-grid">
          ${seed.friends.map((f) => `
            <div class="friend-card" data-visit-friend="${esc(f.name)}">
              <div class="author-avatar" style="width:40px;height:40px;font-size:15px;">${esc(f.avatar)}</div>
              <div>
                <div style="font-weight:700;font-family:var(--font-serif);font-size:14.5px;">${esc(f.name)}</div>
                <div style="font-size:12px;color:var(--ink-secondary);margin-top:2px;">${esc(f.desc)}</div>
              </div>
            </div>
          `).join("")}
        </div>
      </div>
    `;
  }

  /* ========================================================================
     VIEW 7: LIVE MARKDOWN STUDIO CMS (内置手搓写作工作台)
     ======================================================================== */
  function renderStudioView() {
    const d = state.studioDraft;
    const previewParsed = MD.parseMarkdown(d.content, { allPosts: state.posts });
    const words = MD.countWords(d.content);

    return `
      <section class="editorial-intro" style="margin-bottom:20px;padding-bottom:16px;">
        <div class="editorial-intro-copy">
          <div class="editorial-issue-line">ARTISAN MARKDOWN STUDIO · LIVE PREVIEW &amp; DATA OWNERSHIP</div>
          <h1 class="editorial-headline">${state.studioEditId ? "修订文章手稿" : "手搓新篇章 · 实时双栏工作台"}</h1>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <select id="studio-load-select" class="select-control" aria-label="加载已有文章编辑">
            <option value="">+ 新建空白手稿</option>
            ${state.posts.map((p) => `<option value="${esc(p.id)}" ${state.studioEditId === p.id ? "selected" : ""}>编辑：《${esc(p.title.slice(0, 18))}》</option>`).join("")}
          </select>
          <button type="button" class="btn" id="btn-export-md">下载 .md</button>
          <button type="button" class="btn" id="btn-export-json">导出全站备份</button>
          <button type="button" class="btn btn-primary" id="btn-publish-studio">${state.studioEditId ? "保存修订并更新" : "刊发至博客"}</button>
        </div>
      </section>

      <div class="sidebar-module" style="margin-bottom:16px;padding:14px 16px;">
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;">
          <input type="text" id="studio-title" class="input-field" placeholder="文章主标题..." value="${esc(d.title)}" />
          <input type="text" id="studio-subtitle" class="input-field" placeholder="副标题或题记..." value="${esc(d.subtitle)}" />
          <select id="studio-category" class="select-control">
            ${["深度长文", "技术手记", "设计与美学", "生活随笔"].map((c) => `<option value="${c}" ${d.category === c ? "selected" : ""}>分类：${c}</option>`).join("")}
          </select>
          <select id="studio-maturity" class="select-control">
            <option value="seedling" ${d.maturity === "seedling" ? "selected" : ""}>🌱 幼苗 (Seedling)</option>
            <option value="budding" ${d.maturity === "budding" ? "selected" : ""}>🌿 生长中 (Budding)</option>
            <option value="evergreen" ${d.maturity === "evergreen" ? "selected" : ""}>🌳 常青 (Evergreen)</option>
          </select>
          <select id="studio-cover" class="select-control">
            <option value="craftDesk" ${d.coverKey === "craftDesk" ? "selected" : ""}>插画：冬夜木刻书桌</option>
            <option value="digitalGarden" ${d.coverKey === "digitalGarden" ? "selected" : ""}>插画：博物根系星图</option>
            <option value="systemsWaves" ${d.coverKey === "systemsWaves" ? "selected" : ""}>插画：齿轮与浮世海浪</option>
            <option value="procedural-typo" ${d.coverKey === "procedural-typo" ? "selected" : ""}>生成版画：排印网格</option>
            <option value="procedural-mountain" ${d.coverKey === "procedural-mountain" ? "selected" : ""}>生成版画：远山暮色</option>
            <option value="procedural-circuit" ${d.coverKey === "procedural-circuit" ? "selected" : ""}>生成版画：本地几何</option>
          </select>
          <input type="text" id="studio-tags" class="input-field" placeholder="标签（逗号分隔）" value="${esc(d.tags)}" />
        </div>
      </div>

      <div class="studio-grid">
        <div class="studio-pane">
          <div class="studio-toolbar">
            <button type="button" class="btn" data-md-insert="## 小节标题\n">H2</button>
            <button type="button" class="btn" data-md-insert="**重点文字**">粗体</button>
            <button type="button" class="btn" data-md-insert="[[手搓一间数字书房]]">[[双向链接]]</button>
            <button type="button" class="btn" data-md-insert="[^note]\n\n[^note]: 这里填写页边旁注内容。">[^旁注]</button>
            <button type="button" class="btn" data-md-insert="\n:::callout 思考札记\n写下可折叠的补充说明...\n:::\n">折叠框</button>
            <button type="button" class="btn" data-md-insert="\n\`\`\`js\nconsole.log('Hello Handcrafted Blog!');\n\`\`\`\n">可运行 JS</button>
            <span id="studio-word-counter" style="margin-left:auto;font-family:var(--font-mono);font-size:11.5px;color:var(--ink-muted);">${words} 字 · 约 ${MD.estimateReadMinutes(d.content)} min</span>
          </div>
          <textarea id="studio-textarea" class="studio-editor-textarea" aria-label="Markdown 正文编辑器">${esc(d.content)}</textarea>
        </div>

        <div class="studio-pane">
          <div class="studio-toolbar" style="justify-content:space-between;">
            <span style="font-size:12px;font-weight:600;">实时纸本排印预览</span>
            <span style="font-size:11.5px;color:var(--pine);">● 草稿自动保存中</span>
          </div>
          <div class="studio-preview-body">
            <h2 id="studio-preview-title" style="font-family:var(--font-serif);margin:0 0 6px;">${esc(d.title || "（未命名手稿）")}</h2>
            <p id="studio-preview-sub" style="color:var(--ink-secondary);font-size:14px;margin:0 0 16px;${d.subtitle ? "" : "display:none;"}">${esc(d.subtitle)}</p>
            <div class="prose" id="studio-live-preview" style="font-size:15.5px;">
              ${previewParsed.html}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  /* ========================================================================
     MOUNT & BIND EVENTS AFTER RENDERING MAIN STAGE
     ======================================================================== */
  let tocObserver = null;

  function renderMainStage() {
    const stage = document.getElementById("main-stage");
    if (!stage) return;

    if (tocObserver) {
      tocObserver.disconnect();
      tocObserver = null;
    }

    if (state.view === "reader") stage.innerHTML = renderReaderView();
    else if (state.view === "garden") stage.innerHTML = renderGardenView();
    else if (state.view === "memos") stage.innerHTML = renderMemosView();
    else if (state.view === "archive") stage.innerHTML = renderArchiveView();
    else if (state.view === "community") stage.innerHTML = renderCommunityView();
    else if (state.view === "studio") stage.innerHTML = renderStudioView();
    else stage.innerHTML = renderHomeView();

    bindStageEvents();
    updateReadingProgress();
  }

  function bindStageEvents() {
    const stage = document.getElementById("main-stage");
    if (!stage) return;

    // Home bindings
    const mottoBtn = document.getElementById("btn-next-motto");
    if (mottoBtn) {
      mottoBtn.onclick = () => {
        state.mottoIdx++;
        const el = document.getElementById("motto-text");
        if (el) el.textContent = seed.site.mottoList[state.mottoIdx % seed.site.mottoList.length];
      };
    }

    const searchInput = document.getElementById("home-search-input");
    if (searchInput) {
      searchInput.oninput = (e) => {
        const pos = e.target.selectionStart;
        state.searchQuery = e.target.value;
        renderMainStage();
        const nextInput = document.getElementById("home-search-input");
        if (nextInput) {
          nextInput.focus();
          nextInput.setSelectionRange(pos, pos);
        }
      };
    }

    const sortSel = document.getElementById("home-sort-select");
    if (sortSel) {
      sortSel.onchange = (e) => {
        state.sortBy = e.target.value;
        renderMainStage();
      };
    }

    const bmFilterBtn = document.getElementById("btn-filter-bookmarks");
    if (bmFilterBtn) {
      bmFilterBtn.onclick = () => {
        state.onlyBookmarks = !state.onlyBookmarks;
        renderMainStage();
      };
    }

    const clearSubBtn = document.getElementById("btn-clear-subfilter");
    if (clearSubBtn) {
      clearSubBtn.onclick = () => {
        state.tagFilter = "";
        state.seriesFilter = "";
        renderMainStage();
      };
    }

    const resetBtn = document.getElementById("btn-reset-filters");
    if (resetBtn) {
      resetBtn.onclick = () => {
        state.categoryFilter = "全部";
        state.tagFilter = "";
        state.seriesFilter = "";
        state.onlyBookmarks = false;
        state.searchQuery = "";
        renderMainStage();
      };
    }

    // Reader bindings
    if (state.view === "reader") {
      window.BlogGraph.mountSpringDemo();
      setupTocScrollSpy();

      const smaller = document.getElementById("btn-font-smaller");
      const larger = document.getElementById("btn-font-larger");
      const widthBtn = document.getElementById("btn-toggle-width");
      const zenBtn = document.getElementById("btn-enter-zen");
      const spotBtn = document.getElementById("btn-toggle-spotlight");
      const ttsBtn = document.getElementById("btn-tts-read");
      const copyMdBtn = document.getElementById("btn-copy-post-md");
      const posterBtn = document.getElementById("btn-make-post-poster");
      const tipBtn = document.getElementById("btn-open-tipjar");
      const coverZoom = document.getElementById("article-cover-zoom");

      if (smaller) smaller.onclick = () => { state.readerSize = Math.max(14, state.readerSize - 1); persist(); applyShellAttributes(); };
      if (larger) larger.onclick = () => { state.readerSize = Math.min(23, state.readerSize + 1); persist(); applyShellAttributes(); };
      if (widthBtn) widthBtn.onclick = () => {
        state.readerWidth = state.readerWidth === "wide" ? "normal" : "wide";
        persist();
        applyShellAttributes();
        renderMainStage();
      };
      if (zenBtn) zenBtn.onclick = () => {
        state.zenMode = true;
        applyShellAttributes();
        showToast("已进入禅读模式，按 Esc 或右上角按钮可退出");
      };
      if (spotBtn) spotBtn.onclick = () => {
        state.spotlightMode = !state.spotlightMode;
        applyShellAttributes();
        renderMainStage();
      };
      if (ttsBtn) ttsBtn.onclick = toggleArticleTts;
      if (copyMdBtn) copyMdBtn.onclick = () => {
        const post = state.posts.find((p) => p.id === state.activePostId);
        if (post && navigator.clipboard) {
          navigator.clipboard.writeText(`# ${post.title}\n\n${post.content}`);
          showToast("全文 Markdown 已复制到剪贴板");
        }
      };
      if (posterBtn) posterBtn.onclick = () => {
        const post = state.posts.find((p) => p.id === state.activePostId);
        if (post) openQuotePosterModal(post.tldr || post.subtitle || post.title, post.title);
      };
      if (tipBtn) tipBtn.onclick = openTipJarModal;
      if (coverZoom) coverZoom.onclick = () => openLightboxModal(coverZoom.innerHTML);

      const commentForm = document.getElementById("reader-comment-form");
      if (commentForm) {
        commentForm.onsubmit = (e) => {
          e.preventDefault();
          const author = document.getElementById("comment-author-input").value.trim();
          const text = document.getElementById("comment-body-input").value.trim();
          const replyTo = document.getElementById("comment-reply-to").value;
          if (!author || !text) return;

          const nowStr = new Date().toISOString().slice(0, 16).replace("T", " ");
          if (!state.comments[state.activePostId]) state.comments[state.activePostId] = [];
          const list = state.comments[state.activePostId];

          if (replyTo) {
            const parent = list.find((c) => c.id === replyTo);
            if (parent) {
              parent.replies = parent.replies || [];
              parent.replies.push({ id: `r-${Date.now()}`, author, isOwner: author === seed.site.author, date: nowStr, text });
            }
          } else {
            list.unshift({ id: `c-${Date.now()}`, author, isOwner: author === seed.site.author, date: nowStr, likes: 1, text, replies: [] });
          }
          persist();
          renderMainStage();
          showToast("批注已刊登，感谢共鸣！");
        };
      }
    }

    // Garden bindings
    if (state.view === "garden") {
      const canvas = document.getElementById("garden-graph-canvas");
      const filteredPosts = state.posts.filter((p) => state.gardenMaturity === "all" || p.maturity === state.gardenMaturity);
      window.BlogGraph.mountKnowledgeGraph(canvas, filteredPosts, { includeTags: state.gardenIncludeTags }, (postId) => {
        navigateTo("reader", postId);
      });
      const tagToggle = document.getElementById("toggle-graph-tags");
      if (tagToggle) {
        tagToggle.onchange = (e) => {
          state.gardenIncludeTags = e.target.checked;
          renderMainStage();
        };
      }
    }

    // Memos bindings
    const memoForm = document.getElementById("memo-publish-form");
    if (memoForm) {
      memoForm.onsubmit = (e) => {
        e.preventDefault();
        const text = document.getElementById("memo-input-text").value.trim();
        const mood = document.getElementById("memo-input-mood").value;
        const tagsRaw = document.getElementById("memo-input-tags").value;
        if (!text) return;
        const tags = tagsRaw.split(/[,，]/).map((t) => t.trim()).filter(Boolean);
        const nowStr = new Date().toISOString().slice(0, 16).replace("T", " ");
        state.memos.unshift({ id: `m-${Date.now()}`, date: nowStr, mood, tags, likes: 1, text });
        persist();
        renderHeaderNav();
        renderMainStage();
        showToast("已收入碎碎念卡片盒");
      };
    }

    // Guestbook & Friends bindings
    const gbForm = document.getElementById("guestbook-form");
    if (gbForm) {
      gbForm.onsubmit = (e) => {
        e.preventDefault();
        const author = document.getElementById("gb-author").value.trim();
        const stamp = (document.getElementById("gb-stamp").value.trim() || author.slice(0, 2));
        const message = document.getElementById("gb-message").value.trim();
        if (!author || !message) return;
        state.guestbook.unshift({
          id: `g-${Date.now()}`,
          author,
          stamp,
          date: new Date().toISOString().slice(0, 10),
          tone: "paper",
          message
        });
        persist();
        renderMainStage();
        showToast(`已盖上「${stamp}」朱砂印并张贴便签！`);
      };
    }

    const copyFriendSpec = document.getElementById("btn-copy-friend-spec");
    if (copyFriendSpec) {
      copyFriendSpec.onclick = () => {
        const spec = `名称：砚山手记\n作者：林砚山\n简介：手搓代码、慢阅读与常青数字花园`;
        if (navigator.clipboard) navigator.clipboard.writeText(spec);
        showToast("本站友链交换信息已复制");
      };
    }

    // Studio bindings
    if (state.view === "studio") {
      bindStudioEvents();
    }
  }

  function bindStudioEvents() {
    const titleEl = document.getElementById("studio-title");
    const subEl = document.getElementById("studio-subtitle");
    const catEl = document.getElementById("studio-category");
    const matEl = document.getElementById("studio-maturity");
    const covEl = document.getElementById("studio-cover");
    const tagsEl = document.getElementById("studio-tags");
    const areaEl = document.getElementById("studio-textarea");
    const previewEl = document.getElementById("studio-live-preview");
    const counterEl = document.getElementById("studio-word-counter");
    const loadSel = document.getElementById("studio-load-select");

    function syncDraft() {
      state.studioDraft = {
        title: titleEl.value,
        subtitle: subEl.value,
        category: catEl.value,
        series: state.studioDraft.series || "手搓万物指南",
        maturity: matEl.value,
        coverKey: covEl.value,
        tags: tagsEl.value,
        tldr: state.studioDraft.tldr || "",
        content: areaEl.value
      };
      persist();
      const parsed = MD.parseMarkdown(areaEl.value, { allPosts: state.posts });
      state.currentSnippets = parsed.codeSnippets;
      previewEl.innerHTML = parsed.html;
      const pTitle = document.getElementById("studio-preview-title");
      const pSub = document.getElementById("studio-preview-sub");
      if (pTitle) pTitle.textContent = titleEl.value.trim() || "（未命名手稿）";
      if (pSub) {
        pSub.textContent = subEl.value.trim();
        pSub.style.display = subEl.value.trim() ? "block" : "none";
      }
      counterEl.textContent = `${MD.countWords(areaEl.value)} 字 · 约 ${MD.estimateReadMinutes(areaEl.value)} min`;
    }

    [titleEl, subEl, catEl, matEl, covEl, tagsEl, areaEl].forEach((el) => {
      if (el) el.addEventListener("input", syncDraft);
    });

    if (loadSel) {
      loadSel.onchange = (e) => {
        const id = e.target.value;
        state.studioEditId = id;
        if (!id) {
          state.studioDraft = {
            title: "",
            subtitle: "",
            category: "技术手记",
            series: "手搓万物指南",
            maturity: "budding",
            coverKey: "craftDesk",
            tags: "手搓博客",
            tldr: "",
            content: "## 新篇章起点\n\n写下你的思考，并用 [[手搓一间数字书房]] 连接旧文章。"
          };
        } else {
          const existing = state.posts.find((p) => p.id === id);
          if (existing) {
            state.studioDraft = {
              title: existing.title,
              subtitle: existing.subtitle || "",
              category: existing.category,
              series: existing.series || "手搓万物指南",
              maturity: existing.maturity || "budding",
              coverKey: existing.coverKey || "craftDesk",
              tags: (existing.tags || []).join(", "),
              tldr: existing.tldr || "",
              content: existing.content
            };
          }
        }
        renderMainStage();
      };
    }

    document.querySelectorAll("[data-md-insert]").forEach((btn) => {
      btn.onclick = () => {
        const snippet = btn.getAttribute("data-md-insert").replace(/\\n/g, "\n");
        const start = areaEl.selectionStart;
        const end = areaEl.selectionEnd;
        areaEl.value = areaEl.value.slice(0, start) + snippet + areaEl.value.slice(end);
        areaEl.focus();
        syncDraft();
      };
    });

    const pubBtn = document.getElementById("btn-publish-studio");
    if (pubBtn) {
      pubBtn.onclick = () => {
        syncDraft();
        const d = state.studioDraft;
        if (!d.title.trim() || !d.content.trim()) {
          showToast("请先填写文章标题与正文");
          return;
        }
        const today = new Date().toISOString().slice(0, 10);
        const tagArr = d.tags.split(/[,，]/).map((t) => t.trim()).filter(Boolean);

        if (state.studioEditId) {
          const target = state.posts.find((p) => p.id === state.studioEditId);
          if (target) {
            target.title = d.title.trim();
            target.subtitle = d.subtitle.trim();
            target.category = d.category;
            target.maturity = d.maturity;
            target.coverKey = d.coverKey;
            target.tags = tagArr;
            target.content = d.content;
            target.updated = today;
          }
          persist();
          showToast("文章修订已保存更新！");
          navigateTo("reader", state.studioEditId);
        } else {
          const newId = `post-${Date.now()}`;
          state.posts.unshift({
            id: newId,
            title: d.title.trim(),
            subtitle: d.subtitle.trim(),
            date: today,
            updated: today,
            category: d.category,
            series: "手搓万物指南",
            maturity: d.maturity,
            pinned: false,
            featured: false,
            coverKey: d.coverKey,
            tags: tagArr.length ? tagArr : ["随笔"],
            views: 1,
            reactions: { fire: 1, bulb: 1, heart: 1, coffee: 0, mind: 0 },
            tldr: d.subtitle.trim(),
            content: d.content,
            sidenotes: {}
          });
          state.studioEditId = newId;
          persist();
          renderHeaderNav();
          showToast("新文章已刊发并接入知识花园图谱！");
          navigateTo("reader", newId);
        }
      };
    }

    const expMdBtn = document.getElementById("btn-export-md");
    if (expMdBtn) {
      expMdBtn.onclick = () => {
        const d = state.studioDraft;
        downloadTextFile(`${d.title || "draft"}.md`, `# ${d.title || "未命名"}\n\n${d.content}`, "text/markdown");
        showToast("已下载 Markdown 源文件");
      };
    }

    const expJsonBtn = document.getElementById("btn-export-json");
    if (expJsonBtn) {
      expJsonBtn.onclick = () => {
        const payload = JSON.stringify({ posts: state.posts, memos: state.memos, guestbook: state.guestbook, highlights: state.highlights }, null, 2);
        downloadTextFile(`yanshan-blog-backup-${new Date().toISOString().slice(0, 10)}.json`, payload, "application/json");
        showToast("已导出全站 JSON 数据备份");
      };
    }
  }

  function downloadTextFile(filename, content, mime) {
    const blob = new Blob([content], { type: `${mime};charset=utf-8` });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  /* ========================================================================
     TOC SCROLL-SPY, READING PROGRESS BAR & WEB SPEECH TTS
     ======================================================================== */
  function setupTocScrollSpy() {
    const headings = document.querySelectorAll("#reader-prose-body h2, #reader-prose-body h3");
    if (!headings.length || !("IntersectionObserver" in window)) return;
    tocObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.id;
            document.querySelectorAll(".toc-link").forEach((link) => {
              link.classList.toggle("is-active", link.getAttribute("data-toc-jump") === id);
            });
          }
        });
      },
      { rootMargin: "-15% 0px -72% 0px" }
    );
    headings.forEach((h) => tocObserver.observe(h));
  }

  function updateReadingProgress() {
    const bar = document.getElementById("reading-progress-bar");
    const pctBadge = document.getElementById("reader-pct-badge");
    const docEl = document.documentElement;
    const maxScroll = Math.max(1, docEl.scrollHeight - docEl.clientHeight);
    const pct = Math.min(100, Math.max(0, Math.round((window.scrollY / maxScroll) * 100)));
    if (bar) bar.style.width = state.view === "reader" ? `${pct}%` : "0%";
    if (pctBadge) pctBadge.textContent = `${pct}%`;
  }

  function toggleArticleTts() {
    if (!("speechSynthesis" in window)) {
      showToast("当前浏览器环境暂不支持 Web Speech 语音合成");
      return;
    }
    if (state.ttsSpeaking) {
      window.speechSynthesis.cancel();
      state.ttsSpeaking = false;
      renderMainStage();
      return;
    }
    const prose = document.getElementById("reader-prose-body");
    if (!prose) return;
    const utter = new SpeechSynthesisUtterance(prose.innerText.slice(0, 4500));
    utter.lang = "zh-CN";
    utter.rate = 1.05;
    utter.onend = () => {
      state.ttsSpeaking = false;
      if (state.view === "reader") renderMainStage();
    };
    utter.onerror = () => {
      state.ttsSpeaking = false;
    };
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utter);
    state.ttsSpeaking = true;
    renderMainStage();
    showToast("开始为您朗读正文...");
  }

  /* ========================================================================
     TEXT SELECTION POPOVER & CANVAS PNG QUOTE SHARE CARD GENERATOR
     ======================================================================== */
  function setupTextSelectionToolbar() {
    const pop = document.getElementById("selection-popover");
    if (!pop) return;

    document.addEventListener("mouseup", () => {
      setTimeout(() => {
        if (state.view !== "reader") {
          pop.classList.remove("is-open");
          return;
        }
        const sel = window.getSelection();
        const text = sel ? sel.toString().trim() : "";
        const prose = document.getElementById("reader-prose-body");
        if (!text || text.length < 4 || !prose || !sel.rangeCount || !prose.contains(sel.anchorNode)) {
          pop.classList.remove("is-open");
          return;
        }
        state.selectedText = text.slice(0, 220);
        const rect = sel.getRangeAt(0).getBoundingClientRect();
        pop.style.top = `${Math.max(12, rect.top - 44)}px`;
        pop.style.left = `${Math.min(window.innerWidth - 260, Math.max(12, rect.left + rect.width / 2 - 120))}px`;
        pop.classList.add("is-open");
      }, 15);
    });

    document.getElementById("sel-btn-highlight").onclick = () => {
      if (!state.selectedText) return;
      const note = window.prompt("为这段摘录添加一句私人批注（可直接留空保存荧光划线）：", "") || "";
      if (!state.highlights[state.activePostId]) state.highlights[state.activePostId] = [];
      state.highlights[state.activePostId].unshift({
        id: `hl-${Date.now()}`,
        quote: state.selectedText,
        note: note.trim(),
        date: new Date().toISOString().slice(0, 16).replace("T", " ")
      });
      persist();
      pop.classList.remove("is-open");
      window.getSelection().removeAllRanges();
      renderMainStage();
      showToast("已收入本文划线与私人批注");
    };

    document.getElementById("sel-btn-poster").onclick = () => {
      const post = state.posts.find((p) => p.id === state.activePostId);
      pop.classList.remove("is-open");
      openQuotePosterModal(state.selectedText, post ? post.title : seed.site.title);
    };

    document.getElementById("sel-btn-copy").onclick = () => {
      const post = state.posts.find((p) => p.id === state.activePostId);
      const cite = `> ${state.selectedText}\n> ——《${post ? post.title : "砚山手记"}》`;
      if (navigator.clipboard) navigator.clipboard.writeText(cite);
      pop.classList.remove("is-open");
      showToast("金句引用已复制");
    };
  }

  function openQuotePosterModal(quoteText, postTitle) {
    const modal = document.getElementById("generic-modal");
    const body = document.getElementById("generic-modal-body");
    if (!modal || !body) return;

    body.innerHTML = `
      <div style="padding:18px 20px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
          <strong style="font-family:var(--font-serif);font-size:16px;">金句书签海报生成</strong>
          <button type="button" class="btn" id="btn-close-generic-modal">关闭</button>
        </div>
        <div style="display:flex;justify-content:center;background:var(--bg-subtle);padding:12px;border-radius:8px;">
          <canvas id="quote-poster-canvas" width="560" height="360" style="max-width:100%;height:auto;border-radius:6px;box-shadow:var(--shadow-soft);"></canvas>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px;">
          <button type="button" class="btn btn-primary" id="btn-download-poster">下载 PNG 金句卡</button>
        </div>
      </div>
    `;
    modal.classList.add("is-open");

    const canvas = document.getElementById("quote-poster-canvas");
    const ctx = canvas.getContext("2d");
    // Warm handmade cotton paper card
    ctx.fillStyle = "#f7f2e7";
    ctx.fillRect(0, 0, 560, 360);
    ctx.strokeStyle = "#d8ccb8";
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 18, 524, 324);

    // Decorative quote mark
    ctx.fillStyle = "#c84b28";
    ctx.font = "bold 44px Georgia, serif";
    ctx.fillText("“", 42, 76);

    // Wrap CJK/Latin quote text cleanly
    ctx.fillStyle = "#241f1b";
    ctx.font = "19px 'Songti SC', Georgia, serif";
    const chars = Array.from(String(quoteText || "").slice(0, 130));
    let line = "";
    let y = 104;
    for (let i = 0; i < chars.length; i++) {
      const testLine = line + chars[i];
      if (ctx.measureText(testLine).width > 456 && line.length > 0) {
        ctx.fillText(line, 50, y);
        line = chars[i];
        y += 32;
      } else {
        line = testLine;
      }
    }
    if (line) ctx.fillText(line, 50, y);

    // Footer & Cinnabar stamp
    ctx.strokeStyle = "#dfd5c5";
    ctx.beginPath();
    ctx.moveTo(50, 282);
    ctx.lineTo(510, 282);
    ctx.stroke();

    ctx.fillStyle = "#6e6257";
    ctx.font = "13px sans-serif";
    ctx.fillText(`摘自《${String(postTitle).slice(0, 24)}》`, 50, 312);
    ctx.fillText("砚山手记 · 手搓独立数字书房", 50, 330);

    // Red carved seal stamp
    ctx.fillStyle = "#c84b28";
    ctx.fillRect(468, 294, 38, 38);
    ctx.fillStyle = "#f7f2e7";
    ctx.font = "bold 16px serif";
    ctx.fillText("砚山", 471, 319);

    document.getElementById("btn-close-generic-modal").onclick = () => modal.classList.remove("is-open");
    document.getElementById("btn-download-poster").onclick = () => {
      const a = document.createElement("a");
      a.download = "yanshan-quote-card.png";
      a.href = canvas.toDataURL("image/png");
      a.click();
      showToast("金句海报已保存为 PNG");
    };
  }

  function openTipJarModal() {
    const modal = document.getElementById("generic-modal");
    const body = document.getElementById("generic-modal-body");
    body.innerHTML = `
      <div style="padding:22px;text-align:center;">
        <div style="font-size:38px;margin-bottom:8px;">🍵</div>
        <h3 style="font-family:var(--font-serif);margin:0 0 8px;">请博主隔空煮一壶冬夜老白茶</h3>
        <p style="font-size:13.5px;color:var(--ink-secondary);margin:0 0 18px;">无需真金白银，点击下方投喂一颗精神茶叶蛋，茶壶就会为你沸腾一次。</p>
        <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;">
          <button type="button" class="btn btn-primary" data-brew-tea="陈年寿眉">🍃 投喂一片寿眉</button>
          <button type="button" class="btn btn-primary" data-brew-tea="手冲埃塞俄比亚">☕ 投喂一杯手冲</button>
          <button type="button" class="btn" id="btn-close-tip">下次一定</button>
        </div>
      </div>
    `;
    modal.classList.add("is-open");
    document.getElementById("btn-close-tip").onclick = () => modal.classList.remove("is-open");
    body.querySelectorAll("[data-brew-tea]").forEach((btn) => {
      btn.onclick = () => {
        const drink = btn.getAttribute("data-brew-tea");
        window.BlogAudio.playSingingBowlChime();
        modal.classList.remove("is-open");
        showToast(`感谢投喂「${drink}」！炉火正旺，继续手搓好文 🍵`);
      };
    });
  }

  function openLightboxModal(innerMediaHtml) {
    const modal = document.getElementById("generic-modal");
    const body = document.getElementById("generic-modal-body");
    body.innerHTML = `
      <div style="padding:14px;">
        <div style="border-radius:8px;overflow:hidden;">${innerMediaHtml}</div>
        <div style="text-align:right;margin-top:10px;">
          <button type="button" class="btn" id="btn-close-lightbox">关闭灯箱</button>
        </div>
      </div>
    `;
    modal.classList.add("is-open");
    document.getElementById("btn-close-lightbox").onclick = () => modal.classList.remove("is-open");
  }

  /* ========================================================================
     SITE ANALYTICS + REAL RSS 2.0 XML & JSON FEED GENERATOR MODAL
     ======================================================================== */
  function openStatsAndRssModal() {
    const modal = document.getElementById("generic-modal");
    const body = document.getElementById("generic-modal-body");

    const catCounts = {};
    state.posts.forEach((p) => { catCounts[p.category] = (catCounts[p.category] || 0) + 1; });
    const totalViews = state.posts.reduce((s, p) => s + (p.views || 0), 0);

    const rssXml = `<?xml version="1.0" encoding="UTF-8" ?>
<rss version="2.0">
  <channel>
    <title>${esc(seed.site.title)}</title>
    <description>${esc(seed.site.subtitle)}</description>
    <language>zh-cn</language>
${state.posts.slice(0, 8).map((p) => `    <item>
      <title>${esc(p.title)}</title>
      <pubDate>${esc(p.date)}</pubDate>
      <category>${esc(p.category)}</category>
      <description>${esc(p.tldr || p.subtitle || "")}</description>
    </item>`).join("\n")}
  </channel>
</rss>`;

    body.innerHTML = `
      <div style="padding:20px 22px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
          <strong style="font-family:var(--font-serif);font-size:17px;">书房馆藏统计与 RSS 订阅源</strong>
          <button type="button" class="btn" id="btn-close-stats">关闭</button>
        </div>

        <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;text-align:center;margin-bottom:18px;">
          <div class="sidebar-module" style="padding:10px;"><span class="stat-num">${state.posts.length}</span><span class="stat-lbl">原创长文</span></div>
          <div class="sidebar-module" style="padding:10px;"><span class="stat-num">${totalWordCount().toLocaleString()}</span><span class="stat-lbl">总计字数</span></div>
          <div class="sidebar-module" style="padding:10px;"><span class="stat-num">${totalViews.toLocaleString()}</span><span class="stat-lbl">累计展卷</span></div>
          <div class="sidebar-module" style="padding:10px;"><span class="stat-num">${state.guestbook.length}</span><span class="stat-lbl">茶寮留笺</span></div>
        </div>

        <div style="margin-bottom:16px;">
          <div style="font-size:12.5px;font-weight:600;margin-bottom:8px;">馆藏分类占比</div>
          ${Object.entries(catCounts).map(([cat, count]) => {
            const pct = Math.round((count / state.posts.length) * 100);
            return `
              <div style="margin-bottom:7px;font-size:12px;">
                <div style="display:flex;justify-content:space-between;margin-bottom:2px;"><span>${esc(cat)}</span><span>${count} 篇 (${pct}%)</span></div>
                <div style="height:6px;background:var(--bg-subtle);border-radius:99px;"><div style="height:100%;width:${pct}%;background:var(--accent);border-radius:99px;"></div></div>
              </div>
            `;
          }).join("")}
        </div>

        <div style="font-size:12.5px;font-weight:600;margin-bottom:6px;">动态生成的标准 RSS 2.0 XML 订阅流</div>
        <pre class="code-pre" style="background:var(--bg-code);border:1px solid var(--line-hairline);border-radius:6px;max-height:130px;font-size:11.5px;">${esc(rssXml)}</pre>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px;">
          <button type="button" class="btn" id="btn-download-jsonfeed">下载 JSON Feed</button>
          <button type="button" class="btn btn-primary" id="btn-download-rss">下载 feed.xml</button>
        </div>
      </div>
    `;
    modal.classList.add("is-open");
    document.getElementById("btn-close-stats").onclick = () => modal.classList.remove("is-open");
    document.getElementById("btn-download-rss").onclick = () => {
      downloadTextFile("feed.xml", rssXml, "application/rss+xml");
      showToast("已生成并下载 RSS 2.0 feed.xml");
    };
    document.getElementById("btn-download-jsonfeed").onclick = () => {
      const jf = JSON.stringify({ version: "https://jsonfeed.org/version/1.1", title: seed.site.title, items: state.posts }, null, 2);
      downloadTextFile("feed.json", jf, "application/json");
      showToast("已生成并下载 JSON Feed");
    };
  }

  function openShortcutsModal() {
    const modal = document.getElementById("generic-modal");
    const body = document.getElementById("generic-modal-body");
    const shortcuts = [
      ["⌘K / Ctrl+K", "呼出全局命令与全文搜索面板"],
      ["/", "聚焦首页搜索框"],
      ["R", "随机漫游抽选一篇文章深读"],
      ["N", "进入 Markdown 创作工作台"],
      ["G", "打开数字花园双向链接知识图谱"],
      ["M", "切换至下一款阅读纸张主题"],
      ["Esc", "关闭弹窗或退出沉浸禅模式"],
      ["三击左上角朱砂印", "触发隐藏的墨梅落英彩蛋"]
    ];
    body.innerHTML = `
      <div style="padding:20px 22px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
          <strong style="font-family:var(--font-serif);font-size:17px;">键盘快捷键指南</strong>
          <button type="button" class="btn" id="btn-close-shortcuts">关闭</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:8px;">
          ${shortcuts.map(([k, desc]) => `
            <div style="display:flex;justify-content:space-between;align-items:center;padding:7px 0;border-bottom:1px dashed var(--line-hairline);font-size:13px;">
              <span>${esc(desc)}</span>
              <span class="kbd-hint">${esc(k)}</span>
            </div>
          `).join("")}
        </div>
      </div>
    `;
    modal.classList.add("is-open");
    document.getElementById("btn-close-shortcuts").onclick = () => modal.classList.remove("is-open");
  }

  /* ========================================================================
     GLOBAL COMMAND PALETTE (⌘K / Ctrl+K)
     ======================================================================== */
  function getCommandItems(query) {
    const q = String(query || "").trim().toLowerCase();
    const actions = [
      { label: "✍ 写新文章 · 打开实时 Markdown 工作台", meta: "动作", run: () => navigateTo("studio") },
      { label: "🎲 随机漫游 · 抽选一篇文章展卷", meta: "动作", run: openRandomPost },
      { label: "🕸 打开数字花园双向链接知识图谱", meta: "导航", run: () => navigateTo("garden") },
      { label: "🌧 一键开启冬夜窗台雨声 + 篝火伴读音景", meta: "白噪音", run: applyCozySoundPreset },
      { label: "🌓 切换至曜石暗夜 / 晨曦纸本主题", meta: "外观", run: cycleTheme },
      { label: "📡 查看馆藏字数统计与导出 RSS XML", meta: "数据", run: openStatsAndRssModal }
    ];
    const postItems = state.posts.map((p) => ({
      label: `📄 《${p.title}》`,
      meta: `${p.category} · ${p.date}`,
      run: () => navigateTo("reader", p.id)
    }));
    const memoItems = state.memos.map((m) => ({
      label: `💬 闪念：${m.text.slice(0, 36)}…`,
      meta: m.date.slice(0, 10),
      run: () => navigateTo("memos")
    }));

    const all = [...actions, ...postItems, ...memoItems];
    if (!q) return all.slice(0, 12);
    return all.filter((item) => `${item.label} ${item.meta}`.toLowerCase().includes(q)).slice(0, 14);
  }

  function openCommandPalette() {
    const modal = document.getElementById("cmd-modal");
    const input = document.getElementById("cmd-search-input");
    if (!modal || !input) return;
    state.cmdQuery = "";
    state.cmdIndex = 0;
    modal.classList.add("is-open");
    input.value = "";
    renderCommandResults();
    setTimeout(() => input.focus(), 20);
  }

  function renderCommandResults() {
    const box = document.getElementById("cmd-results-list");
    if (!box) return;
    const items = getCommandItems(state.cmdQuery);
    state.cmdIndex = Math.min(state.cmdIndex, Math.max(0, items.length - 1));
    box.innerHTML = items.length
      ? items.map((it, idx) => `
          <div class="cmd-item ${idx === state.cmdIndex ? "is-selected" : ""}" data-cmd-idx="${idx}">
            <span>${esc(it.label)}</span>
            <span style="font-size:11.5px;color:var(--ink-muted);font-family:var(--font-mono);">${esc(it.meta)}</span>
          </div>
        `).join("")
      : `<div style="padding:18px;text-align:center;color:var(--ink-muted);font-size:13px;">没有匹配的命令或文章</div>`;

    box.querySelectorAll("[data-cmd-idx]").forEach((el) => {
      el.onclick = () => {
        const idx = Number(el.getAttribute("data-cmd-idx"));
        document.getElementById("cmd-modal").classList.remove("is-open");
        if (items[idx]) items[idx].run();
      };
    });
  }

  function openRandomPost() {
    const pool = state.posts.filter((p) => p.id !== state.activePostId);
    const pick = (pool.length ? pool : state.posts)[Math.floor(Math.random() * (pool.length || state.posts.length))];
    if (pick) {
      navigateTo("reader", pick.id);
      showToast(`🎲 随机漫游至：《${pick.title.split("：")[0]}》`);
    }
  }

  function cycleTheme() {
    const order = ["paper", "sepia", "sage", "night"];
    const next = order[(order.indexOf(state.theme) + 1) % order.length];
    state.theme = next;
    state.userPickedTheme = true;
    persist();
    applyShellAttributes();
    const names = { paper: "晨曦纸本", sepia: "羊皮古卷", sage: "墨韵护眼", night: "曜石暗夜" };
    showToast(`已切换至「${names[next]}」主题`);
  }

  /* ========================================================================
     AMBIENT SOUNDSCAPE DOCK & POMODORO TIMER + SEAL EASTER EGG
     ======================================================================== */
  function applyCozySoundPreset() {
    const r = document.getElementById("slider-rain");
    const f = document.getElementById("slider-fire");
    const w = document.getElementById("slider-wind");
    if (r) r.value = 48;
    if (f) f.value = 30;
    if (w) w.value = 18;
    window.BlogAudio.setTrackVolume("rain", 48);
    window.BlogAudio.setTrackVolume("fire", 30);
    window.BlogAudio.setTrackVolume("wind", 18);
    updateAmbientTriggerBadge();
    showToast("🌧 冬夜书房音景已点亮：隔窗微雨 + 壁炉柴火");
  }

  function updateAmbientTriggerBadge() {
    const btn = document.getElementById("btn-toggle-ambient");
    const mm = String(Math.floor(state.pomodoroSeconds / 60)).padStart(2, "0");
    const ss = String(state.pomodoroSeconds % 60).padStart(2, "0");
    const playing = window.BlogAudio.isAnyPlaying();
    if (btn) {
      btn.classList.toggle("is-playing", playing || state.pomodoroRunning);
      btn.innerHTML = `<span>${playing ? "🌧 音景播放中" : "🎧 伴读音景"}</span><span style="font-family:var(--font-mono);opacity:0.8;">${mm}:${ss}</span>`;
    }
    const pomoReadout = document.getElementById("pomo-readout");
    if (pomoReadout) pomoReadout.textContent = `${mm}:${ss}`;
  }

  function launchInkBlossomEasterEgg() {
    window.BlogAudio.playSingingBowlChime();
    showToast("🌸 彩蛋解锁：山中无历日，手搓有乾坤！愿你常保好奇与热爱。");
    const c = document.createElement("canvas");
    c.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:220;";
    c.width = window.innerWidth;
    c.height = window.innerHeight;
    document.body.appendChild(c);
    const ctx = c.getContext("2d");
    const petals = Array.from({ length: 42 }, () => ({
      x: Math.random() * c.width,
      y: -20 - Math.random() * 140,
      vx: (Math.random() - 0.5) * 2.4,
      vy: 1.8 + Math.random() * 2.8,
      r: 4 + Math.random() * 5,
      rot: Math.random() * Math.PI,
      color: Math.random() > 0.35 ? "#c84b28" : "#2f6253"
    }));
    let frame = 0;
    function anim() {
      ctx.clearRect(0, 0, c.width, c.height);
      petals.forEach((p) => {
        p.x += p.vx + Math.sin(frame * 0.04 + p.rot) * 0.7;
        p.y += p.vy;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot + frame * 0.03);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.max(0, 1 - frame / 170);
        ctx.beginPath();
        ctx.ellipse(0, 0, p.r, p.r * 0.58, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
      frame++;
      if (frame < 170) requestAnimationFrame(anim);
      else c.remove();
    }
    anim();
  }

  /* ========================================================================
     GLOBAL EVENT DELEGATION & INITIALIZATION
     ======================================================================== */
  function initGlobalEvents() {
    // Sync with host theme switch if user hasn't explicitly chosen a theme
    window.addEventListener("themechange", () => {
      if (!state.userPickedTheme) {
        state.theme = document.documentElement.classList.contains("dark") ? "night" : "paper";
        applyShellAttributes();
      }
    });

    window.addEventListener("scroll", updateReadingProgress, { passive: true });

    // Brand seal click / triple-click Easter egg
    let sealClicks = 0;
    let sealTimer = null;
    const brandBtn = document.getElementById("brand-home-btn");
    if (brandBtn) {
      brandBtn.onclick = () => {
        sealClicks++;
        clearTimeout(sealTimer);
        sealTimer = setTimeout(() => { sealClicks = 0; }, 550);
        if (sealClicks >= 3) {
          sealClicks = 0;
          launchInkBlossomEasterEgg();
        } else if (state.view !== "home") {
          navigateTo("home");
        }
      };
    }

    // Delegated clicks across the entire app
    document.addEventListener("click", (e) => {
      const navBtn = e.target.closest("[data-nav]");
      if (navBtn) {
        navigateTo(navBtn.getAttribute("data-nav"));
        return;
      }

      const gotoBtn = e.target.closest("[data-goto-view]");
      if (gotoBtn) {
        navigateTo(gotoBtn.getAttribute("data-goto-view"));
        return;
      }

      const openPostEl = e.target.closest("[data-open-post]");
      if (openPostEl) {
        navigateTo("reader", openPostEl.getAttribute("data-open-post"));
        return;
      }

      const editPostBtn = e.target.closest("[data-edit-post]");
      if (editPostBtn) {
        const id = editPostBtn.getAttribute("data-edit-post");
        const existing = state.posts.find((p) => p.id === id);
        if (existing) {
          state.studioEditId = id;
          state.studioDraft = {
            title: existing.title,
            subtitle: existing.subtitle || "",
            category: existing.category,
            series: existing.series || "手搓万物指南",
            maturity: existing.maturity || "budding",
            coverKey: existing.coverKey || "craftDesk",
            tags: (existing.tags || []).join(", "),
            tldr: existing.tldr || "",
            content: existing.content
          };
          navigateTo("studio");
        }
        return;
      }

      const themeBtn = e.target.closest("[data-set-theme]");
      if (themeBtn) {
        state.theme = themeBtn.getAttribute("data-set-theme");
        state.userPickedTheme = true;
        persist();
        applyShellAttributes();
        return;
      }

      const fontBtn = e.target.closest("[data-set-font]");
      if (fontBtn) {
        state.readerFont = fontBtn.getAttribute("data-set-font");
        persist();
        applyShellAttributes();
        renderMainStage();
        return;
      }

      const catBtn = e.target.closest("[data-filter-cat]");
      if (catBtn) {
        state.onlyBookmarks = false;
        state.categoryFilter = catBtn.getAttribute("data-filter-cat");
        renderMainStage();
        return;
      }

      const tagBtn = e.target.closest("[data-filter-tag]");
      if (tagBtn) {
        const t = tagBtn.getAttribute("data-filter-tag");
        state.tagFilter = state.tagFilter === t ? "" : t;
        renderMainStage();
        return;
      }

      const readerTagBtn = e.target.closest("[data-reader-tag]");
      if (readerTagBtn) {
        state.tagFilter = readerTagBtn.getAttribute("data-reader-tag");
        navigateTo("home");
        return;
      }

      const seriesBtn = e.target.closest("[data-filter-series]");
      if (seriesBtn) {
        const s = seriesBtn.getAttribute("data-filter-series");
        state.seriesFilter = state.seriesFilter === s ? "" : s;
        renderMainStage();
        return;
      }

      const layoutBtn = e.target.closest("[data-set-layout]");
      if (layoutBtn) {
        state.listLayout = layoutBtn.getAttribute("data-set-layout");
        persist();
        renderMainStage();
        return;
      }

      const bmBtn = e.target.closest("[data-toggle-bookmark]");
      if (bmBtn) {
        const id = bmBtn.getAttribute("data-toggle-bookmark");
        const idx = state.bookmarks.indexOf(id);
        if (idx >= 0) {
          state.bookmarks.splice(idx, 1);
          showToast("已从收藏夹移除");
        } else {
          state.bookmarks.push(id);
          showToast("★ 已加入稍后阅读收藏夹");
        }
        persist();
        renderMainStage();
        return;
      }

      // Live Run Code Block inside Essays or Studio Preview!
      const runCodeBtn = e.target.closest("[data-run-code]");
      if (runCodeBtn) {
        const idx = Number(runCodeBtn.getAttribute("data-run-code"));
        const code = state.currentSnippets[idx];
        const outEl = document.getElementById(`code-out-${idx}`);
        if (outEl && typeof code === "string") {
          const logs = [];
          const mockConsole = {
            log: (...args) => logs.push(args.map((a) => (typeof a === "object" ? JSON.stringify(a) : String(a))).join(" "))
          };
          try {
            const fn = new Function("console", code);
            const ret = fn(mockConsole);
            if (ret !== undefined) logs.push(`↳ 返回值: ${String(ret)}`);
            outEl.textContent = logs.length ? logs.join("\n") : "✓ 执行完毕（无控制台输出）";
            outEl.style.color = "var(--pine)";
          } catch (err) {
            outEl.textContent = `⚠ 运行异常: ${err.message}`;
            outEl.style.color = "var(--accent)";
          }
          outEl.style.display = "block";
        }
        return;
      }

      const copyCodeBtn = e.target.closest("[data-copy-code]");
      if (copyCodeBtn) {
        const idx = Number(copyCodeBtn.getAttribute("data-copy-code"));
        const code = state.currentSnippets[idx];
        if (typeof code === "string" && navigator.clipboard) {
          navigator.clipboard.writeText(code);
          showToast("代码片段已复制");
        }
        return;
      }

      const tocJump = e.target.closest("[data-toc-jump]");
      if (tocJump) {
        e.preventDefault();
        const sec = document.getElementById(tocJump.getAttribute("data-toc-jump"));
        if (sec) sec.scrollIntoView({ behavior: "smooth" });
        return;
      }

      const reactBtn = e.target.closest("[data-react-key]");
      if (reactBtn) {
        const key = reactBtn.getAttribute("data-react-key");
        const post = state.posts.find((p) => p.id === state.activePostId);
        if (post) {
          post.reactions = post.reactions || {};
          const mapKey = `${post.id}:${key}`;
          if (state.reactedMap[mapKey]) {
            delete state.reactedMap[mapKey];
            post.reactions[key] = Math.max(0, (post.reactions[key] || 1) - 1);
          } else {
            state.reactedMap[mapKey] = true;
            post.reactions[key] = (post.reactions[key] || 0) + 1;
          }
          persist();
          renderMainStage();
        }
        return;
      }

      const delHlBtn = e.target.closest("[data-del-highlight]");
      if (delHlBtn) {
        const hlId = delHlBtn.getAttribute("data-del-highlight");
        state.highlights[state.activePostId] = (state.highlights[state.activePostId] || []).filter((h) => h.id !== hlId);
        persist();
        renderMainStage();
        return;
      }

      const likeCommentBtn = e.target.closest("[data-like-comment]");
      if (likeCommentBtn) {
        const cid = likeCommentBtn.getAttribute("data-like-comment");
        const list = state.comments[state.activePostId] || [];
        const c = list.find((x) => x.id === cid);
        if (c) {
          c.likes = (c.likes || 0) + 1;
          persist();
          renderMainStage();
        }
        return;
      }

      const replyBtn = e.target.closest("[data-reply-comment]");
      if (replyBtn) {
        const cid = replyBtn.getAttribute("data-reply-comment");
        const rAuthor = replyBtn.getAttribute("data-reply-author");
        const hidden = document.getElementById("comment-reply-to");
        const banner = document.getElementById("reply-banner");
        const textarea = document.getElementById("comment-body-input");
        if (hidden && banner && textarea) {
          hidden.value = cid;
          banner.style.display = "block";
          banner.innerHTML = `正在回复 <strong>@${esc(rAuthor)}</strong> <button type="button" id="cancel-reply-btn" style="border:none;background:none;color:var(--ink-muted);cursor:pointer;">[取消]</button>`;
          document.getElementById("cancel-reply-btn").onclick = () => {
            hidden.value = "";
            banner.style.display = "none";
          };
          textarea.focus();
        }
        return;
      }

      const gardenMatBtn = e.target.closest("[data-garden-mat]");
      if (gardenMatBtn) {
        state.gardenMaturity = gardenMatBtn.getAttribute("data-garden-mat");
        renderMainStage();
        return;
      }

      const likeMemoBtn = e.target.closest("[data-like-memo]");
      if (likeMemoBtn) {
        const mid = likeMemoBtn.getAttribute("data-like-memo");
        const memo = state.memos.find((m) => m.id === mid);
        if (memo) {
          memo.likes = (memo.likes || 0) + 1;
          persist();
          renderMainStage();
        }
        return;
      }

      const friendCard = e.target.closest("[data-visit-friend]");
      if (friendCard) {
        showToast(`正在向友邻「${friendCard.getAttribute("data-visit-friend")}」招手致意 👋`);
      }
    });

    // Top bar utility triggers
    document.getElementById("btn-random-post").onclick = openRandomPost;
    document.getElementById("btn-open-cmd").onclick = openCommandPalette;
    document.getElementById("btn-open-stats").onclick = openStatsAndRssModal;
    document.getElementById("btn-open-shortcuts").onclick = openShortcutsModal;
    document.getElementById("btn-exit-zen").onclick = () => {
      state.zenMode = false;
      applyShellAttributes();
    };

    // Modal backdrop close on click outside
    ["cmd-modal", "generic-modal"].forEach((id) => {
      const m = document.getElementById(id);
      if (m) {
        m.addEventListener("click", (e) => {
          if (e.target === m) m.classList.remove("is-open");
        });
      }
    });

    // Command palette input & arrow keys
    const cmdInput = document.getElementById("cmd-search-input");
    if (cmdInput) {
      cmdInput.oninput = (e) => {
        state.cmdQuery = e.target.value;
        state.cmdIndex = 0;
        renderCommandResults();
      };
      cmdInput.onkeydown = (e) => {
        const items = getCommandItems(state.cmdQuery);
        if (e.key === "ArrowDown") {
          e.preventDefault();
          state.cmdIndex = (state.cmdIndex + 1) % Math.max(1, items.length);
          renderCommandResults();
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          state.cmdIndex = (state.cmdIndex - 1 + Math.max(1, items.length)) % Math.max(1, items.length);
          renderCommandResults();
        } else if (e.key === "Enter" && items[state.cmdIndex]) {
          e.preventDefault();
          document.getElementById("cmd-modal").classList.remove("is-open");
          items[state.cmdIndex].run();
        }
      };
    }

    // Global Keyboard Shortcuts
    document.addEventListener("keydown", (e) => {
      const tag = (e.target && e.target.tagName) || "";
      const typing = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        openCommandPalette();
        return;
      }
      if (e.key === "Escape") {
        document.getElementById("cmd-modal").classList.remove("is-open");
        document.getElementById("generic-modal").classList.remove("is-open");
        document.getElementById("ambient-panel").classList.remove("is-open");
        if (state.zenMode) {
          state.zenMode = false;
          applyShellAttributes();
        }
        return;
      }
      if (typing) return;

      if (e.key === "/") {
        e.preventDefault();
        if (state.view !== "home") navigateTo("home");
        const s = document.getElementById("home-search-input");
        if (s) s.focus();
      } else if (e.key === "?") {
        openShortcutsModal();
      } else if (e.key.toLowerCase() === "r") {
        openRandomPost();
      } else if (e.key.toLowerCase() === "n") {
        navigateTo("studio");
      } else if (e.key.toLowerCase() === "g") {
        navigateTo("garden");
      } else if (e.key.toLowerCase() === "m") {
        cycleTheme();
      }
    });

    // Ambient Soundscape Dock & Pomodoro Timer
    const ambToggle = document.getElementById("btn-toggle-ambient");
    const ambPanel = document.getElementById("ambient-panel");
    ambToggle.onclick = () => ambPanel.classList.toggle("is-open");

    ["rain", "fire", "wind"].forEach((track) => {
      const slider = document.getElementById(`slider-${track}`);
      if (slider) {
        slider.oninput = (e) => {
          window.BlogAudio.setTrackVolume(track, e.target.value);
          updateAmbientTriggerBadge();
        };
      }
    });

    document.getElementById("btn-sound-preset").onclick = applyCozySoundPreset;
    document.getElementById("btn-sound-mute").onclick = () => {
      ["rain", "fire", "wind"].forEach((t) => {
        const s = document.getElementById(`slider-${t}`);
        if (s) s.value = 0;
      });
      window.BlogAudio.stopAll();
      updateAmbientTriggerBadge();
    };

    document.getElementById("btn-pomo-toggle").onclick = () => {
      state.pomodoroRunning = !state.pomodoroRunning;
      if (state.pomodoroRunning) window.BlogAudio.playSingingBowlChime();
      document.getElementById("btn-pomo-toggle").textContent = state.pomodoroRunning ? "暂停计时" : "开始专注";
      updateAmbientTriggerBadge();
    };

    document.getElementById("btn-pomo-reset").onclick = () => {
      state.pomodoroRunning = false;
      state.pomodoroSeconds = 25 * 60;
      document.getElementById("btn-pomo-toggle").textContent = "开始专注";
      updateAmbientTriggerBadge();
    };

    setInterval(() => {
      if (!state.pomodoroRunning) return;
      if (state.pomodoroSeconds > 0) {
        state.pomodoroSeconds--;
        updateAmbientTriggerBadge();
      } else {
        state.pomodoroRunning = false;
        state.pomodoroSeconds = 25 * 60;
        window.BlogAudio.playSingingBowlChime();
        showToast("🔔 25 分钟伴读番茄钟圆满完成！起身喝口热茶吧。");
        updateAmbientTriggerBadge();
      }
    }, 1000);
  }

  // Boot!
  document.addEventListener("DOMContentLoaded", () => {
    applyShellAttributes();
    renderHeaderNav();
    renderMainStage();
    setupTextSelectionToolbar();
    initGlobalEvents();
    updateAmbientTriggerBadge();
  });
})();
