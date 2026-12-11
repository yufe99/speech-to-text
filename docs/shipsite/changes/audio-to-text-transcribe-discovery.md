# /transcribe 音频转写工具页 — 仓库发现报告（Discovery）

- 任务：task_1f992423825d437b9d0b「审计转写工具与路由上下文」——只发现，不修改站点实现。
- 基准提交：2e2f4d344e0b71f8266b2a415ac51d727193ea24
- 仓库形态：README.md 声明为单文件静态工具站点（index.html、sitemap.xml、robots.txt），2026-12-06 自 yufe99/audio-tools 拆出独立仓库。
- 本报告全部结论均引用确切仓库路径；凡仓库中不存在的路由/能力，均已记录已检查位置与可验证结论，未假定页面位置。

## 1. 路由映射与页面源码入口

### 1.1 现有路由如何工作

- index.html 是单文件多视图站点：视图切换靠 hash 路由（`#home/#lecture/#interview/#podcast/#meeting/#pricing/#about/#privacy/#terms/#contact`），由 index.html 底部内联脚本的 `route()/showView()/navigate()`（`data-nav` 属性）驱动；无服务端路由、无 clean-URL 映射（无 _redirects/_headers/nginx 配置，20 个快照文件中均无此类文件）。
- pages/*.html 为独立静态页，URL 即文件路径：sitemap.xml 与各页 canonical 均使用 `https://speechtotext.biz/pages/<name>.html`（如 pages/audio.html、pages/realtime.html）。
- 部署：.github/workflows/preview.yml 末步 `npx wrangler@4 pages deploy .`（Cloudflare Pages，按文件原样部署）；仓库中不存在任何 clean-URL 重写机制。

### 1.2 三个关键路由的源码入口结论

| 路由 | 源码入口 | 结论 |
|---|---|---|
| /transcribe | — | 仓库中不存在。已检查：pages/*.html（14 个文件）、index.html、sitemap.xml（16 条 <loc>）、robots.txt、README.md、.github/workflows/*.yml，均无 transcribe。下一轮需新建。 |
| /youtube-transcript | — | 仓库中不存在。已检查：同上全部位置；sitemap.xml 无该条目，index.html 内链与 pages/*.html 导航/footer/related 均无该页链接。Change 摘要所称「线上 /youtube-transcript」无法在本快照验证，需向部署侧确认其真实来源。 |
| /tiktok-transcript | — | 同上，不存在；可验证结论与 youtube-transcript 一致。 |

（若线上确有其二，它们不由本仓库快照提供；「三页均链接到新页」的验收无法在本仓库内闭环——见 §7 阻塞项 B1。）

### 1.3 index.html 工具与 pages/audio.html 的关系

- index.html 内嵌完整转写工具（drop 区、模型选择、转写、进度条、导出按钮），是首页主工具；pages/audio.html 是独立的「Audio to text」内容页（hero + 指南 + related + footer），链接回 index.html 使用工具，本身不是工具页。

## 2. audio to text 关键词现状与自我竞争风险

### 2.1 当前以 audio to text 为主词的页面（证据）

- pages/audio.html：
  - `<title>Audio to Text — Transcribe Audio Free in Your Browser</title>`
  - meta description 以 `Audio to text in your browser: transcribe audio files — MP3, WAV, M4A, MP4 …` 开头
  - H1：`Turn audio into text, free, in your browser.`
  - 结论：pages/audio.html 现以 audio to text 为主词。Change 摘要「线上站点目前没有同需求页、不构成关键词自我竞争」与仓库证据不符。
- index.html：主词为 speech to text（`<title>Speech to Text — Free Browser Transcription</title>`；meta description 以 `Free speech to text transcription …` 开头）。其「Tools & guides」区块有 `<a href="pages/audio.html"><h3>Audio to text</h3>…` 链接文字，但该页主词不是 audio to text。
- 其余页面（realtime/export/word/google-docs/transcriber/shortcut/windows-11/mac/pricing/privacy/terms/refund/contact）：title 与 meta 主词均非 audio to text（如 realtime 为「Real-time Voice Typing」、word 为「Speech to Text in Word」）。

### 2.2 避免自我竞争的处理范围（下一轮必须执行）

若 /transcribe 以 audio to text 为主词上线，则必须同轮改写 pages/audio.html，使其不再以 audio to text 为主词。最小改写范围（仅三处 SEO 文案，结构与内链不动）：

1. pages/audio.html `<title>`：改为以「Transcribe Audio」开头（如 Transcribe Audio Files — MP3, WAV, M4A, Free in Your Browser）；
2. pages/audio.html meta description：首词改为 transcribe audio / speech to text；
3. pages/audio.html `<h1>`：改为不以「audio into text」打头的表述。

否则验收项「线上无其他页面以 audio to text 为主词」不成立。

## 3. 现有本地转写能力审计（MP3/M4A/WAV、进度、复制、导出、隐私）

### 3.1 能力所在与实现

- assets/speech-to-text/app.js 只是导航增强脚本（aria-current 标记；DOM 契约：header a.nl / footer a.fl / .related a），不含任何转写逻辑。
- 真正的本地转写引擎内联在 index.html 底部 `<script>`（IIFE）中：
  - 文件导入：drop 区 + `<input type="file" id="fileInput" accept="audio/*,video/*,.mp3,.mp4,.wav,.m4a,.webm,.mov,.ogg,.flac">`，setFile() 做类型校验；
  - 解码：decodeTo16k() 用 AudioContext.decodeAudioData → OfflineAudioContext 重采样 16kHz 单声道（MP3/WAV/M4A 在现代浏览器均可解码）；
  - 模型：loadLibrary() 从 jsdelivr/unpkg/npmmirror 三个 CDN 加载 @xenova/transformers@2.17.2；loadModel() 使用 Xenova/whisper-tiny.en / whisper-tiny / whisper-base.en，模型源 huggingface.co → hf-mirror.com 回退；
  - 转写与进度：transcribe() 按 30 秒分块，setStage() 显示「Transcribing… part x of y」与百分比进度条（pbar/pfill），模型下载亦有 progress_callback 进度；
  - 复制：copyBtn → navigator.clipboard.writeText；
  - 导出：TXT / SRT / VTT 三个 download()（Blob + a.download）；
  - 隐私：全程本地处理、无上传（页面文案与实现一致）。

### 3.2 覆盖结论与缺口

| 需求 | 覆盖 | 证据/缺口 |
|---|---|---|
| MP3/M4A/WAV 导入 | ✔ | index.html fileInput accept + setFile() 类型校验 |
| 本地转写 | ✔ | index.html 内联 transcribe()（Transformers.js + Whisper） |
| 进度显示 | ✔ | setStage()/pbar：分块百分比 + 模型下载进度 |
| 复制结果 | ✔ | copyBtn → clipboard |
| 导出结果 | ✔ | dlTxt/dlSrt/dlVtt → download() |
| 隐私说明 | ✔ | index.html hero-privacy、pages/privacy.html；实现无上传 |

缺口 G1（关键）：引擎与 index.html 的 DOM ID 强耦合（drop/fileInput/transcribeBtn/status/segments/player 等约 30 个 ID），未模块化，新页无法直接引用。下一轮两条路线：

- 路线 A（推荐）：将内联脚本抽取为 assets/speech-to-text/transcribe.js（约定相同容器/ID），index.html 与新页共用；改动 index.html + 新增 1 个 assets 文件；
- 路线 B：新页 pages/transcribe.html 内联复制同一脚本（零共享但双份维护，模型/库 URL 重复）。

缺口 G2：assets/speech-to-text/styles.css 被所有 pages/*.html 以 `../assets/speech-to-text/styles.css` 引用，但其内容不在本次已加载快照内；新页复用样式前需先读取该文件确认可用类名（.hero/.prose/.related/.btn 等）。

依赖清单（仓库无 package.json/lockfile，无 npm 依赖）：Transformers.js 2.17.2（CDN 三镜像）、Whisper tiny/base 模型（Hugging Face CDN + hf-mirror 回退）、Web Audio API、Blob/clipboard API。

## 4. 可复用内链位置（下一轮接入点）

index.html（新页链接用 `href="pages/transcribe.html"`，三处）：

1. header Tools 导航：`<a class="nl" href="pages/audio.html">Audio</a>` 一带；
2. 「Tools & guides」.scen 区块：`<a href="pages/audio.html">…` 一带；
3. footer Tools 列：`<a class="fl" href="pages/audio.html">Audio to text</a>` 一带。

pages/*.html（姐妹页接入点，相对 href 如 `href="transcribe.html"`，四处）：

1. header nav a.nl 工具列；2. hero-actions 次按钮；3. .related「Related pages」列表；4. footer .fl 列。

CI 强制关系（preview.yml「Check cross-links」）：每个 pages/*.html 必须含指向 index.html 的链接，且 index.html 必须含指向每个 pages/*.html 的链接——新增 pages/transcribe.html 时 index.html 必须同步加链接，否则 CI 失败。

## 5. sitemap 与 robots 现状、lastmod 策略

- sitemap.xml：16 条 <loc>（首页 + 15 个 /pages/*.html），lastmod 均为 2026-11-29；无 /transcribe 条目。
- robots.txt：`Sitemap: https://speechtotext.biz/sitemap.xml`、`Allow: /` —— 无需改动，验收「robots.txt 正常可访问」已满足。
- lastmod 策略：新条目 lastmod 必须为内容实际更新日期（发布当日），不得沿用 2026-11-29；其余条目仅在内容实际变化时才更新 lastmod。
- CI 解析约束（preview.yml「Check sitemap and robots addresses」）：每个 <loc> 必须解析为文件或目录 index.html。用 `https://speechtotext.biz/pages/transcribe.html` 直接通过；若坚持根级 clean URL `https://speechtotext.biz/transcribe`，则需仓库根 `transcribe/index.html`（`${path}index.html` 检查可通过）。

## 6. CI 约束汇总（.github/workflows/preview.yml）

- 「Check required site files」：只校验列出的既有文件存在，新增文件不破坏该步；
- 「Check internal links」：所有 href 必须解析为真实文件——新页内链必须指向真实文件；
- 「Check cross-links」：index.html ↔ pages/*.html 双向链接强制（见 §4）；
- 「Check sitemap and robots addresses」：<loc> 必须可解析（见 §5）；
- .github/workflows/shipsite-check.yml 为外部构建检查（下载 sealed source 构建，不写本仓库）。

结论：新增 pages/transcribe.html 时，index.html 与 sitemap.xml 必须同轮修改。

## 7. 下一轮精确文件清单、建议 claims 与阻塞项

### 7.1 建议写入文件（下一轮 claims 建议）

| 文件 | 动作 | 理由 |
|---|---|---|
| pages/transcribe.html | 新建 | /transcribe 工具页：title/meta/H1 以 audio to text 为主词，首段自然出现 audio to text / transcribe audio；含真实工具流程（导入 MP3/M4A/WAV、本地转写、进度、复制与导出）+ 支持格式、隐私说明、FAQ 真实内容 |
| index.html | 修改 | §4 三处新增指向新页的内链；路线 A 时改为引用抽取后的共享脚本 |
| pages/audio.html | 修改 | 按 §2.2 改写 title/meta/H1，消除关键词自我竞争 |
| sitemap.xml | 修改 | 新增 `<loc>https://speechtotext.biz/pages/transcribe.html</loc>`，lastmod=内容实际更新日期 |
| assets/speech-to-text/transcribe.js | 新建（路线 A） | 抽取 index.html 内联引擎，供首页与新页共用 |

（可选）仓库根 transcribe/index.html：仅当坚持 clean URL /transcribe 时使用；默认建议 pages/transcribe.html，与全站 /pages/*.html 约定及 sitemap/canonical 模式一致。
不需要改动：robots.txt、.github/workflows/*.yml、README.md。

### 7.2 依赖关系

- pages/transcribe.html ← index.html（内链 + 共享脚本，路线 A）；
- sitemap.xml ← pages/transcribe.html（条目必须在文件存在后新增）；
- pages/audio.html 改写与 pages/transcribe.html 上线必须同轮完成（关键词互斥，否则自我竞争验收失败）。

### 7.3 阻塞项

- B1（高）：/youtube-transcript 与 /tiktok-transcript 在本仓库无源码（已检查 pages/*.html、index.html、sitemap.xml、robots.txt、README.md、两个 workflow；可验证结论：不存在）。Change 的「首页、/youtube-transcript、/tiktok-transcript 三页均链接到新页」无法在本仓库闭环；需确认线上两页来源（部署侧规则或其他仓库），否则下一轮只能落实 index.html + 仓库内现有姐妹页（realtime/audio/export 等）的内链，并向老板如实报告差异。
- B2（高）：关键词自我竞争（§2）——不同步改写 pages/audio.html，验收「线上无其他页面以 audio to text 为主词」必然失败。
- B3（中）：转写引擎未模块化（§3.2 G1）——不抽取脚本则新页要么复制内联脚本（双份维护风险），要么仅链接回首页工具（不满足「页面为真实工具页」验收）。
- B4（低）：clean URL /transcribe 与 /pages/*.html 路径约定冲突，且仓库无重写机制（§1.1）——需决策：pages/transcribe.html（推荐，零部署风险）或根级 transcribe/index.html。

## 8. 本轮结论

仓库为纯静态站点，路由即文件路径；/transcribe 需新建 pages/transcribe.html；本地转写能力（MP3/M4A/WAV、进度、复制、TXT/SRT/VTT 导出、隐私）完整但内联在 index.html，需抽取为共享脚本；pages/audio.html 已占用 audio to text 主词，必须同轮改写以避免自我竞争；sitemap 加条目且 lastmod 用实际更新日期；robots.txt 无需改动；/youtube-transcript、/tiktok-transcript 无源码，是三页内链验收的主要未决风险。
