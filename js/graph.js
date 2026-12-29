/* ==========================================================================
   砚山手记 — Force-Directed Knowledge Graph, Spring Sandbox & SVG Heatmap
   ========================================================================== */

(function () {
  let graphAnimId = null;
  let springAnimId = null;

  function getShellToken(name, fallback) {
    const shell = document.getElementById("blog-app");
    if (!shell) return fallback;
    const val = getComputedStyle(shell).getPropertyValue(name).trim();
    return val || fallback;
  }

  /* 1. Interactive Force-Directed Digital Garden Knowledge Graph */
  function mountKnowledgeGraph(canvas, posts, options, onSelectPost) {
    if (graphAnimId) cancelAnimationFrame(graphAnimId);
    if (!canvas) return;

    const includeTags = options && options.includeTags !== false;
    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const W = Math.max(300, rect.width);
    const H = Math.max(340, rect.height || 440);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const nodes = [];
    const edges = [];
    const postNodeMap = new Map();
    const tagNodeMap = new Map();

    posts.forEach((p, idx) => {
      const angle = (idx / Math.max(1, posts.length)) * Math.PI * 2;
      const node = {
        id: p.id,
        label: p.title.split("：")[0],
        fullTitle: p.title,
        kind: "post",
        maturity: p.maturity || "budding",
        x: W / 2 + Math.cos(angle) * 115,
        y: H / 2 + Math.sin(angle) * 95,
        vx: 0,
        vy: 0,
        r: p.pinned ? 12 : 9.5
      };
      nodes.push(node);
      postNodeMap.set(p.id, node);
    });

    // Bi-directional WikiLink edges
    posts.forEach((p) => {
      const out = window.BlogMarkdown.extractOutboundLinks(p, posts);
      out.forEach((target) => {
        const exists = edges.some(
          (e) => (e.source.id === p.id && e.target.id === target.id) || (e.source.id === target.id && e.target.id === p.id)
        );
        if (!exists && postNodeMap.has(p.id) && postNodeMap.has(target.id)) {
          edges.push({ source: postNodeMap.get(p.id), target: postNodeMap.get(target.id), kind: "wikilink" });
        }
      });

      if (includeTags) {
        (p.tags || []).slice(0, 3).forEach((tag) => {
          let tNode = tagNodeMap.get(tag);
          if (!tNode) {
            tNode = {
              id: `tag:${tag}`,
              label: `#${tag}`,
              kind: "tag",
              x: W / 2 + (Math.random() - 0.5) * 240,
              y: H / 2 + (Math.random() - 0.5) * 190,
              vx: 0,
              vy: 0,
              r: 5.5
            };
            tagNodeMap.set(tag, tNode);
            nodes.push(tNode);
          }
          edges.push({ source: postNodeMap.get(p.id), target: tNode, kind: "tag" });
        });
      }
    });

    let hovered = null;
    let dragged = null;
    let pointerDownPos = null;

    function getPointer(e) {
      const r = canvas.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      return { x: clientX - r.left, y: clientY - r.top };
    }

    function findNodeAt(x, y) {
      for (let i = nodes.length - 1; i >= 0; i--) {
        const n = nodes[i];
        const dx = n.x - x, dy = n.y - y;
        if (dx * dx + dy * dy <= (n.r + 7) * (n.r + 7)) return n;
      }
      return null;
    }

    canvas.onmousemove = (e) => {
      const pt = getPointer(e);
      if (dragged) {
        dragged.x = Math.max(24, Math.min(W - 24, pt.x));
        dragged.y = Math.max(24, Math.min(H - 24, pt.y));
        dragged.vx = 0;
        dragged.vy = 0;
        return;
      }
      hovered = findNodeAt(pt.x, pt.y);
      canvas.style.cursor = hovered ? "pointer" : "grab";
    };

    canvas.onmousedown = (e) => {
      const pt = getPointer(e);
      pointerDownPos = pt;
      const hit = findNodeAt(pt.x, pt.y);
      if (hit) dragged = hit;
    };

    window.addEventListener("mouseup", (e) => {
      if (dragged && pointerDownPos) {
        const r = canvas.getBoundingClientRect();
        const moved = Math.hypot(e.clientX - r.left - pointerDownPos.x, e.clientY - r.top - pointerDownPos.y);
        if (moved < 6 && dragged.kind === "post" && typeof onSelectPost === "function") {
          onSelectPost(dragged.id);
        }
      }
      dragged = null;
      pointerDownPos = null;
    });

    function step() {
      const ink = getShellToken("--ink-primary", "#26211d");
      const muted = getShellToken("--ink-muted", "#84796e");
      const line = getShellToken("--line-strong", "#bfb3a3");
      const accent = getShellToken("--accent", "#c84b28");
      const pine = getShellToken("--pine", "#2e6254");
      const amber = getShellToken("--amber", "#b87a19");

      // Physics forces
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          let dx = b.x - a.x;
          let dy = b.y - a.y;
          let distSq = dx * dx + dy * dy + 1;
          let dist = Math.sqrt(distSq);
          const repulse = 3100 / distSq;
          const fx = (dx / dist) * repulse;
          const fy = (dy / dist) * repulse;
          a.vx -= fx;
          a.vy -= fy;
          b.vx += fx;
          b.vy += fy;
        }
      }

      edges.forEach((e) => {
        const dx = e.target.x - e.source.x;
        const dy = e.target.y - e.source.y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        const rest = e.kind === "wikilink" ? 138 : 96;
        const k = e.kind === "wikilink" ? 0.017 : 0.011;
        const f = (dist - rest) * k;
        const fx = (dx / dist) * f;
        const fy = (dy / dist) * f;
        e.source.vx += fx;
        e.source.vy += fy;
        e.target.vx -= fx;
        e.target.vy -= fy;
      });

      nodes.forEach((n) => {
        if (n === dragged) return;
        n.vx += (W / 2 - n.x) * 0.0022;
        n.vy += (H / 2 - n.y) * 0.0026;
        n.vx *= 0.84;
        n.vy *= 0.84;
        n.x = Math.max(36, Math.min(W - 36, n.x + n.vx));
        n.y = Math.max(28, Math.min(H - 28, n.y + n.vy));
      });

      ctx.clearRect(0, 0, W, H);

      // Draw edges
      edges.forEach((e) => {
        const isConnected = hovered && (e.source === hovered || e.target === hovered);
        ctx.beginPath();
        ctx.moveTo(e.source.x, e.source.y);
        ctx.lineTo(e.target.x, e.target.y);
        ctx.strokeStyle = isConnected ? accent : e.kind === "wikilink" ? pine : line;
        ctx.globalAlpha = isConnected ? 0.92 : e.kind === "wikilink" ? 0.55 : 0.32;
        ctx.lineWidth = isConnected ? 2.1 : e.kind === "wikilink" ? 1.5 : 1;
        ctx.stroke();
      });
      ctx.globalAlpha = 1;

      // Draw nodes
      nodes.forEach((n) => {
        const isHover = hovered === n;
        ctx.beginPath();
        ctx.arc(n.x, n.y, isHover ? n.r + 2.5 : n.r, 0, Math.PI * 2);
        if (n.kind === "tag") {
          ctx.fillStyle = muted;
          ctx.globalAlpha = 0.65;
        } else {
          ctx.globalAlpha = 1;
          ctx.fillStyle = n.maturity === "evergreen" ? pine : n.maturity === "seedling" ? amber : accent;
        }
        ctx.fill();
        ctx.globalAlpha = 1;

        if (n.kind === "post" || isHover) {
          ctx.font = n.kind === "post" ? "600 12px sans-serif" : "11px monospace";
          ctx.fillStyle = isHover ? accent : n.kind === "post" ? ink : muted;
          ctx.textAlign = "center";
          ctx.fillText(n.label, n.x, n.y + n.r + 14);
        }
      });

      graphAnimId = requestAnimationFrame(step);
    }

    step();
  }

  /* 2. Embedded Interactive Spring & Particle Swarm Sandbox inside Essay */
  function mountSpringDemo() {
    if (springAnimId) cancelAnimationFrame(springAnimId);
    const canvas = document.getElementById("spring-demo-canvas");
    if (!canvas) return;

    const kSlider = document.getElementById("spring-k-slider");
    const dSlider = document.getElementById("spring-d-slider");
    const kVal = document.getElementById("spring-k-val");
    const dVal = document.getElementById("spring-d-val");
    const pulseBtn = document.getElementById("spring-pulse-btn");

    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const W = Math.max(280, rect.width);
    const H = 250;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const anchor = { x: W / 2, y: H / 2 };
    const particles = Array.from({ length: 26 }, (_, i) => {
      const ang = (i / 26) * Math.PI * 2;
      const radius = 34 + (i % 3) * 22;
      return {
        ox: Math.cos(ang) * radius,
        oy: Math.sin(ang) * radius,
        x: W / 2 + Math.cos(ang) * radius,
        y: H / 2 + Math.sin(ang) * radius,
        vx: 0,
        vy: 0,
        size: 3.5 + (i % 3) * 1.4
      };
    });

    function burst() {
      particles.forEach((p) => {
        const ang = Math.random() * Math.PI * 2;
        const speed = 12 + Math.random() * 14;
        p.vx += Math.cos(ang) * speed;
        p.vy += Math.sin(ang) * speed;
      });
    }

    canvas.onmousemove = (e) => {
      const r = canvas.getBoundingClientRect();
      anchor.x = e.clientX - r.left;
      anchor.y = e.clientY - r.top;
    };
    canvas.onclick = burst;
    if (pulseBtn) pulseBtn.onclick = burst;

    function tick() {
      if (!document.body.contains(canvas)) return;
      const stiffness = (kSlider ? Number(kSlider.value) : 18) / 100;
      const damping = (dSlider ? Number(dSlider.value) : 84) / 100;
      if (kVal) kVal.textContent = stiffness.toFixed(2);
      if (dVal) dVal.textContent = damping.toFixed(2);

      const accent = getShellToken("--accent", "#c84b28");
      const pine = getShellToken("--pine", "#2e6254");
      const line = getShellToken("--line-strong", "#bfb3a3");

      ctx.clearRect(0, 0, W, H);

      // Anchor target ring
      ctx.beginPath();
      ctx.arc(anchor.x, anchor.y, 10, 0, Math.PI * 2);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      particles.forEach((p, idx) => {
        const tx = anchor.x + p.ox;
        const ty = anchor.y + p.oy;
        p.vx = (p.vx + (tx - p.x) * stiffness) * damping;
        p.vy = (p.vy + (ty - p.y) * stiffness) * damping;
        p.x += p.vx;
        p.y += p.vy;

        ctx.beginPath();
        ctx.moveTo(anchor.x, anchor.y);
        ctx.lineTo(p.x, p.y);
        ctx.strokeStyle = line;
        ctx.globalAlpha = 0.35;
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.globalAlpha = 0.92;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = idx % 2 === 0 ? accent : pine;
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      springAnimId = requestAnimationFrame(tick);
    }

    tick();
  }

  /* 3. 52-Week SVG Writing & Thinking Heatmap */
  function renderWritingHeatmapSvg(posts, memos) {
    const activityMap = new Map();
    posts.forEach((p) => {
      const words = window.BlogMarkdown.countWords(p.content);
      activityMap.set(p.date, (activityMap.get(p.date) || 0) + words);
      if (p.updated) activityMap.set(p.updated, (activityMap.get(p.updated) || 0) + 450);
    });
    memos.forEach((m) => {
      const d = String(m.date || "").slice(0, 10);
      activityMap.set(d, (activityMap.get(d) || 0) + 220);
    });

    const weeks = 38;
    const cell = 12;
    const gap = 3;
    const endDate = new Date("2026-12-28T12:00:00");
    const cells = [];

    for (let w = weeks - 1; w >= 0; w--) {
      for (let d = 0; d < 7; d++) {
        const dayOffset = w * 7 + (6 - d);
        const dt = new Date(endDate.getTime() - dayOffset * 86400000);
        const iso = dt.toISOString().slice(0, 10);
        // Deterministic organic baseline + real post peaks
        const hash = (dt.getDate() * 17 + (dt.getMonth() + 1) * 31 + w * 7) % 19;
        const synthetic = hash === 0 ? 780 : hash < 4 ? 320 : hash < 7 ? 120 : 0;
        const count = (activityMap.get(iso) || 0) + synthetic;
        const level = count > 1100 ? 4 : count > 600 ? 3 : count > 240 ? 2 : count > 0 ? 1 : 0;
        const col = weeks - 1 - w;
        const x = col * (cell + gap) + 2;
        const y = d * (cell + gap) + 2;
        const fills = [
          "var(--bg-subtle)",
          "hsla(166, 36%, 36%, 0.26)",
          "hsla(166, 36%, 34%, 0.52)",
          "var(--pine)",
          "var(--accent)"
        ];
        cells.push(
          `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="2.5" fill="${fills[level]}"><title>${iso} · 写作与修订 ${count} 字</title></rect>`
        );
      }
    }

    const svgW = weeks * (cell + gap) + 6;
    const svgH = 7 * (cell + gap) + 6;
    return `<svg width="${svgW}" height="${svgH}" viewBox="0 0 ${svgW} ${svgH}" role="img" aria-label="年度写作热力图">${cells.join("")}</svg>`;
  }

  window.BlogGraph = {
    mountKnowledgeGraph,
    mountSpringDemo,
    renderWritingHeatmapSvg
  };
})();
