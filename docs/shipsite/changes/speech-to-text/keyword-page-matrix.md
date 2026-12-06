# Speech to Text 关键词与逐页内容合同

## 1. 关键词合同

### 主词

- `speech to text`：站点主词，用于首页、三个工具页和主要导航锚文本。

### 指定次级词

- `audio to text`：音频文件转写页及音频工作流。
- `voice to text`：实时听写页及语音输入场景。
- `transcribe audio`：音频文件转写流程。
- `voice typing`：快捷键与桌面语音输入场景。

### 长尾场景词

- `speech to text in word`
- `speech to text google docs`
- `speech to text shortcut`
- `speech to text windows 11`
- `speech to text for mac`

长尾页按“工具 + 使用场景 + 用户意图”拆分，不把产品名或功能说明单独扩展成新页面。

### 排除合同

- 不创建竞品比较页。
- 不收录与输入转录方向相反的意图词。
- 不收录仅用于查询概念释义的词组。
- 不使用无法由现有证据支持的绝对化比较表述。
- 付费层只列出方案与能力方向，具体价格统一标记为“待定价环节确认”。

## 2. 页面矩阵总览

| 页面类型 | 唯一 slug | 主目标词 | 页面角色 | 主 CTA | 主工具链接 |
| --- | --- | --- | --- | --- | --- |
| 首页 | `/` | speech to text | 价值主张、工具分流、场景入口 | Start dictating | `/live-dictation/` |
| 实时听写 | `/live-dictation/` | voice to text | 主工具页；实时语音转文字 | Start dictating | `/live-dictation/` |
| 音频文件转写 | `/audio-transcription/` | audio to text | 文件导入、进度与转写结果 | Transcribe an audio file | `/audio-transcription/` |
| 导出 | `/export/` | speech to text export | 导出格式与使用场景说明 | Export a transcript | `/live-dictation/` |
| 隐私 | `/privacy/` | speech to text privacy | 本地处理与数据边界 | Try speech to text | `/live-dictation/` |
| 定价 | `/pricing/` | speech to text pricing | 免费层与待定价付费层 | Start for free | `/live-dictation/` |
| Word 场景 | `/speech-to-text-in-word/` | speech to text in word | Word 内语音输入工作流 | Dictate in Word | `/live-dictation/` |
| Google Docs 场景 | `/speech-to-text-google-docs/` | speech to text google docs | Google Docs 草稿工作流 | Dictate in Google Docs | `/live-dictation/` |
| 快捷键场景 | `/speech-to-text-shortcut/` | speech to text shortcut | 快捷启动与粘贴流程 | Open the dictation tool | `/live-dictation/` |
| Windows 11 场景 | `/speech-to-text-windows-11/` | speech to text windows 11 | Windows 11 语音输入工作流 | Dictate on Windows 11 | `/live-dictation/` |
| Mac 场景 | `/speech-to-text-for-mac/` | speech to text for mac | macOS 语音输入工作流 | Dictate on Mac | `/live-dictation/` |

## 3. 逐页内容合同

### 3.1 首页

- **Slug：** `/`
- **Title：** Speech to Text Online — Free Browser Dictation & Transcription
- **Description：** Use speech to text online for live dictation or audio file transcription. Start in your browser without registration, keep audio on your device, and export TXT, DOCX, or SRT.
- **H1：** Speech to Text That Stays on Your Device
- **首段目标词：** `speech to text`
- **首段：** Speech to text turns live speech or an audio file into editable text. Open the page, allow microphone access when needed, and start without creating an account; your audio stays on your device.
- **首屏信息：** “打开网页就说话、不用注册、音频不出设备”需在首屏以一句自然英文表达：“Open the page and start talking—no registration, and your audio stays on your device.”
- **首屏 CTA：** `Start dictating` → `/live-dictation/`
- **次级 CTA：** `Transcribe an audio file` → `/audio-transcription/`
- **页面模块：** 主词价值说明；实时听写与音频转写双入口；本地处理与注册说明；TXT / DOCX / SRT 导出入口；定价入口；五个场景页入口；隐私入口。
- **出站内链：** `/live-dictation/`、`/audio-transcription/`、`/export/`、`/privacy/`、`/pricing/`、五个场景页。

### 3.2 实时听写

- **Slug：** `/live-dictation/`
- **Title：** Live Voice to Text Dictation — No Sign-Up Required
- **Description：** Live voice to text dictation in your browser. Start without registration, see words appear as you speak, copy the result in one click, and keep audio on your device.
- **H1：** Live Voice to Text Dictation in Your Browser
- **首段目标词：** `voice to text`
- **首段：** Voice to text turns what you say into editable text as you speak. Open this page, start the microphone, and read the transcript beside you without creating an account.
- **首屏 CTA：** `Start dictating`
- **页面模块：** 打开即用说明；麦克风权限提示；实时文字区；开始、暂停、停止与清空控制；`Copy transcript` 一键复制；错误与权限恢复说明。
- **状态要求：** 未开始时显示可操作的开始按钮；录音中逐段追加文字；停止后保留结果并可复制；权限被拒绝时显示浏览器设置指引。
- **出站内链：** `/`、`/audio-transcription/`、`/export/`、`/privacy/`、五个场景页。

### 3.3 音频文件转写

- **Slug：** `/audio-transcription/`
- **Title：** Audio to Text — Transcribe MP3, M4A & WAV Files Locally
- **Description：** Transcribe audio with audio to text. Import an MP3, M4A, or WAV file, see processing progress, edit the result, and export it without uploading the recording.
- **H1：** Transcribe Audio Files with Audio to Text
- **首段目标词：** `audio to text`
- **首段：** Audio to text converts an imported recording into editable, time-aware text. Choose an MP3, M4A, or WAV file and transcribe audio while the file remains on your device.
- **首屏 CTA：** `Choose an audio file`
- **页面模块：** MP3 / M4A / WAV 文件选择；拖放区；文件名、大小和时长；`Reading file`、`Preparing model`、`Transcribing`、`Complete` 处理阶段；百分比或阶段进度；可编辑结果。
- **状态要求：** 导入后显示文件信息；处理期间持续显示可见进度；完成后显示文本并提供复制和导出操作；失败时保留文件并给出重试入口。
- **出站内链：** `/`、`/live-dictation/`、`/export/`、`/privacy/`、五个场景页。

### 3.4 导出

- **Slug：** `/export/`
- **Title：** Export Speech to Text as TXT, DOCX & SRT Files
- **Description:** Export speech to text transcripts as TXT, DOCX, or SRT. Learn which format fits notes, documents, subtitles, captions, and time-coded video workflows.
- **H1：** Export Your Speech to Text Transcript
- **首段目标词：** `speech to text export`
- **首段：** Speech to text export gives you the same transcript in formats for plain notes, editable documents, and timed subtitles. Generate the result on your device and download only the format you need.
- **首屏 CTA：** `Export a transcript` → `/live-dictation/`
- **格式合同：**
  - `TXT`：纯文本，适合搜索、归档和粘贴到任意文档。
  - `DOCX`：可编辑文档，适合审阅、批注和继续排版。
  - `SRT`：带时间码字幕，适合视频、课程和演示。
- **页面模块：** 三种格式卡；格式选择说明；“先转写、后选择格式”三步流程；格式注意事项；下载按钮的可用状态。
- **出站内链：** `/`、`/live-dictation/`、`/audio-transcription/`、`/privacy/`、`/pricing/`。

### 3.5 隐私

- **Slug：** `/privacy/`
- **Title：** Speech to Text Privacy — Audio Stays on Your Device
- **Description:** Learn how speech to text privacy works: your audio is processed in your browser, is not uploaded, and does not leave your device during transcription or export.
- **H1：** Your Speech to Text Audio Stays on Your Device
- **首段目标词：** `speech to text privacy`
- **首段：** Speech to text privacy is built into the workflow: the browser reads the recording locally, performs transcription on the device, and does not upload the audio.
- **首屏 CTA：** `Try speech to text` → `/live-dictation/`
- **必须明确的信息：** 音频不上传、不出设备；模型资源与用户音频分开说明；录音和文字仅在当前浏览器会话中处理；页面访问日志与录音内容分开说明；用户仅处理有权录音和转写的内容。
- **页面模块：** 音频流向说明；页面请求日志说明；浏览器缓存与内存说明；用户责任；隐私联系入口。
- **出站内链：** `/`、`/live-dictation/`、`/audio-transcription/`、`/export/`。

### 3.6 定价

- **Slug：** `/pricing/`
- **Title：** Speech to Text Pricing — Free Plan from $0
- **Description:** Speech to text pricing starts with a $0 free plan. Pro and Studio paid tiers are listed, while final prices remain to be confirmed during the pricing phase.
- **H1：** Speech to Text Pricing Starts at $0
- **首段目标词：** `speech to text pricing`
- **首段：** Speech to text pricing starts at $0 for browser-based transcription without registration. Paid tiers are shown below, while their final prices remain to be confirmed during the pricing phase.
- **首屏 CTA：** `Start for free` → `/live-dictation/`
- **层级合同：**
  - **Free：** `$0`；无需注册；浏览器内实时听写；音频文件转写；TXT、DOCX、SRT 导出；基础使用限制在发布前由产品能力确认。
  - **Pro：** 付费层；具体价格待定价环节确认；规划能力包括更大文件额度、更多导出与批量处理。
  - **Studio：** 付费层；具体价格待定价环节确认；规划能力包括团队席位、团队工作流与接口能力。
- **价格展示规则：** 页面只对 Free 显示 `$0`；Pro 与 Studio 显示 `Price to be confirmed`，不得预填金额。
- **出站内链：** `/`、`/live-dictation/`、`/audio-transcription/`、`/export/`。

### 3.7 Word 场景

- **Slug：** `/speech-to-text-in-word/`
- **Title：** Speech to Text in Word — Dictate Notes and Drafts
- **Description:** Learn a speech to text in Word workflow for dictating notes, drafts, and comments, then copy the browser transcript into your document.
- **H1：** Speech to Text in Word for Notes and Drafts
- **首段目标词：** `speech to text in word`
- **首段：** Speech to text in Word gives writers a practical way to turn spoken ideas into draft text. Dictate in the browser, review the result, and place it in a Word document.
- **首屏 CTA：** `Dictate in Word` → `/live-dictation/`
- **操作步骤（4 步）：**
  1. Open a new or existing Word document and place the cursor where the text should appear.
  2. Open the live dictation tool in another tab and allow microphone access.
  3. Speak the note or draft, pause when punctuation is needed, and review the live text.
  4. Copy the transcript into Word, then check names, numbers, and formatting.
- **常见问题：**
  - **Q: Can I dictate directly inside the Word document?** A: The workflow uses the browser tool and a copy action so the recording remains on the device; native Word dictation is a separate operating-system feature.
  - **Q: How do I keep the punctuation clear?** A: Pause briefly between sentences and add punctuation in the transcript before copying it into Word.
- **出站内链：** `/` 与 `/live-dictation/`；可补充 `/export/`。

### 3.8 Google Docs 场景

- **Slug：** `/speech-to-text-google-docs/`
- **Title:** Speech to Text Google Docs — Create a Draft by Voice
- **Description:** Use speech to text Google Docs workflow to turn spoken notes into an editable document, review the transcript, and paste it into your draft.
- **H1:** Speech to Text Google Docs Workflow for Voice Drafts
- **首段目标词:** `speech to text google docs`
- **首段:** Speech to text Google Docs workflow helps writers create a draft from spoken notes. Dictate in the browser, check the result, and paste the transcript into the document.
- **首屏 CTA:** `Dictate in Google Docs` → `/live-dictation/`
- **操作步骤（4 步）：**
  1. Open the Google Docs file where the draft belongs and place the cursor at the starting point.
  2. Open the live dictation tool and allow microphone access.
  3. Speak the outline or paragraph while watching the text appear in the browser.
  4. Copy the reviewed transcript into Google Docs and apply the document styles.
- **常见问题:**
  - **Q: Does the recording go to Google Docs?** A: The browser transcription workflow does not send the recording to Google Docs; the reviewed text is copied only when the user chooses to paste it.
  - **Q: Can I edit before pasting?** A: Yes. Correct names, numbers, and sentence breaks in the browser transcript before copying it.
- **出站内链:** `/` 与 `/live-dictation/`；可补充 `/export/`。

### 3.9 快捷键场景

- **Slug:** `/speech-to-text-shortcut/`
- **Title:** Speech to Text Shortcut for Faster Browser Dictation
- **Description:** Set up a speech to text shortcut workflow for opening dictation, starting with a keyboard action, reviewing text, and pasting it into the current app.
- **H1:** Speech to Text Shortcut for Quick Voice Typing
- **首段目标词:** `speech to text shortcut`
- **首段:** Speech to text shortcut workflows put voice typing one keyboard action away. Open the live tool, begin dictation with the control you use, and return to your draft with the text ready to copy.
- **首屏 CTA:** `Open the dictation tool` → `/live-dictation/`
- **操作步骤（4 步）：**
  1. Open the live dictation page and keep it in a convenient browser tab or window.
  2. Use the browser or operating-system shortcut assigned for that tab to return to it quickly.
  3. Start dictation with the page control, speak, and stop when the passage is complete.
  4. Copy the transcript and paste it into the document or field where you were working.
- **常见问题:**
  - **Q: Which shortcut should I use?** A: Choose a browser or system shortcut that does not conflict with your current keyboard shortcuts; the service works through the same page controls.
  - **Q: Can I dictate into a form field directly?** A: Use the copy-and-paste flow so the audio remains in the browser and the reviewed text enters only the field you choose.
- **出站内链:** `/` 与 `/live-dictation/`；可补充 `/privacy/`。

### 3.10 Windows 11 场景

- **Slug:** `/speech-to-text-windows-11/`
- **Title:** Speech to Text on Windows 11 — Browser Dictation Guide
- **Description:** Speech to text Windows 11 guide for recording spoken notes in a browser, reviewing the transcript, and exporting it from your PC.
- **H1:** Speech to Text on Windows 11
- **首段目标词:** `speech to text windows 11`
- **首段:** Speech to text Windows 11 workflows let PC users capture spoken notes in a browser and keep the recording on the computer. Dictate, review, and export without creating an account.
- **首屏 CTA:** `Dictate on Windows 11` → `/live-dictation/`
- **操作步骤（4 步）：**
  1. Open the live dictation page in Edge, Chrome, or another supported browser.
  2. Allow microphone access when the browser asks, and use a headset for clearer dictation.
  3. Start speaking, pause between sections, and stop when the live transcript is complete.
  4. Review the text and export TXT or DOCX for later editing.
- **常见问题:**
  - **Q: Does Windows 11 receive the audio?** A: The browser-based workflow processes audio on the PC; it does not upload the recording to a transcription service.
  - **Q: What if the browser cannot access the microphone?** A: Check the browser site permission and Windows privacy settings for microphone access, then reload the page.
- **出站内链:** `/` 与 `/live-dictation/`；可补充 `/export/`。

### 3.11 Mac 场景

- **Slug：** `/speech-to-text-for-mac/`
- **Title：** Speech to Text for Mac — Dictate Notes in Your Browser
- **Description:** Speech to text for Mac guide for browser dictation, editing a transcript, and exporting notes without registering or uploading the recording.
- **H1:** Speech to Text for Mac
- **首段目标词：** `speech to text for mac`
- **首段：** Speech to text for Mac gives Mac users a browser-based way to turn spoken notes into editable text. Open the page, allow microphone access, and dictate while the recording stays on the computer.
- **首屏 CTA：** `Dictate on Mac` → `/live-dictation/`
- **操作步骤（4 步）：**
  1. Open the live dictation page in Safari, Chrome, or another supported browser.
  2. Grant microphone permission when prompted and place the Mac near the speaker.
  3. Start dictation, speak in short sections, and review the live transcript.
  4. Copy the result or export TXT, DOCX, or SRT according to the next task.
- **常见问题：**
  - **Q: Which Mac browsers are supported?** A: Use a current browser with microphone and modern file-download support; the page can report permission or compatibility issues clearly.
  - **Q: Can I use an external microphone?** A: Yes. Select the microphone in the operating system or browser settings before starting the live dictation.
- **出站内链：** `/` 与 `/live-dictation/`；可补充 `/export/`。

## 4. 双向内链规则

1. 首页必须链接 `/live-dictation/`、`/audio-transcription/`、`/export/`、`/privacy/`、`/pricing/` 和五个场景页。
2. `/live-dictation/` 作为主工具页，必须在可见导航或正文模块中链接首页、音频转写页、导出页、隐私页和五个场景页。
3. 每个场景页的首屏或正文必须同时链接 `/` 与 `/live-dictation/`；锚文本分别使用 `Speech to Text` 与 `Start dictating`，避免全部使用同一锚文本。
4. `/audio-transcription/` 必须链接 `/live-dictation/`，使文件用户可以切换到实时听写；实时听写页必须链接 `/audio-transcription/`，形成工具间闭环。
5. `/export/`、`/privacy/` 和 `/pricing/` 必须链接 `/live-dictation/`；首页必须链接这三页。
6. 场景页之间不设置机械的链轮；可通过正文中的相关场景链接，但不得替换回到主工具页的链接。

## 5. Sitemap 合同

实现阶段生成的 `sitemap.xml` 必须且只能列出以下 11 个页面，URL 使用站点规范域名 `https://speechtotext.biz` 与本矩阵 slug：

1. `https://speechtotext.biz/`
2. `https://speechtotext.biz/live-dictation/`
3. `https://speechtotext.biz/audio-transcription/`
4. `https://speechtotext.biz/export/`
5. `https://speechtotext.biz/privacy/`
6. `https://speechtotext.biz/pricing/`
7. `https://speechtotext.biz/speech-to-text-in-word/`
8. `https://speechtotext.biz/speech-to-text-google-docs/`
9. `https://speechtotext.biz/speech-to-text-shortcut/`
10. `https://speechtotext.biz/speech-to-text-windows-11/`
11. `https://speechtotext.biz/speech-to-text-for-mac/`

新增页面时，`sitemap.xml` 必须与实际可访问页面同步；删除页面时必须同步移除 URL。

## 6. 确定性审阅清单

- 11 个 slug 唯一，且与上表完全一致。
- 11 个 title 唯一，11 个 description 唯一。
- 5 个场景页均含目标词、唯一 H1、首段目标词、4 步操作和 2 个常见问题。
- 首页含主词、首屏注册与本地处理承诺、实时听写 CTA。
- 实时听写页含实时文字与一键复制合同。
- 音频转写页含 MP3、M4A、WAV 与处理进度合同。
- 导出页含 TXT、DOCX、SRT。
- 隐私页明确音频不上传、不出设备。
- 定价页的 Free 显示 `$0`；Pro、Studio 标为付费层且价格待定价环节确认。
- 每个场景页链回 `/` 与 `/live-dictation/`；首页和主工具页链回五个场景页。
- 不创建竞品比较页，不引入排除合同中的意图词，不使用未经证据支持的绝对化比较表述。
