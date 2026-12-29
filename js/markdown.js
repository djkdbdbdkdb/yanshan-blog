/* ==========================================================================
   砚山手记 — Hand-Crafted Markdown + WikiLink + Tufte Sidenote + Live Code Engine
   ========================================================================== */

(function () {
  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function highlightJsSyntax(escapedCode) {
    const comments = [];
    let text = escapedCode.replace(/(\/\/[^\n]*)/g, (_, m) => {
      comments.push(m);
      return `\x00C${comments.length - 1}\x00`;
    });
    const strings = [];
    text = text.replace(/(`[^`]*`|&quot;[^&]*?&quot;|'[^'\n]*')/g, (_, m) => {
      strings.push(m);
      return `\x00S${strings.length - 1}\x00`;
    });
    const keywords = [];
    text = text.replace(
      /\b(const|let|var|function|return|for|if|else|of|in|new|Math|Object|JSON|String|console|true|false)\b/g,
      (_, m) => {
        keywords.push(m);
        return `\x00K${keywords.length - 1}\x00`;
      }
    );
    const nums = [];
    text = text.replace(/\b(\d+(?:\.\d+)?)\b/g, (_, m) => {
      nums.push(m);
      return `\x00N${nums.length - 1}\x00`;
    });

    text = text.replace(/\x00N(\d+)\x00/g, (_, idx) => `<span style="color:var(--amber);">${nums[Number(idx)]}</span>`);
    text = text.replace(/\x00K(\d+)\x00/g, (_, idx) => `<span style="color:var(--accent);font-weight:600;">${keywords[Number(idx)]}</span>`);
    text = text.replace(/\x00S(\d+)\x00/g, (_, idx) => `<span style="color:var(--pine);">${strings[Number(idx)]}</span>`);
    text = text.replace(/\x00C(\d+)\x00/g, (_, idx) => `<span style="color:var(--ink-muted);font-style:italic;">${comments[Number(idx)]}</span>`);
    return text;
  }

  function resolvePostByWikiTarget(target, allPosts) {
    const clean = String(target || "").trim().toLowerCase();
    if (!clean || !Array.isArray(allPosts)) return null;
    return (
      allPosts.find((p) => p.title.toLowerCase() === clean || p.id.toLowerCase() === clean) ||
      allPosts.find((p) => p.title.toLowerCase().includes(clean) || clean.includes(p.title.split("：")[0].toLowerCase()))
    );
  }

  function extractOutboundLinks(post, allPosts) {
    const found = new Map();
    const regex = /\[\[([^\]]+)\]\]/g;
    let m;
    while ((m = regex.exec(post.content || "")) !== null) {
      const targetPost = resolvePostByWikiTarget(m[1], allPosts);
      if (targetPost && targetPost.id !== post.id) {
        found.set(targetPost.id, targetPost);
      }
    }
    return Array.from(found.values());
  }

  function getBacklinks(targetPost, allPosts) {
    if (!targetPost || !Array.isArray(allPosts)) return [];
    return allPosts.filter((candidate) => {
      if (candidate.id === targetPost.id) return false;
      const outbound = extractOutboundLinks(candidate, allPosts);
      return outbound.some((p) => p.id === targetPost.id);
    });
  }

  function renderCoverSvg(coverKey, title) {
    const assets = window.BLOG_ASSETS || {};
    if (coverKey && assets[coverKey]) {
      return `<img src="${assets[coverKey]}" alt="${escapeHtml(title)}" loading="lazy" />`;
    }
    if (coverKey === "procedural-typo") {
      return `<svg viewBox="0 0 640 380" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeHtml(title)}">
        <rect width="640" height="380" fill="#f3ede1"/>
        <g stroke="#d5cab6" stroke-width="1">
          <line x1="56" y1="68" x2="584" y2="68"/><line x1="56" y1="128" x2="584" y2="128"/>
          <line x1="56" y1="188" x2="584" y2="188"/><line x1="56" y1="248" x2="584" y2="248"/>
          <line x1="56" y1="308" x2="584" y2="308"/>
        </g>
        <text x="72" y="176" font-family="Georgia, 'Songti SC', serif" font-size="92" font-weight="700" fill="#26211d">永 Aa</text>
        <line x1="72" y1="194" x2="365" y2="194" stroke="#c84b28" stroke-width="2.5"/>
        <text x="76" y="236" font-family="monospace" font-size="17" fill="#6d6258">65ch · line-height: 1.82 · kerning</text>
        <rect x="478" y="96" width="68" height="68" rx="5" fill="none" stroke="#c84b28" stroke-width="2.5"/>
        <text x="495" y="140" font-family="'Songti SC', serif" font-size="34" font-weight="700" fill="#c84b28">印</text>
      </svg>`;
    }
    if (coverKey === "procedural-mountain") {
      return `<svg viewBox="0 0 640 380" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeHtml(title)}">
        <rect width="640" height="380" fill="#efe9dc"/>
        <circle cx="485" cy="108" r="36" fill="#d15b38" opacity="0.82"/>
        <path d="M0 285 Q140 190 270 250 T540 215 L640 255 L640 380 L0 380 Z" fill="#8b9d94" opacity="0.45"/>
        <path d="M0 315 Q190 230 340 285 T640 260 L640 380 L0 380 Z" fill="#32584d" opacity="0.72"/>
        <path d="M0 345 Q220 295 430 332 T640 318 L640 380 L0 380 Z" fill="#23201d" opacity="0.88"/>
      </svg>`;
    }
    // Default procedural circuit / geometric plate
    return `<svg viewBox="0 0 640 380" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeHtml(title)}">
      <rect width="640" height="380" fill="#f1ece1"/>
      <g stroke="#2f5c50" stroke-width="1.8" fill="none" opacity="0.75">
        <circle cx="200" cy="190" r="76"/><circle cx="320" cy="190" r="108"/><circle cx="440" cy="190" r="76"/>
        <line x1="92" y1="190" x2="548" y2="190"/>
      </g>
      <circle cx="200" cy="190" r="7" fill="#c84b28"/>
      <circle cx="320" cy="190" r="9" fill="#26211d"/>
      <circle cx="440" cy="190" r="7" fill="#2f5c50"/>
      <text x="242" y="330" font-family="monospace" font-size="14" fill="#6e645a">&lt;local-first · html /&gt;</text>
    </svg>`;
  }

  function parseInline(text, ctx) {
    let out = escapeHtml(text);

    // Inline code `...`
    const codes = [];
    out = out.replace(/`([^`]+)`/g, (_, c) => {
      codes.push(`<code>${c}</code>`);
      return `\x00IC${codes.length - 1}\x00`;
    });

    // Inline LaTeX-like simple math $F_s = ...$ -> formatted serif formula
    out = out.replace(/\$([^$\n]+)\$/g, (_, expr) => {
      const formatted = expr
        .replace(/\\cdot/g, "·")
        .replace(/_\{([^}]+)\}/g, "<sub>$1</sub>")
        .replace(/_([a-zA-Z0-9])/g, "<sub>$1</sub>");
      return `<span style="font-family:var(--font-serif);font-style:italic;padding:0 2px;">${formatted}</span>`;
    });

    // Highlight ==text==
    out = out.replace(/==([^=]+)==/g, "<mark>$1</mark>");
    // Bold **text**
    out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    // Italic *text*
    out = out.replace(/\*([^*]+)\*/g, "<em>$1</em>");
    // External/standard Markdown links [label](url)
    out = out.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|#[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener" style="color:var(--accent);text-decoration:underline;">$1</a>');

    // Bi-directional WikiLinks [[Target]]
    out = out.replace(/\[\[([^\]]+)\]\]/g, (_, rawTarget) => {
      const matched = resolvePostByWikiTarget(rawTarget, ctx.allPosts);
      if (matched) {
        return `<button type="button" class="wikilink" data-open-post="${escapeHtml(matched.id)}" title="跳转至双向链接文章：《${escapeHtml(matched.title)}》">[[${escapeHtml(rawTarget)}]]</button>`;
      }
      return `<span class="wikilink" title="待生长的花园节点">[[${escapeHtml(rawTarget)}]]</span>`;
    });

    // Tufte Sidenotes [^1]
    out = out.replace(/\[\^([^\]]+)\]/g, (_, key) => {
      const noteText = (ctx.sidenotes && ctx.sidenotes[key]) || "";
      if (!noteText) return `<sup class="sidenote-ref">[${key}]</sup>`;
      ctx.hasSidenotes = true;
      return `<sup class="sidenote-ref" title="${escapeHtml(noteText)}">[${key}]</sup><span class="sidenote-box"><strong>[${key}]</strong> ${escapeHtml(noteText)}</span>`;
    });

    out = out.replace(/\x00IC(\d+)\x00/g, (_, idx) => codes[Number(idx)]);
    return out;
  }

  function parseMarkdown(md, options) {
    const opts = options || {};
    const allPosts = opts.allPosts || [];
    const sidenotes = Object.assign({}, opts.sidenotes || {});
    const toc = [];
    const codeSnippets = [];

    // First pass: collect inline footnote definitions `[^1]: text`
    const cleanedLines = [];
    for (const rawLine of String(md || "").replace(/\r\n/g, "\n").split("\n")) {
      const fnMatch = rawLine.match(/^\[\^([^\]]+)\]:\s*(.+)$/);
      if (fnMatch) {
        sidenotes[fnMatch[1]] = fnMatch[2].trim();
      } else {
        cleanedLines.push(rawLine);
      }
    }

    const ctx = { allPosts, sidenotes, hasSidenotes: false };
    const html = [];
    let i = 0;

    while (i < cleanedLines.length) {
      const line = cleanedLines[i];

      if (!line.trim()) {
        i++;
        continue;
      }

      // Interactive Spring Physics Sandbox Embed
      if (line.trim() === "::interactive-spring-demo::") {
        html.push(`
          <div class="interactive-embed-card" id="spring-sandbox-card">
            <div class="embed-header">
              <span><strong>实时物理沙盒</strong> · 胡克弹簧振子与粒子牵引场</span>
              <button type="button" class="btn" id="spring-pulse-btn" style="padding:3px 9px;font-size:11.5px;">⚡ 激发脉冲波</button>
            </div>
            <div style="height:250px;position:relative;background:var(--bg-page);">
              <canvas id="spring-demo-canvas" style="width:100%;height:100%;display:block;cursor:crosshair;"></canvas>
            </div>
            <div class="embed-controls">
              <label style="display:inline-flex;align-items:center;gap:6px;">
                刚度 k <input type="range" id="spring-k-slider" min="4" max="45" value="18" style="width:90px;accent-color:var(--accent);" />
                <span id="spring-k-val" style="font-family:var(--font-mono);">0.18</span>
              </label>
              <label style="display:inline-flex;align-items:center;gap:6px;">
                阻尼 c <input type="range" id="spring-d-slider" min="60" max="96" value="84" style="width:90px;accent-color:var(--accent);" />
                <span id="spring-d-val" style="font-family:var(--font-mono);">0.84</span>
              </label>
              <span style="margin-left:auto;color:var(--ink-muted);">移动指针牵引 · 点击炸开</span>
            </div>
          </div>
        `);
        i++;
        continue;
      }

      // Fenced Code Block ```lang
      const fenceMatch = line.match(/^```(\w*)\s*$/);
      if (fenceMatch) {
        const lang = (fenceMatch[1] || "text").toLowerCase();
        const buf = [];
        i++;
        while (i < cleanedLines.length && !cleanedLines[i].match(/^```\s*$/)) {
          buf.push(cleanedLines[i]);
          i++;
        }
        i++; // skip closing ```
        const rawCode = buf.join("\n");
        const snippetIndex = codeSnippets.length;
        codeSnippets.push(rawCode);
        const escaped = escapeHtml(rawCode);
        const highlighted = (lang === "js" || lang === "javascript") ? highlightJsSyntax(escaped) : escaped;
        const runnable = (lang === "js" || lang === "javascript");
        html.push(`
          <div class="code-figure" data-snippet-idx="${snippetIndex}">
            <div class="code-topbar">
              <span>${escapeHtml(lang.toUpperCase())} · ${buf.length} 行</span>
              <div style="display:inline-flex;gap:6px;">
                ${runnable ? `<button type="button" class="btn" data-run-code="${snippetIndex}" style="padding:2px 8px;font-size:11px;color:var(--pine);">▶ 运行代码</button>` : ""}
                <button type="button" class="btn" data-copy-code="${snippetIndex}" style="padding:2px 8px;font-size:11px;">复制</button>
              </div>
            </div>
            <pre class="code-pre"><code>${highlighted}</code></pre>
            <div class="code-output" id="code-out-${snippetIndex}" style="display:none;"></div>
          </div>
        `);
        continue;
      }

      // Collapsible Callout :::callout Title
      const calloutMatch = line.match(/^:::callout\s+(.*)$/);
      if (calloutMatch) {
        const title = calloutMatch[1].trim() || "延伸思考";
        const bodyLines = [];
        i++;
        while (i < cleanedLines.length && cleanedLines[i].trim() !== ":::") {
          bodyLines.push(cleanedLines[i]);
          i++;
        }
        i++;
        html.push(`
          <details class="callout-details" open>
            <summary>✦ ${escapeHtml(title)}</summary>
            <div style="margin-top:8px;color:var(--ink-secondary);line-height:1.7;">
              ${bodyLines.map((l) => (l.trim() ? `<p style="margin:0.4em 0;">${parseInline(l, ctx)}</p>` : "")).join("")}
            </div>
          </details>
        `);
        continue;
      }

      // Headings ## or ###
      const hMatch = line.match(/^(#{2,3})\s+(.+)$/);
      if (hMatch) {
        const level = hMatch[1].length;
        const text = hMatch[2].trim();
        const id = `sec-${toc.length + 1}`;
        toc.push({ id, text, level });
        html.push(`<h${level} id="${id}">${parseInline(text, ctx)}</h${level}>`);
        i++;
        continue;
      }

      // Markdown Table
      if (line.includes("|") && i + 1 < cleanedLines.length && cleanedLines[i + 1].match(/^\s*\|?[\s:-]+\|[\s|:-]*$/)) {
        const parseCells = (row) =>
          row.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
        const headers = parseCells(line);
        i += 2;
        const rows = [];
        while (i < cleanedLines.length && cleanedLines[i].includes("|") && cleanedLines[i].trim()) {
          rows.push(parseCells(cleanedLines[i]));
          i++;
        }
        html.push(`
          <div style="overflow-x:auto;">
            <table>
              <thead><tr>${headers.map((h) => `<th>${parseInline(h, ctx)}</th>`).join("")}</tr></thead>
              <tbody>
                ${rows.map((r) => `<tr>${r.map((c) => `<td>${parseInline(c, ctx)}</td>`).join("")}</tr>`).join("")}
              </tbody>
            </table>
          </div>
        `);
        continue;
      }

      // Blockquote >
      if (line.trim().startsWith(">")) {
        const qLines = [];
        while (i < cleanedLines.length && cleanedLines[i].trim().startsWith(">")) {
          qLines.push(cleanedLines[i].trim().replace(/^>\s?/, ""));
          i++;
        }
        html.push(`<blockquote>${qLines.map((l) => parseInline(l, ctx)).join("<br/>")}</blockquote>`);
        continue;
      }

      // Unordered or Ordered Lists
      if (line.match(/^\s*([-*]|\d+\.)\s+/)) {
        const isOrdered = /^\s*\d+\.\s+/.test(line);
        const tag = isOrdered ? "ol" : "ul";
        const items = [];
        while (i < cleanedLines.length && cleanedLines[i].match(/^\s*([-*]|\d+\.)\s+/)) {
          let itemText = cleanedLines[i].replace(/^\s*([-*]|\d+\.)\s+/, "");
          if (itemText.startsWith("[x] ")) {
            itemText = `☑ ${parseInline(itemText.slice(4), ctx)}`;
          } else if (itemText.startsWith("[ ] ")) {
            itemText = `☐ ${parseInline(itemText.slice(4), ctx)}`;
          } else {
            itemText = parseInline(itemText, ctx);
          }
          items.push(`<li style="margin-bottom:0.45em;">${itemText}</li>`);
          i++;
        }
        html.push(`<${tag} style="padding-left:1.35em;margin:0 0 1.25em;">${items.join("")}</${tag}>`);
        continue;
      }

      // Standard Paragraph
      const pLines = [];
      while (
        i < cleanedLines.length &&
        cleanedLines[i].trim() &&
        !cleanedLines[i].match(/^(#{2,3}\s+|```|:::callout|::interactive-spring-demo::|>\s?|\s*([-*]|\d+\.)\s+)/)
      ) {
        pLines.push(cleanedLines[i].trim());
        i++;
      }
      html.push(`<p>${parseInline(pLines.join(" "), ctx)}</p>`);
    }

    return {
      html: html.join("\n"),
      toc,
      codeSnippets,
      hasSidenotes: ctx.hasSidenotes
    };
  }

  function countWords(text) {
    const clean = String(text || "").replace(/```[\s\S]*?```/g, " ").replace(/[#*`>\[\]()]/g, "");
    const cjk = (clean.match(/[\u4e00-\u9fff]/g) || []).length;
    const latin = (clean.replace(/[\u4e00-\u9fff]/g, " ").trim().split(/\s+/).filter(Boolean) || []).length;
    return cjk + latin;
  }

  function estimateReadMinutes(text) {
    return Math.max(1, Math.round(countWords(text) / 340));
  }

  window.BlogMarkdown = {
    escapeHtml,
    parseMarkdown,
    extractOutboundLinks,
    getBacklinks,
    renderCoverSvg,
    countWords,
    estimateReadMinutes
  };
})();
