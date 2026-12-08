# CI 验收与首版矩阵证据

- Task: task_583c96ca68b24cc0ad52（CI 与首版矩阵验收）
- 基准提交: 16926e187f05ce788728391c9e468eacaf57acea
- 性质: 源码侧可复查证据。仓库 CI、验收矩阵审计、preview 工作流合规审计与 Cloudflare 预览部署由运行时执行并记录结果，本文件不代为声明其通过。

## 1. 必需文件存在性（15/15）

| 文件 | 状态 |
| --- | --- |
| index.html | 存在 |
| sitemap.xml | 存在 |
| robots.txt | 存在 |
| assets/speech-to-text/styles.css | 存在 |
| assets/speech-to-text/app.js | 存在 |
| pages/realtime.html | 存在 |
| pages/audio.html | 存在 |
| pages/export.html | 存在 |
| pages/privacy.html | 存在 |
| pages/pricing.html | 存在 |
| pages/word.html | 存在 |
| pages/google-docs.html | 存在 |
| pages/shortcut.html | 存在 |
| pages/windows-11.html | 存在 |
| pages/mac.html | 存在 |

preview.yml 的 "Check required site files" 步骤按同一清单逐一校验，源码侧全部命中。

## 2. preview.yml 合规性

`.github/workflows/preview.yml` 的 `build-and-deploy` 作业步骤依次为：

1. Check out the site（actions/checkout@v4）
2. Set up Node（actions/setup-node@v4，Node 22）
3. Check required site files（bash 存在性校验）
4. Check internal links（相对链接解析校验）
5. Check cross-links between pages（页面↔首页互链校验）
6. Check sitemap and robots addresses（sitemap/robots 地址解析校验）
7. Deploy the preview to Cloudflare（wrangler pages deploy，branch=preview）

- 不含 `configure-pages`、`upload-pages-artifact`、`deploy-pages` 步骤；全文检索无 Pages 相关 action。
- 作业级 `permissions: contents: read`，未授予 `pages: write`。
- 工作流头注释明确：本预览只经 Cloudflare 发布，从不创建、配置或部署 GitHub Pages 站点。

## 3. 交叉链接

- 每个 `pages/*.html` 均含指向首页的链接（品牌 `../index.html`、hero 按钮 `../index.html`、related 区块 `../index.html`），满足 preview.yml 的 back-to-home 检查。
- `index.html` 对全部十个页面均有 `href="pages/<name>.html"`（导航、"Tools & guides" 区块与页脚），满足 preview.yml 的 home-to-page 检查。
- 页面样式统一引用 `../assets/speech-to-text/styles.css`，相对路径解析正常；页内链接（realtime/audio/export/word/google-docs/shortcut/windows-11/mac/privacy/pricing 相互引用）全部指向存在的文件。
- 每个场景页的 "Related pages" 区块列出首页与全部工具/场景页，场景页与主工具页互相链接成立。

## 4. sitemap.xml 与 robots.txt

- robots.txt: `Sitemap: https://speechtotext.biz/sitemap.xml`，并 `Allow: /`。
- sitemap.xml 含 11 个 `<loc>`：首页 `https://speechtotext.biz/` 与十个 `https://speechtotext.biz/pages/<name>.html`。
- 地址解析：`/` 命中 index.html；`/pages/*.html` 逐一命中对应页面文件，无失效条目。

## 5. 关键词落位（《增长计划》v2）

- 主词 speech to text：index.html `<title>Speech to Text — Free Browser Transcription</title>`、meta description、页首 h1 与品牌名；十个页面 title/canonical/description 均含 "Speech to Text" 站点名。
- 次级 audio to text：pages/audio.html 标题 "Audio to Text — Transcribe Audio Free in Your Browser" 与 description；index "Tools & guides" 区块 "Audio to text" 条目。
- 次级 voice to text：pages/realtime.html description "Voice to text in your browser"。
- 次级 transcribe audio：pages/audio.html description "transcribe audio files — MP3, WAV, M4A, MP4"。
- 次级 voice typing：pages/realtime.html、pages/shortcut.html、pages/windows-11.html、pages/mac.html 的标题与正文。
- 场景长尾页：pages/word.html（Word）、pages/google-docs.html（Google Docs）、pages/shortcut.html（快捷键）、pages/windows-11.html（Windows 11）、pages/mac.html（Mac），各自 title/description/正文覆盖对应场景词。

## 6. 运行时检查（不由此文件声明结果）

- repository CI check：`.github/workflows/shipsite-check.yml`（ShipSite build check）
- acceptance matrix audit（首页与十页、styles.css、app.js、sitemap.xml、robots.txt、交叉链接、关键词）
- preview workflow compliance audit（preview.yml 不含 Pages 步骤且 build-and-deploy 可成功完成）
- Cloudflare 预览部署与预览地址可访问性

以上四项由确定性运行时在本提交上执行并记录证据。
