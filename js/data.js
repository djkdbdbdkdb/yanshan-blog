/* ==========================================================================
   砚山手记 (Yanshan Journal) — Curated Seed Content & Digital Garden Store
   ========================================================================== */

window.BLOG_SEED = {
  site: {
    title: "砚山手记",
    subtitle: "手搓代码、慢阅读与常青数字花园",
    author: "林砚山",
    handle: "@yanshan",
    location: "杭州 · 西溪畔",
    bio: "独立开发者与文字匠人。迷恋原生 Web、排印美学、物理交互与本地优先软件，在这里手搓一间不被算法裹挟的数字书房。",
    mottoList: [
      "“我们塑造工具，此后工具亦塑造我们。” —— 马歇尔·麦克卢汉",
      "“写作不是把想好的东西抄下来，写作本身就是思考发生的地方。” —— Leslie Lamport",
      "“少，但是更好（Weniger, aber besser）。” —— 迪特·拉姆斯",
      "“种一棵树最好的时间是十年前，其次是今晚敲下第一行字。”"
    ]
  },

  now: {
    updatedAt: "2026-12-28",
    status: "冬夜煮茶，正在手搓单文件本地优先引擎",
    location: "书桌窗前 · 室外 6°C 微雨",
    reading: { title: "《建筑的永恒之道》Christopher Alexander", progress: 74, note: "把“无名特质”迁移到软件组件设计里。" },
    listening: { title: "坂本龙一《async》 & 窗台雨声合成器", progress: 100, note: "深夜写长文的最佳白噪音配比。" },
    building: [
      { name: "砚山手记 v2.4", desc: "纯手搓零框架个人博客、双向链接图谱与 Web Audio 伴读台", done: true },
      { name: "FontRhythm", desc: "中西文混排盘古间距与基线对齐实验工具", done: true },
      { name: "PocketRSS", desc: "离线优先的极简 RSS 阅读器与批注归档器", done: false }
    ],
    mediaShelf: [
      { type: "书", title: "《A Philosophy of Software Design》", creator: "John Ousterhout", rating: "★★★★★", comment: "对抗软件复杂性的实战圣经，深模块理念常读常新。" },
      { type: "书", title: "《编辑力》", creator: "松冈正刚", rating: "★★★★★", comment: "信息如何经过剪裁、联想与编排变成有温度的知识。" },
      { type: "影", title: "《完美的日子 Perfect Days》", creator: "维姆·文德斯", rating: "★★★★★", comment: "木漏日（Komorebi）：把日常重复活成诗意的手艺人哲学。" },
      { type: "音", title: "《1987》", creator: "Nils Frahm", rating: "★★★★☆", comment: "毛毡钢琴键槌敲击出的呼吸感，适合凌晨两点调试代码。" }
    ]
  },

  posts: [
    {
      id: "handcrafted-digital-study",
      title: "手搓一间数字书房：对抗算法洪流的个人博客宣言",
      subtitle: "当信息流变成无限下滑的老虎机，亲手打磨一个属于自己的独立角落，是我们夺回注意力主权的温柔抵抗。",
      date: "2026-12-26",
      updated: "2026-12-28",
      category: "深度长文",
      series: "手搓万物指南",
      maturity: "evergreen",
      pinned: true,
      featured: true,
      coverKey: "craftDesk",
      coverCaption: "冬夜木桌、钢笔、机械键盘与热茶——每一行亲手敲下的代码都是木榫。",
      tags: ["独立博客", "数字工匠", "注意力哲学", "IndieWeb"],
      views: 3420,
      reactions: { fire: 68, bulb: 54, heart: 92, coffee: 31, mind: 24 },
      tldr: "算法时间线追求停留时长，而个人博客追求思想留存。手搓博客不只是技术练习，更是为思考建造具有空间记忆的建筑：没有弹窗、没有追踪器，只有恰到好处的字距、旁注与双向生长的知识连接。",
      content: `在这个只需三十秒就能注册一个社交账号的时代，为什么还要花几个夜晚，从一行 \`<!DOCTYPE html>\` 开始“手搓”一个博客？

答案藏在木匠对待刨花的态度里。当你使用流水线平台时，你只是在别人的百货大楼里租了一个货架[^1]；而当你亲手决定每一个标题的字重、每一处引文的留白、甚至每一条脚注在页边浮现的时机，这间屋子才真正拥有了你的呼吸节律。

## 一、时间线是河流，书房是庭院

社交媒体的信息流（Feed）是一条湍急的河，三天前的洞见会被今天的喧嚣冲刷得无影无踪。而一座设计良好的博客更像江南园林里的书斋：旧文章不会死去，它们会通过 [[数字花园拓扑学]] 里的双向链接与新思考彼此照亮。

> 我们阅读的方式，深刻地塑造了我们思考的深度。浅薄的容器装不下需要反复咀嚼的句子。

我在设计这间“砚山手记”时，给自己立下了三条铁律：

1. **零视觉噪音**：拒绝闪烁横幅与营销弹窗，让纸张肌理与朱砂印章成为唯一的装饰。
2. **渐进式百宝箱**：表面如纸质杂志般安静，按下 \`⌘K\` 或划选文字时，批注、金句制卡、语音朗读、白噪音伴读台才悄然浮现。
3. **数据主权归己**：所有文章、碎碎念、高亮笔记都可一键导出为干净的 Markdown、RSS XML 或 JSON 备份，与 [[极简主义本地优先软件]] 一脉相承。

:::callout 思考练习：你的数字居所长什么样？
试着回想过去一年里让你印象最深的三篇长文。它们大概率不是在短视频评论区读到的，而是在某个排版克制、没有广告打扰的独立站点里偶遇的。
:::

## 二、可阅读，亦可把玩

手搓博客最大的乐趣，在于文章本身可以是“活”的。比如在讨论 [[CSS 排印显微学]] 时，读者可以直接在段落间调节字号与衬线体；在阅读 [[从零实现物理弹簧与粒子群]] 时，代码不再是死板的截图，而是可以直接点击运行、拖拽交互的实验场。

\`\`\`js
// 点击右上角「运行」试试：计算你今年如果每天写 300 字能攒下多少册书
const dailyWords = 300;
const yearlyWords = dailyWords * 365;
const booksEquivalent = (yearlyWords / 80000).toFixed(2);
console.log(\`一年累计：\${yearlyWords.toLocaleString()} 字 ≈ \${booksEquivalent} 本精装小书\`);
console.log("今天就是动笔的最好时刻。");
\`\`\`

## 三、慢下来，向内生长

就像 [[深夜煮茶与慢阅读]] 所写的那样，博客不必追求日更与爆款。哪怕一年只认真写下十二篇经得起五年后重读的文章，它也已经是一座丰饶的精神锚点[^2]。愿你在这间小小的数字书房里，读得自在，玩得尽兴。`,
      sidenotes: {
        "1": "平台型内容往往受制于推荐黑盒与封号风险；IndieWeb 提倡 POSSE（Publish on your Own Site, Syndicate Elsewhere）。",
        "2": "林迪效应（Lindy Effect）同样适用于文章：一篇写了三年仍有人检索阅读的技术或随笔，往往还能再活三年。"
      }
    },
    {
      id: "spring-physics-and-boids",
      title: "从零实现物理弹簧与粒子群：当代码拥有呼吸感",
      subtitle: "抛弃僵硬的线性贝塞尔曲线，用胡克定律、阻尼微分与 Craig Reynolds 鸟群算法赋予界面真实的物理惯性。",
      date: "2026-12-20",
      updated: "2026-12-24",
      category: "技术手记",
      series: "系统之美",
      maturity: "evergreen",
      pinned: false,
      featured: false,
      coverKey: "systemsWaves",
      coverCaption: "精密齿轮与海浪涡旋的交界：确定性的简单规则如何涌现出有机生命感。",
      tags: ["物理动画", "Canvas", "交互设计", "JavaScript"],
      views: 2890,
      reactions: { fire: 81, bulb: 63, heart: 49, coffee: 19, mind: 57 },
      tldr: "为什么现实世界的物体移动从不突兀？因为万物皆有质量与动量。本文拆解胡克弹簧振子模型与 Boids 群体涌现规则，并在文内嵌入了可实时拖拽调参的物理沙盒。",
      content: `传统的 CSS \`ease-in-out\` 动画有一个致命缺陷：**它的时长是写死的，且无法在中途自然地继承初速度转向**。当用户快速连续拖拽或打断手势时，基于固定时长的动画就会显得生硬脱节[^1]。

而在自然界里，没有物体按固定毫秒数运动——它们只服从力、质量与速度。这也是为什么我在 [[手搓一间数字书房]] 的图谱节点里全部采用了实时物理模拟。

## 一、胡克定律与阻尼弹簧

一个经典的一维弹簧振子只由两个力决定：拉向目标位置的恢复力 $F_s = -k(x - x_{target})$，以及抵抗过冲的粘滞阻尼力 $F_d = -c \\cdot v$。用半隐式欧拉法（Semi-implicit Euler）只需六行代码即可稳定积分：

\`\`\`js
// 点击「运行」观察欠阻尼弹簧在 12 帧内的位置收敛轨迹
let x = 0, v = 0;
const target = 100, stiffness = 0.22, damping = 0.72;
const trace = [];
for (let step = 1; step <= 12; step++) {
  const force = (target - x) * stiffness;
  v = (v + force) * damping;
  x += v;
  trace.push(\`帧\${String(step).padStart(2, "0")}: pos=\${x.toFixed(1).padStart(6, " ")} | vel=\${v.toFixed(1)}\`);
}
console.log(trace.join("\\n"));
\`\`\`

## 二、亲手试试：文内实时弹簧与粒子沙盒

下面这块画布不是视频，而是直接运行在你浏览器里的实时物理引擎。**移动鼠标或手指牵引引力中心，点击画布制造脉冲波，或拖动下方滑块调整刚度（Stiffness）与阻尼（Damping）**：

::interactive-spring-demo::

## 三、三种阻尼状态的手感调校

在实际 UI 组件（如抽屉弹层、[[数字花园拓扑学]] 的力导向节点、卡片微交互）中，刚度与阻尼的配比决定了界面的性格：

| 物理状态 | 刚度 k | 阻尼比 ζ | 视觉性格与适用场景 |
| :--- | :--- | :--- | :--- |
| **过阻尼 (Over-damped)** | 140 | > 1.0 | 沉稳缓慢、毫无回弹，适合沉浸阅读模式切换 |
| **临界阻尼 (Critically damped)** | 210 | ≈ 1.0 | 最快抵达终点且不越界，适合命令面板 \`⌘K\` 与菜单 |
| **欠阻尼 (Under-damped)** | 280 | 0.65–0.85 | 轻快灵动、带微妙回弹，适合印章点击与表情共鸣 |

:::callout 踩坑记录：永远记得限制最大时间步长 dt
当浏览器后台标签页切回前台时，\`requestAnimationFrame\` 的两帧间隔可能高达数秒。如果不把 \`dt\` 钳制在 \`<= 32ms\`，弹簧积分会瞬间爆炸飞出屏幕！
:::`,
      sidenotes: {
        "1": "Apple 在 WWDC《Designing Fluid Interfaces》中详细阐述了为什么打断继承速度（Velocity Projection）是流畅手势的核心。"
      }
    },
    {
      id: "digital-garden-topology",
      title: "数字花园拓扑学：用双向链接编织常青知识网络",
      subtitle: "告别按文件夹封存的“笔记坟墓”，让每一则半成熟的灵感像菌丝一样在碰撞中结出果实。",
      date: "2026-12-12",
      updated: "2026-12-27",
      category: "深度长文",
      series: "手搓万物指南",
      maturity: "evergreen",
      pinned: false,
      featured: false,
      coverKey: "digitalGarden",
      coverCaption: "根系与星图同构：知识的价值不在于孤立节点的数量，而在于突触的密度。",
      tags: ["数字花园", "知识图谱", "卡片盒笔记", "双向链接"],
      views: 2510,
      reactions: { fire: 52, bulb: 79, heart: 61, coffee: 22, mind: 38 },
      tldr: "树状文件夹迫使我们在想法诞生之初就给它贴上唯一分类；而图状网络（双向链接 + 成熟度演进）允许笔记从“幼苗”自然生长为“常青树”。你可以随时点击顶部导航的「花园图谱」查看本站的实时拓扑。",
      content: `为什么我们收藏了上千篇书签、建了几十层严丝合缝的文件夹，真正动笔写作时大脑却依然一片空白？

卢曼（Niklas Luhmann）在半个世纪前用九万张纸质卡片给出了诊断：**层级分类法服务于“归档检索”，而双向链接网络服务于“意外重逢与思想涌现”**[^1]。

## 一、从时间流转向培育流：幼苗、生长与常青

在传统博客里，文章一旦发布就成了凝固的标本。但在数字花园（Digital Garden）里，每篇笔记都有自己的生命阶段：

- **🌱 幼苗（Seedling）**：刚捕捉到的粗糙直觉或读书摘录，比如 [[极简主义本地优先软件]] 的早期构想。
- **🌿 生长中（Budding）**：已经梳理出核心论点，正在补充代码实验与反例，例如 [[CSS 排印显微学]]。
- **🌳 常青（Evergreen）**：经过多次修订、与多篇笔记建立稳固双向引用的成熟长文，如 [[手搓一间数字书房]]。

## 二、度中心性：寻找你思想网络里的枢纽

当笔记之间通过 \`[[双括号链接]]\` 互联后，我们就可以用图论中的**度中心性（Degree Centrality）**发现哪些主题是你真正的思考母题：

\`\`\`js
// 点击「运行」计算当前知识子图的枢纽节点排名
const edges = [
  ["手搓书房", "数字花园"], ["手搓书房", "本地优先"],
  ["手搓书房", "排印显微学"], ["数字花园", "物理弹簧"],
  ["数字花园", "本地优先"], ["慢阅读", "手搓书房"]
];
const deg = {};
for (const [a, b] of edges) {
  deg[a] = (deg[a] || 0) + 1;
  deg[b] = (deg[b] || 0) + 1;
}
Object.entries(deg)
  .sort((a, b) => b[1] - a[1])
  .forEach(([node, count], i) => console.log(\`#\${i + 1} \${node} — 连接度: \${count}\`));
\`\`\`

不妨现在就去顶部的 **「花园图谱」** 标签页拖拽那些节点看看——每当你在 **「写文章」** 工作台里写下一个新的 \`[[文章标题]]\`，图谱中就会自动生长出一条新的引力连线。`,
      sidenotes: {
        "1": "Maggie Appleton 在《A Brief History & Ethos of the Digital Garden》中系统梳理了从 Hypertext 到现代数字花园的演进脉络。"
      }
    },
    {
      id: "css-typography-microscopy",
      title: "CSS 排印显微学：中西文混排、行高韵律与纸张肌理",
      subtitle: "好排版像洁净的玻璃杯——读者只感受到茶汤的清冽，却不会意识到杯壁的存在。",
      date: "2026-11-29",
      updated: "2026-12-18",
      category: "设计与美学",
      series: "手搓万物指南",
      maturity: "budding",
      pinned: false,
      featured: false,
      coverKey: "procedural-typo",
      coverCaption: "字号阶梯、行宽黄金区间（60–70ch）与基线网格的微观秩序。",
      tags: ["排印学", "CSS", "设计系统", "阅读体验"],
      views: 1980,
      reactions: { fire: 44, bulb: 68, heart: 57, coffee: 16, mind: 21 },
      tldr: "网页长文阅读疲惫往往源于三个隐形杀手：过宽的行长（超过 80 字符）、纯白刺眼背景上的纯黑字、以及拥挤的中西文混排。本文总结了手搓阅读器时最立竿见影的排印配方。",
      content: `许多开发者在搭建 [[手搓一间数字书房]] 时把大量精力花在打包工具上，却忽略了博客 90% 的交互其实只有一件事：**眼睛沿着字行平稳地滑过屏幕**。

## 一、行宽与行高的黄金三角

在拉丁排印传统中，单行容纳 \`60–75\` 个字符（中文约 \`32–42\` 个汉字）是最不易串行的宽度[^1]。行宽越宽，行高（\`line-height\`）就必须相应放宽，以便视线在换行回扫时精准锚定下一行起点。

\`\`\`js
// 点击「运行」：根据汉字行宽自动推算推荐字号与行高配比
function suggestCjkMetrics(charsPerLine, fontSizePx) {
  const idealRatio = charsPerLine > 38 ? 1.88 : charsPerLine < 26 ? 1.68 : 1.80;
  return {
    lineWidthPx: charsPerLine * fontSizePx,
    lineHeight: idealRatio,
    paragraphGapPx: Math.round(fontSizePx * idealRatio * 0.72)
  };
}
console.log("标准桌面阅读器推荐参数：", JSON.stringify(suggestCjkMetrics(36, 17), null, 2));
\`\`\`

## 二、告别 \`#000\` 与 \`#FFF\` 的暴力对比

现实世界里没有反射率 100% 的白纸，也没有吸收率 100% 的墨水。将背景调向带有微暖色相的棉纸色（如 \`hsl(38, 33%, 96.5%)\`），将正文墨色收敛到深炭松烟色（\`hsl(24, 16%, 14%)\`），再叠加上一层透明度仅 \`2.8%\` 的 SVG 分形噪点纸纹，屏幕的“塑料电子感”便瞬间消融了。

你可以随时点击本页阅读器工具栏里的 **衬线 / 无衬线 / 等宽** 按钮，或切换右上角的四枚主题色点（晨曦纸本、羊皮古卷、墨韵护眼、曜石暗夜），亲眼对比同一段文字在不同纸墨介质上的气质变化。`,
      sidenotes: {
        "1": "参见 Robert Bringhurst《The Elements of Typographic Style》第 2.1.2 节：Anything from 45 to 75 characters is widely regarded as a satisfactory length of line."
      }
    },
    {
      id: "midnight-tea-slow-reading",
      title: "深夜煮茶与慢阅读：在注意力碎片时代夺回三小时",
      subtitle: "把手机留在客厅充电，点亮右下角的窗台雨声合成器，重新体验一口气读完三万字的笃定感。",
      date: "2026-11-15",
      updated: "2026-11-16",
      category: "生活随笔",
      series: "深夜书桌",
      maturity: "evergreen",
      pinned: false,
      featured: false,
      coverKey: "procedural-mountain",
      coverCaption: "山中无历日，寒尽不知年——一壶老白茶与整晚不被打断的寂静。",
      tags: ["慢阅读", "生活方式", "心流", "白噪音"],
      views: 2140,
      reactions: { fire: 39, bulb: 33, heart: 104, coffee: 48, mind: 15 },
      tldr: "深度阅读能力像肌肉，长期只刷 140 字摘要就会萎缩。通过建立固定的物理仪式（热茶、环境白噪音、25 分钟番茄钟与纸笔旁注），我们依然能在冬夜找回久违的心流。",
      content: `前阵子整理书架时发现一件令人汗颜的事：上半年买下的十二本厚书，竟有八本的书签还停留在第三十页之前。并不是工作忙到抽不出时间，而是每当读到稍微烧脑的推理段落，手指就会条件反射般摸向手机屏幕。

为了自救，我开始在每周五晚上练习“三小时断网煮茶夜”：

1. **物理隔离**：晚上九点将手机留在门厅，书桌上只留一盏暖光台灯、一壶陈年寿眉与打开了禅模式的 [[手搓一间数字书房]]。
2. **听觉结界**：打开页面右下角的 **「伴读音景」**，把“雨落窗台”调到 45%，“深夜篝火”调到 25%，开启一个 25 分钟的伴读番茄钟。
3. **以写促读**：读到触动心弦的句子，不再只是机械地划线，而是立刻用自己的话写下一条旁注或一则 [[数字花园拓扑学]] 里的幼苗卡片。

> 真正治愈焦虑的从来不是“什么都不做”的放空，而是全身心投入一件不计短期功利的小事。

试试点击本文上方工具栏里的 **「禅模式」** 与 **「聚光灯」**，你会发现当四周喧哗暗去，文字自己会发出柔和的光。`,
      sidenotes: {}
    },
    {
      id: "local-first-single-file-html",
      title: "极简主义本地优先软件：为什么我依然迷恋单文件 HTML",
      subtitle: "二十年后你的云端 SaaS 账号可能早已停服，但一个零外部依赖的 .html 文件依然能在任何浏览器里瞬间点亮。",
      date: "2026-10-28",
      updated: "2026-12-05",
      category: "技术手记",
      series: "系统之美",
      maturity: "seedling",
      pinned: false,
      featured: false,
      coverKey: "procedural-circuit",
      coverCaption: "自包含、零构建腐烂、永不过期的数字琥珀。",
      tags: ["LocalFirst", "软件架构", "HTML", "数字保存"],
      views: 1760,
      reactions: { fire: 62, bulb: 51, heart: 45, coffee: 21, mind: 34 },
      tldr: "复杂的依赖树带来了惊人的“依赖腐烂（Dependency Rot）”。单文件自包含应用配合浏览器原生 Canvas、Web Audio 与 LocalStorage，能够以不到几百 KB 的体积装下令人惊叹的完整生产力工具。",
      content: `你有没有试过在电脑上重新编译五年前写的一个前端项目？大概率你会迎面撞上一堵红色的报错高墙：某个废弃的 Node 版本、某个失效的插件源、或是三十个嵌套传递依赖的安全警告。

相比之下，1995 年写下的原生 HTML 文档，在 2026 年今天的浏览器里打开依然分毫不差。这就是 Web 平台最伟大的承诺：**向后兼容的永恒契约**。

这也是为什么在打造 [[手搓一间数字书房]] 时，我坚持不引入任何重型运行时框架：

- **知识图谱与热力图**？原生 \`<canvas>\` 与手写 SVG 只需百余行代码，结合 [[从零实现物理弹簧与粒子群]] 就能跑到满帧 60fps。
- **雨声与篝火白噪音**？浏览器内置的 \`AudioContext\` 用粉红噪声滤波器就能实时合成无限不循环的自然音景，连外部 MP3 都不必加载。
- **全文检索、Markdown 解析与金句海报生成**？原生正则状态机与离屏 Canvas 绰绰有余。

:::callout 扩展实验：把整个博客装进口袋
在顶部的 **「写文章」** 工作台中，你可以随时点击「导出全站 JSON 备份」，把你的所有文章、批注与碎碎念完整打包带走。
:::`,
      sidenotes: {}
    }
  ],

  memos: [
    {
      id: "m1",
      date: "2026-12-28 21:40",
      mood: "🍵 煮茶",
      tags: ["手搓日常", "WebAudio"],
      likes: 18,
      text: "今晚用 Web Audio API 的双二阶低通滤波器调出了特别逼真的“隔窗夜雨声”，再叠一点随机脉冲模拟柴火噼啪声，戴上耳机写代码的幸福感直接拉满。"
    },
    {
      id: "m2",
      date: "2026-12-25 16:15",
      mood: "💡 顿悟",
      tags: ["排印美学"],
      likes: 27,
      text: "把正文字色从纯黑 #000 改成带暖棕底调的松烟墨色后，连续读完五千字眼睛居然一点都不酸。好的设计往往藏在用户说不出具体哪里变了、但就是觉得舒服的细节里。"
    },
    {
      id: "m3",
      date: "2026-12-19 00:52",
      mood: "🌙 夜读",
      tags: ["读书摘录", "软件哲学"],
      likes: 34,
      text: "重读 Christopher Alexander：真正有生命力的系统不是一次性蓝图规划出来的，而是像古老村落一样，在简单生成规则的反复修补中自然生长出来的。"
    },
    {
      id: "m4",
      date: "2026-12-10 11:08",
      mood: "🌿 散步",
      tags: ["西溪冬日"],
      likes: 22,
      text: "冬日清晨去西溪湿地走了五公里，枯荷倒映在水面上的几何线条简直像极了宋版书的版画刻线。回来立刻给博客加了一枚朱砂方印。"
    }
  ],

  guestbook: [
    {
      id: "g1",
      author: "苏木",
      stamp: "苏印",
      date: "2026-12-28",
      tone: "paper",
      message: "好久没在网上见到这么有纸墨温度的独立博客了！划词生成金句海报和右下角的雨声白噪音简直是神来之笔，已加入我的 RSS 订阅列表。"
    },
    {
      id: "g2",
      author: "程知行",
      stamp: "知行",
      date: "2026-12-27",
      tone: "sage",
      message: "物理弹簧那篇里的实时交互沙盒太好玩了，调成低阻尼高刚度之后粒子群像萤火虫一样炸开。手搓万岁！"
    },
    {
      id: "g3",
      author: "阿梨在写字",
      stamp: "阿梨",
      date: "2026-12-23",
      tone: "sepia",
      message: "深夜开着羊皮古卷主题 + 禅模式读完了《慢阅读》，窗外刚好也在下雨，一下子安静下来了。祝博主的数字花园枝繁叶茂 🌿"
    },
    {
      id: "g4",
      author: "Kaito",
      stamp: "海人",
      date: "2026-12-19",
      tone: "paper",
      message: "按 ⌘K 呼出命令面板的体验太丝滑了，居然还能在写文章工作台里直接新建带双向链接的笔记并实时出现在知识图谱上！"
    }
  ],

  friends: [
    { name: "松风书屋", url: "#friend-songfeng", avatar: "松", desc: "古典诗词排印与独立出版手记" },
    { name: "Bit & Mortar", url: "#friend-bitmortar", avatar: "B", desc: "本地优先软件、Rust 与图形学实验场" },
    { name: "山茶暗房", url: "#friend-camellia", avatar: "茶", desc: "银盐胶片摄影与城市漫步观察志" },
    { name: "造物工坊 Lab", url: "#friend-craftlab", avatar: "造", desc: "机械键盘客制化、电子墨水屏与硬件 DIY" },
    { name: "林间卡片盒", url: "#friend-zettelkasten", avatar: "林", desc: "认知科学、卢曼卡片盒与常青笔记实践" },
    { name: "潮汐电台", url: "#friend-tideradio", avatar: "汐", desc: "独立音乐评论、合成器音色设计与深夜播客" }
  ],

  comments: {
    "handcrafted-digital-study": [
      {
        id: "c1",
        author: "沈青禾",
        isOwner: false,
        date: "2026-12-27 10:24",
        likes: 14,
        text: "“平台只是百货大楼里租来的货架，手搓才是自己的庭院”——这句话太戳心了。看完立刻决定周末把吃灰三年的域名重新拾掇起来！",
        replies: [
          {
            id: "c1-r1",
            author: "林砚山",
            isOwner: true,
            date: "2026-12-27 12:05",
            text: "欢迎入坑！哪怕先从最简单的一个 index.html 写起，每次添一块砖都会特别有成就感，搭好了记得来留言板交换友链 :)"
          }
        ]
      },
      {
        id: "c2",
        author: "周牧",
        isOwner: false,
        date: "2026-12-28 09:12",
        likes: 9,
        text: "旁注系统（Tufte Sidenotes）在大屏上的阅读体验太赞了，不用滚到文章最底部看脚注再滚回来找位置，细节满分。"
      }
    ],
    "spring-physics-and-boids": [
      {
        id: "c3",
        author: "图形学小透明",
        isOwner: false,
        date: "2026-12-22 23:18",
        likes: 19,
        text: "文内直接点「运行」跑欧拉积分代码 + 下面实时拖拽弹簧粒子画布，这种可交互技术博客简直就是心中的理想形态！"
      }
    ]
  }
};
