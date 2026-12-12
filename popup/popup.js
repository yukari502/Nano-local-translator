// Popup — Control Panel & Select-to-Translate TTS Controls

const LANGUAGES = [
  ['ar', 'Arabic'], ['bg', 'Bulgarian'], ['bn', 'Bengali'], ['cs', 'Czech'],
  ['da', 'Danish'], ['de', 'German'], ['el', 'Greek'], ['en', 'English'],
  ['es', 'Spanish'], ['fi', 'Finnish'], ['fr', 'French'], ['hi', 'Hindi'],
  ['hr', 'Croatian'], ['hu', 'Hungarian'], ['id', 'Indonesian'], ['it', 'Italian'],
  ['iw', 'Hebrew'], ['ja', 'Japanese'], ['kn', 'Kannada'], ['ko', 'Korean'],
  ['lt', 'Lithuanian'], ['mr', 'Marathi'], ['nl', 'Dutch'], ['no', 'Norwegian'],
  ['pl', 'Polish'], ['pt', 'Portuguese'], ['ro', 'Romanian'], ['ru', 'Russian'],
  ['sk', 'Slovak'], ['sl', 'Slovenian'], ['sv', 'Swedish'], ['ta', 'Tamil'],
  ['te', 'Telugu'], ['th', 'Thai'], ['tr', 'Turkish'], ['uk', 'Ukrainian'],
  ['vi', 'Vietnamese'], ['zh', 'Chinese (Simplified)'], ['zh-Hant', 'Chinese (Traditional)']
];

const I18N = {
  en: {
    appTitle: "Nano local translator",
    autoDetect: "Auto Detect",
    tabTranslate: "Translate", backBtn: "Back",
    sourceLang: "Source Language", targetLang: "Target Language", displayMode: "Display Mode",
    translateOnly: "Translate Only", bilingual: "Bilingual",
    translateBtn: "Translate Page", restoreBtn: "Restore Original", manualTranslateBtn: "Text Input Translator",
    translatingBtn: "Translating...", reTranslateBtn: "Re-translate", statusTranslating: "Translating...", statusActive: "Active (Scroll to translate)", statusReady: "Ready",
    s2tTrigger: "Trigger Mode", s2tTriggerBubble: "Show Bubble", s2tTriggerAlt: "Alt + Select", s2tTriggerCtrl: "Ctrl/Cmd + Select", s2tTriggerDirect: "Direct Translate",
    showReaderCapsule: "Floating Reader Capsule", memoryCacheLabel: "In-Memory Session Cache", memoryCacheTooltip: "Caches translations in memory for the current session only (up to 1000 items, never saved to disk).", excludedDomains: "Excluded Domains (One per line)", modelDownloading: "Downloading Model",
    pageStatus: "Page status:", translatedNodes: "Translated:",
    uiLang: "UI Language", saveSettings: "Save Settings",
    supportDev: "If you find this project helpful, you can Buy Me a Coffee.", buyCoffee: "Buy me a coffee ☕",
    shortcutTip: "Shortcut: Alt+T (Mac: ⌥+T) to toggle.", shortcutChange: "To change, visit",
    selectToTranslateTitle: "Select/Hover Translation", selectToTranslateLabel: "Status",
    s2tTranslate: "Select Translation", hoverTranslate: "Hover Translation", youtubeDualSubs: "YouTube Dual Subs", s2tSpeak: "Speak Aloud (TTS)",
    optionalFeaturesTitle: "Optional Features", ocrTranslateTitle: "Screenshot Translate (Alt+S)", ocrDownloadInfo: "Requires downloading models (~15MB) on first use", closeAllOcrBtn: "Close All Popups", ocrAutoClose: "Auto-close (s)", ocrSetupTip: "OCR requires local binaries (~4.8MB). Run node scripts/download_ocr_libs.js if not installed.",
    youtubeSettingsTitle: "YouTube dual subs settings", ytSubColorMode: "Color Mode", ytSubColorCustom: "Custom", ytSubColorInherit: "Original", ytSubColor: "Custom Color", ytSubOpacity: "Opacity", ytSubPosition: "Position (Translation)", ytSubBelow: "Below Original", ytSubAbove: "Above Original",
    statusOff: "Off", statusOn: "On", shortcutSettings: "Shortcuts",
    fullPageShortcut: "Full Page Translation", editShortcuts: "Edit (Alt+T)",
    translationSettings: "Translation Settings",
    pluginSettings: "Plugin Settings", uiLanguage: "UI Language",
    saveSettingsBtn: "Save Settings",
    openSourceNotice: "This is an open-source project.",
    welcomeTitle: "Welcome!",
    welcomeP1: "This is an open-source, fast translator based on Chrome Built-in AI.",
    welcomeP2: "All translations are processed locally on your device for complete privacy.",
    welcomeImportant: "Important:",
    welcomeP3: "First-time use requires downloading translation packs. The first translation may be slightly slow.",
    welcomeNeverShow: "Close & Never Show Again",
    welcomeClose: "Close",
    ttsSettings: "TTS Settings", ttsVoice: "Voice", ttsRate: "Speed", ttsPitch: "Pitch", ttsVolume: "Volume",
    engineSettings: "Translation Engine",
    engineHintTooltip: "Recommended: Local models (e.g. Ollama, LM Studio) for 100% on-device privacy. External cloud providers are also supported.",
    engineChromeTitle: "Chrome Built-in AI",
    badgeBuiltin: "Default",
    engineChromeDesc: "Gemini Nano (100% local, zero-config, fast)",
    engineCustomTitle: "Custom LLM",
    badgeOpenAI: "OpenAI Spec",
    engineCustomDesc: "Ollama, LM Studio or Cloud API (Fallback)",
    customApiUrl: "API Base URL",
    customModel: "Model Name",
    customApiKey: "API Key (Optional for Local)",
    testConnectionBtn: "⚡ Test Connection",
    perfTitle: "Throughput & Concurrency Settings",
    customConcurrency: "Concurrent Requests",
    concurrencyHint: "Number of simultaneous API requests. Lower values save GPU memory.",
    customChunkSize: "Batch Context Limit (Items / Request)",
    chunkSizeHint: "Number of sentences grouped in each LLM prompt batch.",
    advancedPromptTitle: "Advanced: Custom Prompt",
    warningModalTitle: "Privacy & Provider Notice",
    warningLocalTag: "Local Models (Recommended):",
    warningLocalP: "Using local models (Ollama, LM Studio) processes all translations on your device with 100% privacy.",
    warningCloudTag: "External Providers:",
    warningCloudP: "If using third-party cloud endpoints, translated page text is sent to their servers. Ensure you trust the provider.",
    warningNeverShow: "Do not show again",
    warningConfirm: "I Understand & Enable",
    warningCancel: "Cancel",
    quickLookupFeature: "Quick Lookup (Alt+Q)",
    quickLookupInfo: "Select text and press Alt+Q for instant word definition, pronunciation, or paragraph breakdown.",
    quickLookupSettingsTitle: "Quick Lookup (Alt+Q)",
    quickLookupEnableLabel: "Enable Quick Lookup",
    quickLookupEnableTooltip: "Adds the Quick Lookup toggle to Optional Features and activates the Alt+Q lightweight window.",
    quickLookupShortcutLabel: "Quick Lookup Shortcut",
    editQuickLookupShortcut: "Edit (Alt+Q)",
    quickLookupClipboardLabel: "Clipboard Fallback (PDF / External)",
    quickLookupClipboardTooltip: "Optional permission: reads clipboard only when no text is selected on the page (ideal for PDFs or external apps). Does not disable the extension on updates.",
    quickLookupEngineLabel: "Quick Lookup Engine",
    quickLookupEngineNanoTitle: "Gemini Nano",
    quickLookupEngineNanoDesc: "Chrome Built-in Prompt API (100% local)",
    quickLookupEngineCustomTitle: "Custom LLM",
    quickLookupEngineCustomDesc: "Reuse Custom LLM endpoint & model above",
    nanoModelStatusTitle: "Gemini Nano Status",
    refreshBtn: "Refresh",
    downloadNanoBtn: "Download / Initialize Model",
    nanoUnavailableHint: "Unavailable on this browser/device. Check",
    quickLookupLengthLabel: "Output Detail & Length",
    quickLookupLengthConcise: "Concise (Short card, faster)",
    quickLookupLengthStandard: "Standard (Meaning, alternate senses, example)",
    nanoTempLabel: "Temperature (Creativity)",
    nanoTopKLabel: "Top-K (Diversity)",
    resetDefaultsBtn: "Reset Defaults",
    nanoModalTitle: "Download Gemini Nano Model",
    nanoModalSizeTag: "Estimated Size: ~1.5 GB – 2+ GB",
    nanoModalSizeDesc: "Chrome manages a one-time local download of Gemini Nano (actual size varies by platform and compression).",
    nanoModalPrivacyTag: "100% On-Device:",
    nanoModalPrivacyDesc: "Once downloaded, quick word definitions and sentence breakdowns run locally without sending selected text to external servers.",
    nanoModalConfirm: "Download Now",
    dictAidSectionTitle: "Dictionary Reading Aid",
    experimentalNoticeBtn: "Experimental Notice",
    onlineDictVerifyLabel: "Online Dictionary API (US IPA / Kana)",
    onlineDictVerifyTooltip: "Off by default (no API key needed). Queries free public APIs (Free Dictionary API / Datamuse prioritizing US English IPA, and Jisho for Japanese Kana) only for single words to fix AI reading errors.",
    offlineDictEnLabel: "Offline English US IPA",
    offlineDictEnMeta: "Not downloaded (~2.6 MB · ~125k US words)",
    offlineDictJaLabel: "Offline Japanese (JMdict Common)",
    offlineDictJaMeta: "Not downloaded (~1.5 MB · ~22k Kana + glosses)",
    downloadBtn: "Download",
    deleteBtn: "Delete",
    qlIntroTitle: "Experimental: Quick Lookup (Alt+Q)",
    qlIntroWordTag: "1. Instant Word Lookup:",
    qlIntroWordDesc: "Select a word or short phrase and press Alt+Q to get reading/pronunciation (US IPA, Japanese Kana, Pinyin), part of speech, context-aware meanings, examples, and voice playback.",
    qlIntroSentenceTag: "2. Paragraph & Sentence Breakdown:",
    qlIntroSentenceDesc: "Select a sentence or paragraph to get a quick summary, key grammar/structural points, and extracted vocabulary terms.",
    qlIntroExtraTag: "3. Flexible Window & Local Engines:",
    qlIntroExtraDesc: "Supports free source/target language switching, Concise/Standard modes, optional clipboard fallback for PDFs/external apps, and local Gemini Nano or Custom LLM.",
    qlIntroLimitTag: "Experimental Limitations (High Hallucination Risk):",
    qlIntroLimitDesc: "Compact local models (2B–3B) have a relatively high hallucination rate—especially for Japanese Kanji Kana readings, English IPA stress, and rare words. Enable Online Dictionary Calibration (OFF by default, no key) or download Offline Dictionary Aid packs below to improve accuracy.",
    onlineDictModalTitle: "Enable Online Dictionary Aid?",
    onlineDictModalFreeTag: "Free Public APIs (No Key Required):",
    onlineDictModalFreeDesc: "Uses Free Dictionary API / Datamuse (prioritizing US English IPA) and Jisho (Japanese Kana) in Word mode without requiring an API key.",
    onlineDictModalPrivacyTag: "Network Request Notice:",
    onlineDictModalPrivacyDesc: "Only the single looked-up word is sent to these public dictionary APIs (sentences and context stay local). Requests permission dynamically when enabled."
  },
  zh: {
    appTitle: "Nano local translator",
    autoDetect: "自动检测",
    tabTranslate: "翻译", backBtn: "返回",
    sourceLang: "源语言", targetLang: "目标语言", displayMode: "显示模式",
    translateOnly: "仅翻译", bilingual: "双语对照",
    translateBtn: "翻译页面", restoreBtn: "恢复原文", manualTranslateBtn: "输入文本翻译",
    translatingBtn: "翻译中...", reTranslateBtn: "重新翻译", statusTranslating: "翻译中...", statusActive: "活动中 (滚动自动翻译)", statusReady: "就绪",
    s2tTrigger: "触发方式", s2tTriggerBubble: "显示小球", s2tTriggerAlt: "按住 Alt 选词", s2tTriggerCtrl: "按住 Ctrl/Cmd 选词", s2tTriggerDirect: "直接划词翻译",
    showReaderCapsule: "页面悬浮阅读胶囊", memoryCacheLabel: "仅内存会话缓存 (LRU)", memoryCacheTooltip: "仅在当前会话内存中缓存最近 1000 条翻译结果（不写入硬盘，关闭即销毁）。", excludedDomains: "排除域名（免翻列表，每行一个）", modelDownloading: "正在下载翻译模型",
    pageStatus: "页面状态:", translatedNodes: "已翻译:",
    uiLang: "界面语言", saveSettings: "保存设置",
    supportDev: "如果你觉得这个项目有帮助，可以请我喝杯咖啡。", buyCoffee: "请我喝杯咖啡 ☕",
    shortcutTip: "快捷键：Alt+T (Mac: ⌥+T) 切换翻译", shortcutChange: "修改快捷键请访问",
    selectToTranslateTitle: "划词/悬停翻译", selectToTranslateLabel: "状态",
    s2tTranslate: "划词翻译", hoverTranslate: "悬停选词翻译", youtubeDualSubs: "YouTube双语字幕", s2tSpeak: "划词朗读 (TTS)",
    optionalFeaturesTitle: "可选功能", ocrTranslateTitle: "截屏翻译 (Alt+S)", ocrDownloadInfo: "初次使用需下载识别模型（约15MB），以后可离线使用", closeAllOcrBtn: "关闭所有弹窗", ocrAutoClose: "自动关闭 (秒)", ocrSetupTip: "截屏识别依赖 OCR 本地离线库（~4.8MB）。若未安装请执行：node scripts/download_ocr_libs.js",
    youtubeSettingsTitle: "YouTube 双语字幕设置", ytSubColorMode: "颜色模式", ytSubColorCustom: "自定义", ytSubColorInherit: "跟随原文", ytSubColor: "自定义颜色", ytSubOpacity: "透明度", ytSubPosition: "翻译位置", ytSubBelow: "在原文下方", ytSubAbove: "在原文上方",
    statusOff: "关闭", statusOn: "开启", shortcutSettings: "快捷键设置",
    fullPageShortcut: "全文翻译快捷键", editShortcuts: "编辑 (Alt+T)",
    translationSettings: "翻译设置",
    pluginSettings: "常规设置", uiLanguage: "界面语言",
    saveSettingsBtn: "保存设置",
    openSourceNotice: "这是一个开源项目。",
    welcomeTitle: "欢迎！",
    welcomeP1: "这是一个基于 Chrome Built-in AI 的开源快速翻译器。",
    welcomeP2: "所有翻译结果均保存在本地，以保护您的隐私。",
    welcomeImportant: "注意：",
    welcomeP3: "第一次使用时需要下载翻译包。第一次翻译速度可能略慢。",
    welcomeNeverShow: "关闭并再也不显示",
    welcomeClose: "关闭",
    ttsSettings: "朗读设置 (TTS)", ttsVoice: "发音人/音色", ttsRate: "语速", ttsPitch: "音调", ttsVolume: "音量",
    engineSettings: "翻译引擎设置",
    engineHintTooltip: "推荐优先使用本地部署的模型（如 Ollama、LM Studio），数据不出机器、100% 隐私安全；亦支持外部云端供应商。",
    engineChromeTitle: "Chrome 内置 AI",
    badgeBuiltin: "推荐·内置",
    engineChromeDesc: "Gemini Nano（端侧运行、零配置、极速）",
    engineCustomTitle: "自定义模型",
    badgeOpenAI: "OpenAI 规范",
    engineCustomDesc: "本地 Ollama / LM Studio 或外部 API (备用)",
    customApiUrl: "API 基础地址 (Base URL)",
    customModel: "模型名称 (Model)",
    customApiKey: "API 密钥 (本地模型留空即可)",
    testConnectionBtn: "⚡ 测试连接",
    perfTitle: "吞吐量与并发设置",
    customConcurrency: "并发请求数",
    concurrencyHint: "同时发起的请求数量。较低数值更省显存，较高数值提高全文速度。",
    customChunkSize: "单并发上下文分块条数",
    chunkSizeHint: "每次并发请求打包发送给 LLM 的文本段落数量上限。",
    advancedPromptTitle: "高级：自定义系统 Prompt",
    warningModalTitle: "隐私与供应商安全提示",
    warningLocalTag: "本地部署（推荐）：",
    warningLocalP: "使用本地部署模型（如 Ollama、LM Studio）时，翻译全程在您的设备本地运行，数据零外泄、100% 隐私安全。",
    warningCloudTag: "外部供应商注意：",
    warningCloudP: "若填入第三方云端供应商的 API 地址与密钥，您网页中被翻译的文本将被发送到该供应商服务器。请确认您信任该供应商的隐私政策与安全性。",
    warningNeverShow: "不再提示",
    warningConfirm: "我已知晓并开启",
    warningCancel: "取消",
    quickLookupFeature: "快速询问 (Alt+Q)",
    quickLookupInfo: "划词后按 Alt+Q 快速呼出轻量化小窗，查询读法、释义、例句或段落拆解。",
    quickLookupSettingsTitle: "快速询问设置 (Alt+Q)",
    quickLookupEnableLabel: "启用快速询问功能",
    quickLookupEnableTooltip: "开启后，主界面的“可选功能”中才会显示快速询问开关，并启用 Alt+Q 快捷键。",
    quickLookupShortcutLabel: "快速询问快捷键",
    editQuickLookupShortcut: "编辑 (Alt+Q)",
    quickLookupClipboardLabel: "无选区时读取剪贴板 (PDF / 外部)",
    quickLookupClipboardTooltip: "使用 optional_permissions 动态申请剪贴板读取权限，仅在当前网页无选区或处于 PDF 页时兜底读取，不会导致更新后插件被停用。",
    quickLookupEngineLabel: "快速询问推理引擎",
    quickLookupEngineNanoTitle: "Gemini Nano",
    quickLookupEngineNanoDesc: "Chrome 内置端侧模型（100% 本地运行）",
    quickLookupEngineCustomTitle: "自定义 LLM",
    quickLookupEngineCustomDesc: "复用上方配置的 Custom LLM 地址与模型",
    nanoModelStatusTitle: "Gemini Nano 模型状态",
    refreshBtn: "刷新",
    downloadNanoBtn: "下载 / 初始化本地模型",
    nanoUnavailableHint: "当前浏览器或设备暂不可用，请检查",
    quickLookupLengthLabel: "输出详略与最大长度",
    quickLookupLengthConcise: "精简（短小卡片、速度更快）",
    quickLookupLengthStandard: "标准（主释义、其他含义、例句或要点拆解）",
    nanoTempLabel: "Temperature（创造性 / 随机度）",
    nanoTopKLabel: "Top-K（采样多样性）",
    resetDefaultsBtn: "恢复默认",
    nanoModalTitle: "下载 Gemini Nano 本地模型",
    nanoModalSizeTag: "预估下载大小：约 1.5 GB – 2+ GB",
    nanoModalSizeDesc: "首次启用需由 Chrome 后台下载本地大模型文件（具体体积因平台与压缩格式而异），仅需下载一次。",
    nanoModalPrivacyTag: "100% 本地推理：",
    nanoModalPrivacyDesc: "下载完成后，单词查询与段落拆解全部在本机完成，不会上传到外部服务器。",
    nanoModalConfirm: "确认下载",
    dictAidSectionTitle: "词典读音与释义辅助",
    experimentalNoticeBtn: "实验性说明",
    onlineDictVerifyLabel: "在线词典校准 (优先美音 IPA / 假名)",
    onlineDictVerifyTooltip: "默认关闭（免 API Key 公共接口）。仅在查词模式将单个单词发给 Free Dictionary API / Datamuse（优先美音 IPA）或 Jisho（日语假名）以纠正 AI 读音错误。",
    offlineDictEnLabel: "离线英语美音音标库",
    offlineDictEnMeta: "未下载（约 2.6 MB · ~12.5 万美音词条）",
    offlineDictJaLabel: "离线日语常用词典 (JMdict)",
    offlineDictJaMeta: "未下载（约 1.5 MB · ~2.2 万假名与基础释义）",
    downloadBtn: "下载",
    deleteBtn: "删除",
    qlIntroTitle: "实验性功能说明：快速询问 (Alt+Q)",
    qlIntroWordTag: "1. 划词瞬时查词：",
    qlIntroWordDesc: "选中单词或短语后按 Alt+Q，可查看读法（美音 IPA 音标、日语假名、拼音）、词性、结合页面上下文的释义、其他义项、例句及一键朗读。",
    qlIntroSentenceTag: "2. 长句与段落拆解：",
    qlIntroSentenceDesc: "选中句子或段落后按 Alt+Q，自动提炼核心摘要、拆解句法结构与要点，并列出重点词汇。",
    qlIntroExtraTag: "3. 轻量窗口与双引擎：",
    qlIntroExtraDesc: "支持自由切换源/目标语言、精简/标准输出预设、PDF 或跨应用剪贴板兜底读取，可选择本地 Gemini Nano 或 Custom LLM。",
    qlIntroLimitTag: "实验性缺点（目前幻觉率较高）：",
    qlIntroLimitDesc: "受限于端侧小模型（2B–3B）容量，目前幻觉与不准确率较高——尤其是日语汉字假名读音、英语音标重音与生僻词义容易出错。建议按需在下方开启“在线词典校准”（免 Key、默认关闭）或下载“离线辅助词典”以提升准确率。",
    onlineDictModalTitle: "开启在线公共词典校准？",
    onlineDictModalFreeTag: "免 Key 公共接口：",
    onlineDictModalFreeDesc: "接入免费的 Free Dictionary API / Datamuse（优先美音 IPA）与 Jisho（日语假名），无需注册或填写任何 API Key。",
    onlineDictModalPrivacyTag: "隐私与权限说明：",
    onlineDictModalPrivacyDesc: "仅会在单词查询模式下将当前查询的单个词发送给公开词典接口（整段文字与页面上下文仍 100% 留在本机），确认后将动态检查/申请接口权限。"
  },
  'zh-Hant': {
    appTitle: "Nano local translator",
    autoDetect: "自動檢測",
    tabTranslate: "翻譯", backBtn: "返回",
    sourceLang: "來源語言", targetLang: "目標語言", displayMode: "顯示模式",
    translateOnly: "僅翻譯", bilingual: "雙語對照",
    translateBtn: "翻譯頁面", restoreBtn: "恢復原文", manualTranslateBtn: "輸入文本翻譯",
    translatingBtn: "翻譯中...", reTranslateBtn: "重新翻譯", statusTranslating: "翻譯中...", statusActive: "活動中 (滾動自動翻譯)", statusReady: "就緒",
    s2tTrigger: "觸發方式", s2tTriggerBubble: "顯示小球", s2tTriggerAlt: "按住 Alt 選詞", s2tTriggerCtrl: "按住 Ctrl/Cmd 選詞", s2tTriggerDirect: "直接劃詞翻譯",
    showReaderCapsule: "頁面懸浮閱讀膠囊", memoryCacheLabel: "僅記憶體會話快取 (LRU)", memoryCacheTooltip: "僅在當前會話記憶體中快取最近 1000 條翻譯結果（不寫入硬碟，關閉即銷毀）。", excludedDomains: "排除域名（免翻列表，每行一個）", modelDownloading: "正在下載翻譯模型",
    pageStatus: "頁面狀態:", translatedNodes: "已翻譯:",
    uiLang: "介面語言", saveSettings: "保存設置",
    supportDev: "如果您覺得這個專案有幫助，可以請我喝杯咖啡。", buyCoffee: "請我喝杯咖啡 ☕",
    shortcutTip: "快捷鍵：Alt+T (Mac: ⌥+T) 切換翻譯", shortcutChange: "修改快捷鍵請訪問",
    selectToTranslateTitle: "劃詞/懸停翻譯", selectToTranslateLabel: "狀態",
    s2tTranslate: "劃詞翻譯", hoverTranslate: "懸停選詞翻譯", youtubeDualSubs: "YouTube雙語字幕", s2tSpeak: "劃詞朗讀 (TTS)",
    optionalFeaturesTitle: "可選功能", ocrTranslateTitle: "截屏翻譯 (Alt+S)", ocrDownloadInfo: "初次使用需下載識別模型（約15MB），以後可離線使用", closeAllOcrBtn: "關閉所有彈窗", ocrAutoClose: "自動關閉 (秒)", ocrSetupTip: "截屏識別依賴 OCR 本地離線庫（~4.8MB）。若未安裝請執行：node scripts/download_ocr_libs.js",
    youtubeSettingsTitle: "YouTube 雙語字幕設置", ytSubColorMode: "顏色模式", ytSubColorCustom: "自定義", ytSubColorInherit: "跟隨原文", ytSubColor: "自定義顏色", ytSubOpacity: "透明度", ytSubPosition: "翻譯位置", ytSubBelow: "在原文下方", ytSubAbove: "在原文上方",
    statusOff: "關閉", statusOn: "開啟", shortcutSettings: "快捷鍵設置",
    fullPageShortcut: "全文翻譯快捷鍵", editShortcuts: "編輯 (Alt+T)",
    translationSettings: "翻譯設置",
    pluginSettings: "常規設置", uiLanguage: "介面語言",
    saveSettingsBtn: "保存設置",
    openSourceNotice: "這是一個開源專案。",
    welcomeTitle: "歡迎！",
    welcomeP1: "這是一個基於 Chrome Built-in AI 的開源快速翻譯器。",
    welcomeP2: "所有翻譯結果均保存在本地，以保護您的隱私。",
    welcomeImportant: "注意：",
    welcomeP3: "第一次使用時需要下載翻譯包。第一次翻譯速度可能略慢。",
    welcomeNeverShow: "關閉並再也不顯示",
    welcomeClose: "關閉",
    ttsSettings: "朗讀設置 (TTS)", ttsVoice: "發音人/音色", ttsRate: "語速", ttsPitch: "音調", ttsVolume: "音量",
    engineSettings: "翻譯引擎設置",
    engineHintTooltip: "推薦優先使用本地部署的模型（如 Ollama、LM Studio），資料不出機器、100% 隱私安全；亦支援外部雲端供應商。",
    engineChromeTitle: "Chrome 內建 AI",
    badgeBuiltin: "推薦·內建",
    engineChromeDesc: "Gemini Nano（端側運行、零配置、極速）",
    engineCustomTitle: "自定義模型",
    badgeOpenAI: "OpenAI 規範",
    engineCustomDesc: "本地 Ollama / LM Studio 或外部 API (備用)",
    customApiUrl: "API 基礎地址 (Base URL)",
    customModel: "模型名稱 (Model)",
    customApiKey: "API 金鑰 (本地模型留空即可)",
    testConnectionBtn: "⚡ 測試連接",
    perfTitle: "吞吐量與並發設置",
    customConcurrency: "並發請求數",
    concurrencyHint: "同時發起的請求數量。較低數值更省顯存，較高數值提高全文速度。",
    customChunkSize: "單並發上下文分塊條數",
    chunkSizeHint: "每次並發請求打包發送給 LLM 的文本段落數量上限。",
    advancedPromptTitle: "高級：自定義系統 Prompt",
    warningModalTitle: "隱私與供應商安全提示",
    warningLocalTag: "本地部署（推薦）：",
    warningLocalP: "使用本地部署模型（如 Ollama、LM Studio）時，翻譯全程在您的設備本地運行，資料零外泄、100% 隱私安全。",
    warningCloudTag: "外部供應商注意：",
    warningCloudP: "若填入第三方雲端供應商的 API 地址與金鑰，您網頁中被翻譯的文本將被發送到該供應商伺服器。請確認您信任該供應商的隱私政策與安全性。",
    warningNeverShow: "不再提示",
    warningConfirm: "我已知曉並開啟",
    warningCancel: "取消",
    quickLookupFeature: "快速詢問 (Alt+Q)",
    quickLookupInfo: "劃詞後按 Alt+Q 快速呼出輕量化小窗，查詢讀法、釋義、例句或段落拆解。",
    quickLookupSettingsTitle: "快速詢問設置 (Alt+Q)",
    quickLookupEnableLabel: "啟用快速詢問功能",
    quickLookupEnableTooltip: "開啟後，主介面的「可選功能」中才會顯示快速詢問開關，並啟用 Alt+Q 快捷鍵。",
    quickLookupShortcutLabel: "快速詢問快捷鍵",
    editQuickLookupShortcut: "編輯 (Alt+Q)",
    quickLookupClipboardLabel: "無選區時讀取剪貼簿 (PDF / 外部)",
    quickLookupClipboardTooltip: "使用 optional_permissions 動態申請剪貼簿讀取權限，僅在無選區或 PDF 頁面兜底讀取，不會導致更新後插件被停用。",
    quickLookupEngineLabel: "快速詢問推理引擎",
    quickLookupEngineNanoTitle: "Gemini Nano",
    quickLookupEngineNanoDesc: "Chrome 內建端側模型（100% 本地運行）",
    quickLookupEngineCustomTitle: "自定義 LLM",
    quickLookupEngineCustomDesc: "複用上方配置的 Custom LLM 位址與模型",
    nanoModelStatusTitle: "Gemini Nano 模型狀態",
    refreshBtn: "重新整理",
    downloadNanoBtn: "下載 / 初始化本地模型",
    nanoUnavailableHint: "當前瀏覽器或裝置暫不可用，請檢查",
    quickLookupLengthLabel: "輸出詳略與最大長度",
    quickLookupLengthConcise: "精簡（短小卡片、速度更快）",
    quickLookupLengthStandard: "標準（主釋義、其他含義、例句或要點拆解）",
    nanoTempLabel: "Temperature（創造性）",
    nanoTopKLabel: "Top-K（取樣多樣性）",
    resetDefaultsBtn: "恢復預設",
    nanoModalTitle: "下載 Gemini Nano 本地模型",
    nanoModalSizeTag: "預估下載大小：約 1.5 GB – 2+ GB",
    nanoModalSizeDesc: "首次啟用需由 Chrome 下載本地大模型檔案（實際體積因平台而異），僅需下載一次。",
    nanoModalPrivacyTag: "100% 本地推理：",
    nanoModalPrivacyDesc: "下載完成後，單詞查詢與段落拆解全部在本機完成，不傳送至外部伺服器。",
    nanoModalConfirm: "確認下載",
    dictAidSectionTitle: "詞典讀音與釋義輔助",
    experimentalNoticeBtn: "實驗性說明",
    onlineDictVerifyLabel: "線上詞典校準 (優先美音 IPA / 假名)",
    onlineDictVerifyTooltip: "預設關閉（免 API Key 公共介面）。僅在查詞模式將單詞發給 Free Dictionary API / Datamuse（優先美音 IPA）或 Jisho（日語假名）以修正 AI 讀音錯誤。",
    offlineDictEnLabel: "離線英語美音音標庫",
    offlineDictEnMeta: "未下載（約 2.6 MB · ~12.5 萬美音詞條）",
    offlineDictJaLabel: "離線日語常用詞典 (JMdict)",
    offlineDictJaMeta: "未下載（約 1.5 MB · ~2.2 萬假名與基礎釋義）",
    downloadBtn: "下載",
    deleteBtn: "刪除",
    qlIntroTitle: "實驗性功能說明：快速詢問 (Alt+Q)",
    qlIntroWordTag: "1. 劃詞瞬時查詞：",
    qlIntroWordDesc: "選中單詞或片語後按 Alt+Q，可查看讀法（美音 IPA 音標、日語假名、拼音）、詞性、結合上下文的釋義、其他含義、例句及一鍵朗讀。",
    qlIntroSentenceTag: "2. 長句與段落拆解：",
    qlIntroSentenceDesc: "選中句子或段落後按 Alt+Q，自動提煉核心摘要、拆解句法結構與要點，並列出重點詞彙。",
    qlIntroExtraTag: "3. 輕量視窗與雙引擎：",
    qlIntroExtraDesc: "支援自由切換來源/目標語言、精簡/標準輸出預設、PDF 或跨應用剪貼簿讀取，可選擇本地 Gemini Nano 或 Custom LLM。",
    qlIntroLimitTag: "實驗性缺點（目前幻覺率較高）：",
    qlIntroLimitDesc: "受限於端側小模型（2B–3B）容量，目前幻覺與不準確率較高——尤其是日語漢字假名讀音、英語音標重音與生僻詞義容易出錯。建議按需在下方開啟「線上詞典校準」（免 Key、預設關閉）或下載「離線輔助詞典」以提升準確率。",
    onlineDictModalTitle: "開啟線上公共詞典校準？",
    onlineDictModalFreeTag: "免 Key 公共介面：",
    onlineDictModalFreeDesc: "接入免費的 Free Dictionary API / Datamuse（優先美音 IPA）與 Jisho（日語假名），無需註冊或填寫任何 API Key。",
    onlineDictModalPrivacyTag: "隱私與權限說明：",
    onlineDictModalPrivacyDesc: "僅會在單詞查詢模式下將當前查詢的單詞發送給公開詞典介面（整段文字與頁面上下文仍 100% 留在本機），確認後將動態檢查/申請介面權限。"
  },
  ja: {
    appTitle: "Nano local translator",
    autoDetect: "自動検出",
    tabTranslate: "翻訳", backBtn: "戻る",
    sourceLang: "翻訳元", targetLang: "翻訳先", displayMode: "表示モード",
    translateOnly: "翻訳のみ", bilingual: "2言語表示",
    translateBtn: "ページを翻訳", restoreBtn: "原文に戻す", manualTranslateBtn: "テキスト入力翻訳",
    translatingBtn: "翻訳中...", reTranslateBtn: "再翻訳", statusTranslating: "翻訳中...", statusActive: "有効 (スクロールで自動翻訳)", statusReady: "準備完了",
    s2tTrigger: "トリガー方式", s2tTriggerBubble: "バブル表示", s2tTriggerAlt: "Alt 押しながら選択", s2tTriggerCtrl: "Ctrl/Cmd 押しながら選択", s2tTriggerDirect: "即時選択翻訳",
    showReaderCapsule: "フローティング読書カプセル", memoryCacheLabel: "メモリ内セッションキャッシュ", memoryCacheTooltip: "現在のセッション中のみメモリ内に最大1000件キャッシュします（ディスクには保存されません）。", excludedDomains: "除外ドメイン（1行に1つ）", modelDownloading: "モデルダウンロード中",
    pageStatus: "ステータス:", translatedNodes: "翻訳済み:",
    uiLang: "UI言語", saveSettings: "設定を保存",
    supportDev: "このプロジェクトが役立ったら、コーヒーをご馳走してください。", buyCoffee: "コーヒーを奢る ☕",
    shortcutTip: "ショートカット: Alt+T (Mac: ⌥+T) で切り替え", shortcutChange: "変更するには次へ:",
    selectToTranslateTitle: "選択して翻訳", selectToTranslateLabel: "状態",
    s2tTranslate: "選択翻訳", s2tSpeak: "テキスト読み上げ (TTS)",
    statusOff: "オフ", statusOn: "オン", shortcutSettings: "ショートカット設定",
    fullPageShortcut: "ページ全体翻訳", editShortcuts: "編集 (Alt+T)",
    translationSettings: "翻訳設定",
    pluginSettings: "一般設定", uiLanguage: "UI言語",
    saveSettingsBtn: "設定を保存",
    openSourceNotice: "これはオープンソースプロジェクトです。",
    welcomeTitle: "ようこそ！",
    welcomeP1: "これはChrome Built-in AIベースのオープンソース高速翻訳ツールです。",
    welcomeP2: "翻訳はすべてデバイス上でローカルに処理され、プライバシーが保護されます。",
    welcomeImportant: "重要：",
    welcomeP3: "初回使用時は翻訳パックのダウンロードが必要です。初回の翻訳は少し時間がかかる場合があります。",
    welcomeNeverShow: "閉じて二度と表示しない",
    welcomeClose: "閉じる",
    ttsSettings: "音声読み上げ設定 (TTS)", ttsVoice: "音声/話者", ttsRate: "速度", ttsPitch: "ピッチ", ttsVolume: "音量",
    engineSettings: "翻訳エンジン設定",
    engineHintTooltip: "推奨：Ollama や LM Studio などのローカルモデル（100%端末内で完結・プライバシー保護）。外部クラウドAPIも利用可能です。",
    engineChromeTitle: "Chrome 組み込み AI",
    badgeBuiltin: "推奨・内蔵",
    engineChromeDesc: "Gemini Nano（完全ローカル、設定不要、高速）",
    engineCustomTitle: "カスタム LLM",
    badgeOpenAI: "OpenAI 互換",
    engineCustomDesc: "Ollama / LM Studio または外部 API（代替用）",
    customApiUrl: "API ベース URL",
    customModel: "モデル名",
    customApiKey: "API キー (ローカルの場合は空欄)",
    testConnectionBtn: "⚡ 接続テスト",
    perfTitle: "スループットと同時並行設定",
    customConcurrency: "同時リクエスト数",
    concurrencyHint: "同時に送信するリクエスト数。低いとGPUメモリを節約できます。",
    customChunkSize: "1回あたりのテキスト文脈数",
    chunkSizeHint: "各プロンプトにまとめて含める文の最大数。",
    advancedPromptTitle: "高度な設定：カスタムプロンプト",
    warningModalTitle: "プライバシーとプロバイダーに関する注意事項",
    warningLocalTag: "ローカル配置（推奨）：",
    warningLocalP: "ローカルモデル（Ollama、LM Studio 等）を使用する場合、翻訳は端末内でのみ行われ、データは外部に出ません。",
    warningCloudTag: "外部プロバイダーの注意点：",
    warningCloudP: "外部クラウド API を使用する場合、翻訳されるWebテキストは外部サーバーに送信されます。信頼できる提供元かご確認ください。",
    warningNeverShow: "今後表示しない",
    warningConfirm: "理解して有効化",
    warningCancel: "キャンセル"
  },
  es: {
    appTitle: "Nano local translator",
    autoDetect: "Detección automática",
    tabTranslate: "Traducir", backBtn: "Atrás",
    sourceLang: "Idioma de origen", targetLang: "Idioma de destino", displayMode: "Modo de visualización",
    translateOnly: "Solo traducir", bilingual: "Bilingüe",
    translateBtn: "Traducir página", restoreBtn: "Restaurar original", manualTranslateBtn: "Traductor de texto",
    translatingBtn: "Traduciendo...", reTranslateBtn: "Volver a traducir", statusTranslating: "Traduciendo...", statusActive: "Activo (Desplaza para traducir)", statusReady: "Listo",
    pageStatus: "Estado:", translatedNodes: "Traducidos:",
    uiLang: "Idioma de UI", saveSettings: "Guardar",
    supportDev: "Si encuentras útil este proyecto, invítame a un café.", buyCoffee: "Invítame un café ☕",
    shortcutTip: "Atajo: Alt+T para alternar.", shortcutChange: "Para cambiar, visita",
    selectToTranslateTitle: "Seleccionar/Flotar traducción", selectToTranslateLabel: "Estado",
    s2tTranslate: "Traducción", hoverTranslate: "Traducción al pasar el cursor", youtubeDualSubs: "YouTube Subs", s2tSpeak: "Leer en voz alta (TTS)",
    optionalFeaturesTitle: "Características opcionales", ocrTranslateTitle: "Traducción OCR (Alt+S)", closeAllOcrBtn: "Cerrar todo", ocrAutoClose: "Cierre auto (10s)",
    youtubeSettingsTitle: "Ajustes de YouTube dual subs", ytSubColorMode: "Modo de color", ytSubColorCustom: "Personalizado", ytSubColorInherit: "Original", ytSubColor: "Color", ytSubOpacity: "Opacidad", ytSubPosition: "Posición", ytSubBelow: "Debajo", ytSubAbove: "Arriba",
    statusOff: "Apagado", statusOn: "Encendido", shortcutSettings: "Atajos",
    fullPageShortcut: "Traducción de página completa", editShortcuts: "Editar",
    translationSettings: "Ajustes de traducción",
    pluginSettings: "Ajustes de extensión", uiLanguage: "Idioma de UI",
    saveSettingsBtn: "Guardar Ajustes",
    openSourceNotice: "Este es un proyecto de código abierto.", memoryCacheLabel: "Caché de sesión en memoria", memoryCacheTooltip: "Almacena traducciones solo en memoria durante la sesión actual (sin guardar en disco).",
    welcomeTitle: "¡Bienvenido!",
    welcomeP1: "Este es un traductor rápido de código abierto basado en la IA integrada de Chrome.",
    welcomeP2: "Todas las traducciones se procesan localmente en su dispositivo para total privacidad.",
    welcomeImportant: "Importante:",
    welcomeP3: "El primer uso requiere descargar paquetes de traducción. La primera traducción puede ser un poco lenta.",
    welcomeNeverShow: "Cerrar y no volver a mostrar",
    welcomeClose: "Cerrar",
    ttsSettings: "Ajustes de TTS", ttsVoice: "Voz", ttsRate: "Velocidad", ttsPitch: "Tono", ttsVolume: "Volumen"
  },
  fr: {
    appTitle: "Nano local translator",
    autoDetect: "Détection automatique",
    tabTranslate: "Traduire", backBtn: "Retour",
    sourceLang: "Langue source", targetLang: "Langue cible", displayMode: "Mode d'affichage",
    translateOnly: "Traduire uniquement", bilingual: "Bilingue",
    translateBtn: "Traduire la page", restoreBtn: "Restaurer l'original", manualTranslateBtn: "Traducteur de texte",
    translatingBtn: "Traduction...", reTranslateBtn: "Retraduire", statusTranslating: "Traduction...", statusActive: "Actif (Faites défiler pour traduire)", statusReady: "Prêt",
    pageStatus: "Statut :", translatedNodes: "Traduits :",
    uiLang: "Langue de l'interface", saveSettings: "Enregistrer",
    supportDev: "Si ce projet vous est utile, offrez-moi un café.", buyCoffee: "Offrez-moi un café ☕",
    shortcutTip: "Raccourci : Alt+T pour basculer.", shortcutChange: "Pour modifier, visitez",
    selectToTranslateTitle: "Sélection/Survol", selectToTranslateLabel: "Statut",
    s2tTranslate: "Traduction", hoverTranslate: "Traduction au survol", youtubeDualSubs: "YouTube Subs", s2tSpeak: "Lire à haute voix (TTS)",
    optionalFeaturesTitle: "Fonctionnalités optionnelles", ocrTranslateTitle: "Traduction OCR (Alt+S)", closeAllOcrBtn: "Fermer tout", ocrAutoClose: "Fermeture auto (10s)",
    youtubeSettingsTitle: "Paramètres YouTube dual subs", ytSubColorMode: "Mode couleur", ytSubColorCustom: "Personnalisé", ytSubColorInherit: "Original", ytSubColor: "Couleur", ytSubOpacity: "Opacité", ytSubPosition: "Position", ytSubBelow: "En dessous", ytSubAbove: "Au dessus",
    statusOff: "Désactivé", statusOn: "Activé", shortcutSettings: "Raccourcis",
    fullPageShortcut: "Traduction de page complète", editShortcuts: "Modifier",
    translationSettings: "Paramètres de traduction",
    pluginSettings: "Paramètres de l'extension", uiLanguage: "Langue de l'interface",
    saveSettingsBtn: "Enregistrer",
    openSourceNotice: "Ceci est un projet open source.", memoryCacheLabel: "Cache de session en mémoire", memoryCacheTooltip: "Met en cache les traductions en mémoire uniquement pour la session en cours.",
    welcomeTitle: "Bienvenue !",
    welcomeP1: "Il s'agit d'un traducteur rapide open-source basé sur l'IA intégrée de Chrome.",
    welcomeP2: "Toutes les traductions sont traitées localement sur votre appareil pour une confidentialité totale.",
    welcomeImportant: "Important :",
    welcomeP3: "La première utilisation nécessite le téléchargement de packs de traduction. La première traduction peut être légèrement lente.",
    welcomeNeverShow: "Fermer et ne plus afficher",
    welcomeClose: "Fermer",
    ttsSettings: "Paramètres TTS", ttsVoice: "Voix", ttsRate: "Vitesse", ttsPitch: "Hauteur", ttsVolume: "Volume"
  },
  de: {
    appTitle: "Nano local translator",
    autoDetect: "Automatische Erkennung",
    tabTranslate: "Übersetzen", backBtn: "Zurück",
    sourceLang: "Ausgangssprache", targetLang: "Zielsprache", displayMode: "Anzeigemodus",
    translateOnly: "Nur übersetzen", bilingual: "Zweisprachig",
    translateBtn: "Seite übersetzen", restoreBtn: "Original wiederherstellen", manualTranslateBtn: "Texteingabe-Übersetzer",
    translatingBtn: "Übersetzen...", reTranslateBtn: "Erneut übersetzen", statusTranslating: "Wird übersetzt...", statusActive: "Aktiv (Scrollen zum Übersetzen)", statusReady: "Bereit",
    pageStatus: "Status:", translatedNodes: "Übersetzt:",
    uiLang: "UI-Sprache", saveSettings: "Speichern",
    supportDev: "Wenn dieses Projekt hilfreich ist, spendiere mir einen Kaffee.", buyCoffee: "Kaffee spendieren ☕",
    shortcutTip: "Verknüpfung: Alt+T zum Umschalten.", shortcutChange: "Zum Ändern besuchen Sie",
    selectToTranslateTitle: "Auswählen/Schweben", selectToTranslateLabel: "Status",
    s2tTranslate: "Übersetzung", hoverTranslate: "Hover-Übersetzung", youtubeDualSubs: "YouTube Subs", s2tSpeak: "Vorlesen (TTS)",
    optionalFeaturesTitle: "Optionale Funktionen", ocrTranslateTitle: "OCR-Übersetzung (Alt+S)", closeAllOcrBtn: "Alle schließen", ocrAutoClose: "Auto-Schließen (10s)",
    youtubeSettingsTitle: "YouTube dual subs Einstellungen", ytSubColorMode: "Farbmodus", ytSubColorCustom: "Benutzerdefiniert", ytSubColorInherit: "Original", ytSubColor: "Farbe", ytSubOpacity: "Deckkraft", ytSubPosition: "Position", ytSubBelow: "Unterhalb", ytSubAbove: "Oberhalb",
    statusOff: "Aus", statusOn: "Ein", shortcutSettings: "Verknüpfungen",
    fullPageShortcut: "Vollbildübersetzung", editShortcuts: "Bearbeiten",
    translationSettings: "Übersetzungseinstellungen",
    pluginSettings: "Plugin-Einstellungen", uiLanguage: "UI-Sprache",
    saveSettingsBtn: "Einstellungen speichern",
    openSourceNotice: "Dies ist ein Open-Source-Projekt.", memoryCacheLabel: "Sitzungscache im Arbeitsspeicher", memoryCacheTooltip: "Speichert Übersetzungen nur im Arbeitsspeicher für die aktuelle Sitzung.",
    welcomeTitle: "Willkommen!",
    welcomeP1: "Dies ist ein schneller Open-Source-Übersetzer, der auf der integrierten KI von Chrome basiert.",
    welcomeP2: "Alle Übersetzungen werden lokal auf Ihrem Gerät verarbeitet, um vollständige Privatsphäre zu gewährleisten.",
    welcomeImportant: "Wichtig:",
    welcomeP3: "Bei der ersten Verwendung müssen Übersetzungspakete heruntergeladen werden. Die erste Übersetzung kann etwas langsam sein.",
    welcomeNeverShow: "Schließen und nicht mehr anzeigen",
    welcomeClose: "Schließen",
    ttsSettings: "TTS-Einstellungen", ttsVoice: "Stimme", ttsRate: "Geschwindigkeit", ttsPitch: "Tonhöhe", ttsVolume: "Lautstärke"
  },
  ru: {
    appTitle: "Nano local translator",
    autoDetect: "Автоопределение",
    tabTranslate: "Перевод", backBtn: "Назад",
    sourceLang: "Исходный язык", targetLang: "Целевой язык", displayMode: "Режим отображения",
    translateOnly: "Только перевод", bilingual: "Двуязычный",
    translateBtn: "Перевести страницу", restoreBtn: "Восстановить оригинал", manualTranslateBtn: "Перевод текста",
    translatingBtn: "Перевод...", reTranslateBtn: "Перевести снова", statusTranslating: "Переводится...", statusActive: "Активно (Прокрутите для перевода)", statusReady: "Готово",
    pageStatus: "Статус:", translatedNodes: "Переведено:",
    uiLang: "Язык интерфейса", saveSettings: "Сохранить",
    supportDev: "Если проект был полезен, купите мне кофе.", buyCoffee: "Купить мне кофе ☕",
    shortcutTip: "Ярлык: Alt+T для переключения.", shortcutChange: "Для изменения посетите",
    selectToTranslateTitle: "Выделить/Навести для перевода", selectToTranslateLabel: "Статус",
    s2tTranslate: "Перевод", hoverTranslate: "Перевод при наведении", youtubeDualSubs: "YouTube Subs", s2tSpeak: "Вслух (TTS)",
    optionalFeaturesTitle: "Доп. функции", ocrTranslateTitle: "OCR-перевод (Alt+S)", closeAllOcrBtn: "Закрыть все", ocrAutoClose: "Авто-закрытие (10с)",
    youtubeSettingsTitle: "Настройки YouTube dual subs", ytSubColorMode: "Цветовой режим", ytSubColorCustom: "Пользовательский", ytSubColorInherit: "Оригинал", ytSubColor: "Цвет", ytSubOpacity: "Непрозрачность", ytSubPosition: "Позиция", ytSubBelow: "Ниже", ytSubAbove: "Выше",
    statusOff: "Выкл", statusOn: "Вкл", shortcutSettings: "Ярлыки",
    fullPageShortcut: "Перевод всей страницы", editShortcuts: "Изменить",
    translationSettings: "Настройки перевода",
    pluginSettings: "Настройки плагина", uiLanguage: "Язык интерфейса",
    saveSettingsBtn: "Сохранить настройки",
    openSourceNotice: "Это проект с открытым исходным кодом.", memoryCacheLabel: "Кэш сессии в памяти", memoryCacheTooltip: "Кэширует переводы только в оперативной памяти на время текущей сессии.",
    welcomeTitle: "Добро пожаловать!",
    welcomeP1: "Это быстрый переводчик с открытым исходным кодом на базе встроенного ИИ Chrome.",
    welcomeP2: "Все переводы обрабатываются локально на вашем устройстве для обеспечения полной конфиденциальности.",
    welcomeImportant: "Важно:",
    welcomeP3: "При первом использовании необходимо загрузить языковые пакеты. Первый перевод может быть немного медленным.",
    welcomeNeverShow: "Закрыть и больше не показывать",
    welcomeClose: "Закрыть",
    ttsSettings: "Настройки TTS", ttsVoice: "Голос", ttsRate: "Скорость", ttsPitch: "Тональность", ttsVolume: "Громкость"
  },
  ar: {
    appTitle: "Nano local translator",
    autoDetect: "اكتشاف تلقائي",
    tabTranslate: "ترجمة", backBtn: "عودة",
    sourceLang: "اللغة المصدر", targetLang: "اللغة الهدف", displayMode: "وضع العرض",
    translateOnly: "ترجمة فقط", bilingual: "ثنائي اللغة",
    translateBtn: "ترجمة الصفحة", restoreBtn: "استعادة الأصل", manualTranslateBtn: "مترجم النصوص",
    translatingBtn: "جاري الترجمة...", reTranslateBtn: "إعادة الترجمة", statusTranslating: "جاري الترجمة...", statusActive: "نشط (مرر للترجمة)", statusReady: "جاهز",
    pageStatus: "الحالة:", translatedNodes: "المترجمة:",
    uiLang: "لغة الواجهة", saveSettings: "حفظ",
    supportDev: "إذا وجدت هذا المشروع مفيداً، يمكنك شراء قهوة لي.", buyCoffee: "اشترِ لي قهوة ☕",
    shortcutTip: "اختصار: Alt+T للتبديل.", shortcutChange: "للتغيير، قم بزيارة",
    selectToTranslateTitle: "حدد للترجمة", selectToTranslateLabel: "الحالة",
    s2tTranslate: "ترجمة", s2tSpeak: "القراءة بصوت عالٍ (TTS)",
    statusOff: "إيقاف", statusOn: "تشغيل", shortcutSettings: "اختصارات",
    fullPageShortcut: "ترجمة الصفحة كاملة", editShortcuts: "تعديل",
    translationSettings: "إعدادات الترجمة",
    pluginSettings: "إعدادات الإضافة", uiLanguage: "لغة الواجهة",
    saveSettingsBtn: "حفظ الإعدادات",
    openSourceNotice: "هذا مشروع مفتوح المصدر.", memoryCacheLabel: "ذاكرة التخزين المؤقت للجلسة", memoryCacheTooltip: "يخزن الترجمات في الذاكرة للجلسة الحالية فقط دون حفظها على القرص.",
    welcomeTitle: "مرحباً!",
    welcomeP1: "هذا مترجم سريع مفتوح المصدر يعتمد على الذكاء الاصطناعي المدمج في Chrome.",
    welcomeP2: "تتم معالجة جميع الترجمات محليًا على جهازك لضمان الخصوصية الكاملة.",
    welcomeImportant: "مهم:",
    welcomeP3: "يتطلب الاستخدام لأول مرة تنزيل حزم الترجمة. قد تكون الترجمة الأولى بطيئة بعض الشيء.",
    welcomeNeverShow: "إغلاق وعدم العرض مرة أخرى",
    welcomeClose: "إغلاق",
    ttsSettings: "إعدادات القراءة الصوتية", ttsVoice: "الصوت", ttsRate: "السرعة", ttsPitch: "طبقة الصوت", ttsVolume: "مستوى الصوت"
  }
};

const I18N_PLACEHOLDERS = {
  en: {}, zh: {}, 'zh-Hant': {}, ja: {}, es: {}, fr: {}, de: {}, ru: {}, ar: {}
};

let currentTabId = null;
let currentMode = 'bilingual';
let isExtEnabled = true;

const $ = id => document.getElementById(id);
const apiStatus = $('apiStatus');
const sourceLang = $('sourceLang');
const targetLang = $('targetLang');
const modeTranslate = $('modeTranslate');
const modeBilingual = $('modeBilingual');
const translateBtn = $('translateBtn');
const restoreBtn = $('restoreBtn');
const statusMsg = $('statusMsg');
const pageStatus = $('pageStatus');
const translatedCount = $('translatedCount');

const masterSwitch = $('masterSwitch');
const uiLangSelect = $('uiLangSelect');
const saveSettingsBtn = $('saveSettingsBtn');
const settingsStatusMsg = $('settingsStatusMsg');
const backBtn = $('backBtn');
const s2tTranslateSwitch = $('s2tTranslateSwitch');
const hoverTranslateSwitch = $('hoverTranslateSwitch');
const youtubeDualSubsSwitch = $('youtubeDualSubsSwitch');
const ocrTranslateSwitch = $('ocrTranslateSwitch');
const ocrAutoCloseSwitch = $('ocrAutoCloseSwitch');
const ocrAutoCloseTime = $('ocrAutoCloseTime');
const closeAllOcrBtn = $('closeAllOcrBtn');

const ytSubColorMode = $('ytSubColorMode');
const ytSubColorField = $('ytSubColorField');
const ytSubColor = $('ytSubColor');
const ytSubOpacity = $('ytSubOpacity');
const ytSubOpacityVal = $('ytSubOpacityVal');
const ytSubPosition = $('ytSubPosition');

// New UI Elements
const swapLangBtn = $('swapLangBtn');
const modelDownloadContainer = $('modelDownloadContainer');
const modelProgressBar = $('modelProgressBar');
const modelDownloadText = $('modelDownloadText');
const s2tTriggerMode = $('s2tTriggerMode');
const showReaderCapsuleSwitch = $('showReaderCapsuleSwitch');
const useMemoryCacheSwitch = $('useMemoryCacheSwitch');
const excludedDomains = $('excludedDomains');

// TTS elements
const ttsVoiceSelect = $('ttsVoiceSelect');
const ttsRate = $('ttsRateSlider');
const ttsPitch = $('ttsPitchSlider');
const ttsVolume = $('ttsVolumeSlider');
const ttsRateVal = $('ttsRateVal');
const ttsPitchVal = $('ttsPitchVal');
const ttsVolumeVal = $('ttsVolumeVal');

// Engine & Custom LLM elements
const engineRadioChrome = $('engineRadioChrome');
const engineRadioCustom = $('engineRadioCustom');
const customEnginePanel = $('customEnginePanel');
const customApiUrl = $('customApiUrl');
const customModel = $('customModel');
const customApiKey = $('customApiKey');
const testCustomBtn = $('testCustomBtn');
const testStatusMsg = $('testStatusMsg');
const customConcurrency = $('customConcurrency');
const customConcurrencyVal = $('customConcurrencyVal');
const customChunkSize = $('customChunkSize');
const customChunkSizeVal = $('customChunkSizeVal');
const customPrompt = $('customPrompt');

// Custom LLM warning modal elements
const customWarningModal = $('customWarningModal');
const warningNeverShow = $('warningNeverShow');
const warningConfirmBtn = $('warningConfirmBtn');
const warningCancelBtn = $('warningCancelBtn');

// Quick Lookup elements
const itemQuickLookup = $('item-quickLookup');
const quickLookupSwitch = $('quickLookupSwitch');
const quickLookupFeatureEnabledSwitch = $('quickLookupFeatureEnabledSwitch');
const quickLookupSettingsBody = $('quickLookupSettingsBody');
const quickLookupClipboardSwitch = $('quickLookupClipboardSwitch');
const quickLookupEngineNano = $('quickLookupEngineNano');
const quickLookupEngineCustom = $('quickLookupEngineCustom');
const quickLookupCustomHint = $('quickLookupCustomHint');
const quickLookupCustomHintText = $('quickLookupCustomHintText');
const quickLookupNanoPanel = $('quickLookupNanoPanel');
const nanoAvailabilityBadge = $('nanoAvailabilityBadge');
const refreshNanoStatusBtn = $('refreshNanoStatusBtn');
const downloadNanoBtn = $('downloadNanoBtn');
const nanoInternalsHint = $('nanoInternalsHint');
const nanoDownloadContainer = $('nanoDownloadContainer');
const nanoProgressBar = $('nanoProgressBar');
const nanoDownloadText = $('nanoDownloadText');
const quickLookupLength = $('quickLookupLength');
const nanoTempSlider = $('nanoTempSlider');
const nanoTempVal = $('nanoTempVal');
const nanoTopKSlider = $('nanoTopKSlider');
const nanoTopKVal = $('nanoTopKVal');
const resetNanoParamsBtn = $('resetNanoParamsBtn');
const nanoDownloadModal = $('nanoDownloadModal');
const nanoCancelDownloadBtn = $('nanoCancelDownloadBtn');
const nanoConfirmDownloadBtn = $('nanoConfirmDownloadBtn');
const quickLookupOnlineDictSwitch = $('quickLookupOnlineDictSwitch');
const showQuickLookupIntroBtn = $('showQuickLookupIntroBtn');
const offlineDictEnStatus = $('offlineDictEnStatus');
const offlineDictEnDownloadBtn = $('offlineDictEnDownloadBtn');
const offlineDictEnDeleteBtn = $('offlineDictEnDeleteBtn');
const offlineDictJaStatus = $('offlineDictJaStatus');
const offlineDictJaDownloadBtn = $('offlineDictJaDownloadBtn');
const offlineDictJaDeleteBtn = $('offlineDictJaDeleteBtn');
const offlineDictDownloadContainer = $('offlineDictDownloadContainer');
const offlineDictProgressBar = $('offlineDictProgressBar');
const offlineDictDownloadText = $('offlineDictDownloadText');
const quickLookupIntroModal = $('quickLookupIntroModal');
const qlIntroCancelBtn = $('qlIntroCancelBtn');
const qlIntroConfirmBtn = $('qlIntroConfirmBtn');
const onlineDictConsentModal = $('onlineDictConsentModal');
const onlineDictCancelBtn = $('onlineDictCancelBtn');
const onlineDictConfirmBtn = $('onlineDictConfirmBtn');

let nanoModelLimits = { defaultTemp: 0.3, maxTemp: 2.0, defaultTopK: 3, maxTopK: 128 };
let nanoStatusPollTimer = null;

// ── Populate language selects ─────────────────────────

function populateLanguages() {
  const autoOpt = new Option('Auto Detect', 'auto');
  autoOpt.setAttribute('data-i18n', 'autoDetect');
  sourceLang.appendChild(autoOpt);
  for (const [code, name] of LANGUAGES) {
    sourceLang.appendChild(new Option(name, code));
    targetLang.appendChild(new Option(name, code));
  }
  sourceLang.value = 'en';
  
  let browserLang = navigator.language || 'en';
  if (browserLang.startsWith('zh')) {
    targetLang.value = browserLang.toLowerCase() === 'zh-tw' || browserLang.toLowerCase() === 'zh-hk' ? 'zh-Hant' : 'zh';
  } else {
    const shortCode = browserLang.split('-')[0];
    const match = LANGUAGES.find(l => l[0] === shortCode);
    targetLang.value = match ? shortCode : 'zh';
  }
}

// ── Populate TTS voices ──────────────────────────────

async function populateTtsVoices() {
  return new Promise((resolve) => {
    chrome.tts.getVoices((voices) => {
      if (!ttsVoiceSelect) {
        resolve();
        return;
      }
      ttsVoiceSelect.replaceChildren(new Option('System Default', ''));
      
      voices.sort((a, b) => {
        const langA = a.lang || '';
        const langB = b.lang || '';
        if (langA !== langB) return langA.localeCompare(langB);
        return (a.voiceName || '').localeCompare(b.voiceName || '');
      });
      
      for (const voice of voices) {
        if (voice.voiceName) {
          const label = `${voice.voiceName} (${voice.lang || 'unknown'})`;
          ttsVoiceSelect.appendChild(new Option(label, voice.voiceName));
        }
      }
      resolve();
    });
  });
}

// ── Init ──────────────────────────────────────────────

async function init() {
  populateLanguages();
  await populateTtsVoices();

  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tabs[0]) {
    showStatus('Could not get current tab', 'error');
    return;
  }
  currentTabId = tabs[0].id;

  $('btnSettings').addEventListener('click', () => {
    const isSettings = !document.getElementById('settingsTab').hidden;
    switchTab(isSettings ? 'translate' : 'settings');
  });

  const settingsHeaderBackBtn = $('settingsHeaderBackBtn');
  if (settingsHeaderBackBtn) {
    settingsHeaderBackBtn.addEventListener('click', () => switchTab('translate'));
  }

  await checkTranslatorApi();
  const saved = await chrome.storage.local.get([
    'isEnabled', 'uiLang', 'sourceLang', 'targetLang', 'mode', 
    's2tTranslate', 'hoverTranslate', 'youtubeDualSubs', 'ocrTranslate', 'ocrAutoClose', 'ocrAutoCloseTime', 'ocrFontColor', 'ytSubColorMode', 'ytSubColor', 'ytSubOpacity', 'ytSubPosition', 'totalTranslates', 'hideWelcome', 'selectToTranslate',
    'ttsVoice', 'ttsRate', 'ttsPitch', 'ttsVolume',
    'translationEngine', 'customApiUrl', 'customModel', 'customApiKey', 'customConcurrency', 'customChunkSize', 'customPrompt', 'hideCustomModelWarning',
    's2tTriggerMode', 'showReaderCapsule', 'useMemoryCache', 'excludedDomains',
    'quickLookupFeatureEnabled', 'quickLookupActive', 'quickLookupClipboard', 'quickLookupEngine', 'quickLookupLength', 'nanoTemperature', 'nanoTopK', 'quickLookupIntroAck', 'quickLookupOnlineDict'
  ]);
  
  if (saved.totalTranslates) {
    const el = $('totalTranslateCount');
    if (el) el.textContent = saved.totalTranslates;
  }

  if (saved.isEnabled !== undefined) {
    isExtEnabled = saved.isEnabled;
    masterSwitch.checked = isExtEnabled;
  }
  updateEnableState();

  if (saved.uiLang) {
    uiLangSelect.value = saved.uiLang;
    applyI18n(saved.uiLang);
  } else {
    const lang = (navigator.language || 'en').startsWith('zh') ? 'zh' : 'en';
    uiLangSelect.value = lang;
    applyI18n(lang);
  }

  if (saved.sourceLang) sourceLang.value = saved.sourceLang;
  if (saved.targetLang) {
    targetLang.value = saved.targetLang;
  }
  setMode(saved.mode || 'bilingual');

  // Engine settings load
  const engine = saved.translationEngine || 'chrome';
  if (engine === 'custom') {
    if (engineRadioCustom) engineRadioCustom.checked = true;
    if (customEnginePanel) customEnginePanel.hidden = false;
  } else {
    if (engineRadioChrome) engineRadioChrome.checked = true;
    if (customEnginePanel) customEnginePanel.hidden = true;
  }
  if (customApiUrl && saved.customApiUrl !== undefined) customApiUrl.value = saved.customApiUrl;
  if (customModel && saved.customModel !== undefined) customModel.value = saved.customModel;
  if (customApiKey && saved.customApiKey !== undefined) customApiKey.value = saved.customApiKey;
  if (customConcurrency && saved.customConcurrency !== undefined) {
    customConcurrency.value = saved.customConcurrency;
    if (customConcurrencyVal) customConcurrencyVal.textContent = saved.customConcurrency;
  }
  if (customChunkSize && saved.customChunkSize !== undefined) {
    customChunkSize.value = saved.customChunkSize;
    if (customChunkSizeVal) customChunkSizeVal.textContent = saved.customChunkSize;
  }
  if (customPrompt && saved.customPrompt !== undefined) customPrompt.value = saved.customPrompt;
  
  // Set switches state with legacy selectToTranslate migration
  let s2tTrans = saved.s2tTranslate;
  if (s2tTrans === undefined) {
    s2tTrans = saved.selectToTranslate !== undefined ? saved.selectToTranslate : 'on';
  }
  s2tTranslateSwitch.checked = (s2tTrans === 'on');
  hoverTranslateSwitch.checked = (saved.hoverTranslate === 'on');
  youtubeDualSubsSwitch.checked = (saved.youtubeDualSubs === 'on');
  
  if (ocrTranslateSwitch) ocrTranslateSwitch.checked = (saved.ocrTranslate === 'on');
  const ocrBilingualSwitch = $('ocrBilingualSwitch');
  if (ocrBilingualSwitch) ocrBilingualSwitch.checked = (saved.ocrBilingual !== 'off'); // default on
  if (ocrAutoCloseSwitch) ocrAutoCloseSwitch.checked = (saved.ocrAutoClose === 'on');
  if (ocrAutoCloseTime && saved.ocrAutoCloseTime !== undefined) ocrAutoCloseTime.value = saved.ocrAutoCloseTime;
  
  const ocrFontColor = $('ocrFontColor');
  if (ocrFontColor && saved.ocrFontColor !== undefined) ocrFontColor.value = saved.ocrFontColor;
  
  const ocrOpacitySlider = $('ocrOpacitySlider');
  const ocrOpacityVal = $('ocrOpacityVal');
  if (ocrOpacitySlider && saved.ocrOpacity) {
    ocrOpacitySlider.value = saved.ocrOpacity;
    if (ocrOpacityVal) ocrOpacityVal.textContent = saved.ocrOpacity;
  }
  
  ytSubColorMode.value = saved.ytSubColorMode || 'inherit';
  ytSubColorField.hidden = ytSubColorMode.value === 'inherit';
  if (saved.ytSubColor) ytSubColor.value = saved.ytSubColor;
  if (saved.ytSubOpacity) {
    ytSubOpacity.value = saved.ytSubOpacity;
    if (ytSubOpacityVal) ytSubOpacityVal.textContent = saved.ytSubOpacity;
  }
  if (saved.ytSubPosition) ytSubPosition.value = saved.ytSubPosition;
  
  // TTS Settings load
  if (saved.ttsVoice !== undefined) ttsVoiceSelect.value = saved.ttsVoice;
  if (saved.ttsRate !== undefined) {
    ttsRate.value = saved.ttsRate;
    ttsRateVal.textContent = saved.ttsRate;
  }
  if (saved.ttsPitch !== undefined) {
    ttsPitch.value = saved.ttsPitch;
    ttsPitchVal.textContent = saved.ttsPitch;
  }
  if (saved.ttsVolume !== undefined) {
    ttsVolume.value = saved.ttsVolume;
    ttsVolumeVal.textContent = saved.ttsVolume;
  }

  // Load new feature settings
  if (s2tTriggerMode && saved.s2tTriggerMode) s2tTriggerMode.value = saved.s2tTriggerMode;
  if (showReaderCapsuleSwitch && saved.showReaderCapsule !== undefined) {
    showReaderCapsuleSwitch.checked = saved.showReaderCapsule;
  }
  if (useMemoryCacheSwitch) {
    useMemoryCacheSwitch.checked = (saved.useMemoryCache !== false);
  }
  if (excludedDomains && saved.excludedDomains !== undefined) {
    excludedDomains.value = saved.excludedDomains;
  }

  // Load Quick Lookup settings & sync Optional Features visibility
  const qlFeatureEnabled = saved.quickLookupFeatureEnabled === true;
  if (quickLookupFeatureEnabledSwitch) quickLookupFeatureEnabledSwitch.checked = qlFeatureEnabled;
  if (quickLookupSwitch) quickLookupSwitch.checked = (saved.quickLookupActive !== false);
  syncQuickLookupVisibility(qlFeatureEnabled);

  const qlEngine = saved.quickLookupEngine === 'custom' ? 'custom' : 'nano';
  if (qlEngine === 'custom' && quickLookupEngineCustom) {
    quickLookupEngineCustom.checked = true;
  } else if (quickLookupEngineNano) {
    quickLookupEngineNano.checked = true;
  }
  syncQuickLookupEngineUI(qlEngine);

  if (quickLookupLength && saved.quickLookupLength) {
    quickLookupLength.value = saved.quickLookupLength;
  }
  if (nanoTempSlider) {
    const temp = saved.nanoTemperature !== undefined ? saved.nanoTemperature : 0.3;
    nanoTempSlider.value = temp;
    if (nanoTempVal) nanoTempVal.textContent = String(temp);
  }
  if (nanoTopKSlider) {
    const topK = saved.nanoTopK !== undefined ? saved.nanoTopK : 3;
    nanoTopKSlider.value = topK;
    if (nanoTopKVal) nanoTopKVal.textContent = String(topK);
  }

  if (quickLookupClipboardSwitch) {
    let hasClipPerm = false;
    try {
      hasClipPerm = await chrome.permissions.contains({ permissions: ['clipboardRead'] });
    } catch (e) {}
    quickLookupClipboardSwitch.checked = Boolean(saved.quickLookupClipboard && hasClipPerm);
  }
  if (quickLookupOnlineDictSwitch) {
    quickLookupOnlineDictSwitch.checked = saved.quickLookupOnlineDict === true;
  }

  await refreshNanoStatus();
  await refreshOfflineDictStatus();

  await refreshStatus();

  translateBtn.addEventListener('click', onTranslate);
  restoreBtn.addEventListener('click', onRestore);
  const openManualTranslateBtn = $('openManualTranslateBtn');
  if (openManualTranslateBtn) {
    openManualTranslateBtn.addEventListener('click', async () => {
      saveSettings();
      try {
        await sendToTab({
          action: 'open_manual_translator',
          sourceLang: sourceLang.value,
          targetLang: targetLang.value,
          uiLang: uiLangSelect ? uiLangSelect.value : 'en'
        });
        window.close();
      } catch (err) {
        chrome.windows.create({
          url: chrome.runtime.getURL('popup/manual.html'),
          type: 'popup',
          width: 420,
          height: 500
        });
        window.close();
      }
    });
  }
  modeTranslate.addEventListener('click', () => setMode('translate-only'));
  modeBilingual.addEventListener('click', () => setMode('bilingual'));
  sourceLang.addEventListener('change', saveSettings);
  targetLang.addEventListener('change', saveSettings);

  // Settings
  const settingsForm = $('settingsForm');
  if (settingsForm) {
    settingsForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      await onSaveSettings();
    });
  } else {
    saveSettingsBtn.addEventListener('click', onSaveSettings);
  }
  backBtn.addEventListener('click', () => switchTab('translate'));

  const toggleApiKeyBtn = $('toggleApiKeyBtn');
  if (toggleApiKeyBtn && customApiKey) {
    toggleApiKeyBtn.addEventListener('click', () => {
      const reveal = customApiKey.type === 'password';
      customApiKey.type = reveal ? 'text' : 'password';
      toggleApiKeyBtn.setAttribute('aria-pressed', String(reveal));
      toggleApiKeyBtn.setAttribute('aria-label', reveal ? 'Hide API key' : 'Show API key');
      toggleApiKeyBtn.textContent = reveal ? '🙈' : '👁';
    });
  }

  ttsRate.addEventListener('input', () => { ttsRateVal.textContent = ttsRate.value; });
  ttsPitch.addEventListener('input', () => { ttsPitchVal.textContent = ttsPitch.value; });
  ttsVolume.addEventListener('input', () => { ttsVolumeVal.textContent = ttsVolume.value; });
  
  uiLangSelect.addEventListener('change', () => {
    applyI18n(uiLangSelect.value);
  });
  
  masterSwitch.addEventListener('change', async (e) => {
    isExtEnabled = e.target.checked;
    await chrome.storage.local.set({ isEnabled: isExtEnabled });
    updateEnableState();
    if (!isExtEnabled) {
      try {
        await sendToTab({ action: 'restore' });
      } catch (err) {}
    }
  });

  s2tTranslateSwitch.addEventListener('change', async (e) => {
    const val = e.target.checked ? 'on' : 'off';
    await chrome.storage.local.set({ s2tTranslate: val });
  });

  if (swapLangBtn) {
    swapLangBtn.addEventListener('click', () => {
      const srcVal = sourceLang.value;
      const tgtVal = targetLang.value;
      if (srcVal === 'auto') return;
      sourceLang.value = tgtVal;
      targetLang.value = srcVal;
      saveSettings();
    });
  }

  if (s2tTriggerMode) {
    s2tTriggerMode.addEventListener('change', async (e) => {
      await chrome.storage.local.set({ s2tTriggerMode: e.target.value });
    });
  }

  if (showReaderCapsuleSwitch) {
    showReaderCapsuleSwitch.addEventListener('change', async (e) => {
      await chrome.storage.local.set({ showReaderCapsule: e.target.checked });
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab) chrome.tabs.sendMessage(tab.id, { action: 'update_capsule_visibility', show: e.target.checked }).catch(() => {});
    });
  }

  if (useMemoryCacheSwitch) {
    useMemoryCacheSwitch.addEventListener('change', async (e) => {
      const enabled = e.target.checked;
      await chrome.storage.local.set({ useMemoryCache: enabled });
      if (!enabled) {
        chrome.runtime.sendMessage({ type: 'clearMemoryCache' }).catch(() => {});
      }
    });
  }

  if (excludedDomains) {
    excludedDomains.addEventListener('input', async (e) => {
      await chrome.storage.local.set({ excludedDomains: e.target.value });
    });
  }

  hoverTranslateSwitch.addEventListener('change', async (e) => {
    const val = e.target.checked ? 'on' : 'off';
    await chrome.storage.local.set({ hoverTranslate: val });
  });

  youtubeDualSubsSwitch.addEventListener('change', async (e) => {
    const val = e.target.checked ? 'on' : 'off';
    await chrome.storage.local.set({ youtubeDualSubs: val });
  });
  
  if (ocrTranslateSwitch) {
    ocrTranslateSwitch.addEventListener('change', async (e) => {
      const val = e.target.checked ? 'on' : 'off';
      await chrome.storage.local.set({ ocrTranslate: val });
    });
  }

  if (ocrBilingualSwitch) {
    ocrBilingualSwitch.addEventListener('change', async (e) => {
      const val = e.target.checked ? 'on' : 'off';
      await chrome.storage.local.set({ ocrBilingual: val });
    });
  }

  if (ocrAutoCloseSwitch) {
    ocrAutoCloseSwitch.addEventListener('change', async (e) => {
      const val = e.target.checked ? 'on' : 'off';
      await chrome.storage.local.set({ ocrAutoClose: val });
    });
  }

  if (ocrAutoCloseTime) {
    ocrAutoCloseTime.addEventListener('input', async (e) => {
      await chrome.storage.local.set({ ocrAutoCloseTime: e.target.value });
    });
  }
  
  if (ocrFontColor) {
    ocrFontColor.addEventListener('input', async (e) => {
      await chrome.storage.local.set({ ocrFontColor: e.target.value });
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tabs[0]) chrome.tabs.sendMessage(tabs[0].id, { action: "update_ocr_font_color", color: e.target.value });
    });
  }
  
  if (ocrOpacitySlider) {
    ocrOpacitySlider.addEventListener('input', async (e) => {
      if (ocrOpacityVal) ocrOpacityVal.textContent = e.target.value;
      await chrome.storage.local.set({ ocrOpacity: e.target.value });
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tabs[0]) chrome.tabs.sendMessage(tabs[0].id, { action: "update_ocr_opacity", opacity: e.target.value });
    });
  }
  
  if (closeAllOcrBtn) {
    closeAllOcrBtn.addEventListener('click', async () => {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, { action: "close_all_ocr" });
      }
    });
  }



  ytSubColorMode.addEventListener('change', async (e) => {
    ytSubColorField.hidden = e.target.value === 'inherit';
    await chrome.storage.local.set({ ytSubColorMode: e.target.value });
  });

  ytSubColor.addEventListener('input', async (e) => {
    await chrome.storage.local.set({ ytSubColor: e.target.value });
  });
  
  ytSubOpacity.addEventListener('input', async (e) => {
    if (ytSubOpacityVal) ytSubOpacityVal.textContent = e.target.value;
    await chrome.storage.local.set({ ytSubOpacity: e.target.value });
  });
  
  ytSubPosition.addEventListener('change', async (e) => {
    await chrome.storage.local.set({ ytSubPosition: e.target.value });
  });

  document.querySelectorAll('.chrome-link, .shortcut-link').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const targetUrl = link.dataset.url || 'chrome://extensions/shortcuts';
      chrome.tabs.create({ url: targetUrl });
    });
  });

  // Custom LLM sliders
  if (customConcurrency) {
    customConcurrency.addEventListener('input', () => {
      if (customConcurrencyVal) customConcurrencyVal.textContent = customConcurrency.value;
    });
  }
  if (customChunkSize) {
    customChunkSize.addEventListener('input', () => {
      if (customChunkSizeVal) customChunkSizeVal.textContent = customChunkSize.value;
    });
  }

  // Engine radio options
  if (engineRadioChrome) {
    engineRadioChrome.addEventListener('change', async () => {
      if (engineRadioChrome.checked) {
        if (customEnginePanel) customEnginePanel.hidden = true;
        await chrome.storage.local.set({ translationEngine: 'chrome' });
        await checkTranslatorApi();
      }
    });
  }

  if (engineRadioCustom) {
    engineRadioCustom.addEventListener('change', async () => {
      if (engineRadioCustom.checked) {
        const warnData = await chrome.storage.local.get(['hideCustomModelWarning']);
        if (!warnData.hideCustomModelWarning && customWarningModal) {
          customWarningModal.showModal();
        } else {
          if (customEnginePanel) customEnginePanel.hidden = false;
          await chrome.storage.local.set({ translationEngine: 'custom' });
          await checkTranslatorApi();
        }
      }
    });
  }

  const revertToChromeEngine = () => {
    if (engineRadioChrome) engineRadioChrome.checked = true;
    if (customEnginePanel) customEnginePanel.hidden = true;
  };

  if (customWarningModal) {
    customWarningModal.addEventListener('cancel', revertToChromeEngine);
  }

  // Warning modal buttons
  if (warningCancelBtn) {
    warningCancelBtn.addEventListener('click', () => {
      if (customWarningModal?.open) customWarningModal.close();
      revertToChromeEngine();
    });
  }

  if (warningConfirmBtn) {
    warningConfirmBtn.addEventListener('click', async () => {
      if (customWarningModal?.open) customWarningModal.close();
      if (warningNeverShow && warningNeverShow.checked) {
        await chrome.storage.local.set({ hideCustomModelWarning: true });
      }
      if (engineRadioCustom) engineRadioCustom.checked = true;
      if (customEnginePanel) customEnginePanel.hidden = false;
      await chrome.storage.local.set({ translationEngine: 'custom' });
      await checkTranslatorApi();
    });
  }

  // Quick Lookup settings listeners
  let introOpenedManually = false;

  if (quickLookupFeatureEnabledSwitch) {
    quickLookupFeatureEnabledSwitch.addEventListener('change', async (e) => {
      const enabled = e.target.checked;
      if (enabled) {
        const ackData = await chrome.storage.local.get(['quickLookupIntroAck']);
        if (!ackData.quickLookupIntroAck && quickLookupIntroModal) {
          introOpenedManually = false;
          quickLookupIntroModal.showModal();
          return;
        }
      }
      await chrome.storage.local.set({ quickLookupFeatureEnabled: enabled });
      syncQuickLookupVisibility(enabled);
    });
  }

  if (showQuickLookupIntroBtn && quickLookupIntroModal) {
    showQuickLookupIntroBtn.addEventListener('click', () => {
      introOpenedManually = true;
      quickLookupIntroModal.showModal();
    });
  }

  const cancelQuickLookupIntro = async () => {
    if (!introOpenedManually && quickLookupFeatureEnabledSwitch) {
      quickLookupFeatureEnabledSwitch.checked = false;
      await chrome.storage.local.set({ quickLookupFeatureEnabled: false });
      syncQuickLookupVisibility(false);
    }
  };

  if (quickLookupIntroModal) {
    quickLookupIntroModal.addEventListener('cancel', cancelQuickLookupIntro);
  }
  if (qlIntroCancelBtn) {
    qlIntroCancelBtn.addEventListener('click', async () => {
      if (quickLookupIntroModal?.open) quickLookupIntroModal.close();
      await cancelQuickLookupIntro();
    });
  }
  if (qlIntroConfirmBtn) {
    qlIntroConfirmBtn.addEventListener('click', async () => {
      if (quickLookupIntroModal?.open) quickLookupIntroModal.close();
      if (!introOpenedManually && quickLookupFeatureEnabledSwitch) {
        quickLookupFeatureEnabledSwitch.checked = true;
        await chrome.storage.local.set({ quickLookupIntroAck: true, quickLookupFeatureEnabled: true });
        syncQuickLookupVisibility(true);
      } else {
        await chrome.storage.local.set({ quickLookupIntroAck: true });
      }
    });
  }

  if (quickLookupOnlineDictSwitch) {
    quickLookupOnlineDictSwitch.addEventListener('change', async (e) => {
      const wantEnable = e.target.checked;
      if (wantEnable) {
        if (onlineDictConsentModal) {
          onlineDictConsentModal.showModal();
          return;
        }
        await chrome.storage.local.set({ quickLookupOnlineDict: true });
      } else {
        await chrome.storage.local.set({ quickLookupOnlineDict: false });
      }
    });
  }

  const revertOnlineDict = async () => {
    if (quickLookupOnlineDictSwitch) quickLookupOnlineDictSwitch.checked = false;
    await chrome.storage.local.set({ quickLookupOnlineDict: false });
  };

  if (onlineDictConsentModal) {
    onlineDictConsentModal.addEventListener('cancel', revertOnlineDict);
  }
  if (onlineDictCancelBtn) {
    onlineDictCancelBtn.addEventListener('click', async () => {
      if (onlineDictConsentModal?.open) onlineDictConsentModal.close();
      await revertOnlineDict();
    });
  }
  if (onlineDictConfirmBtn) {
    onlineDictConfirmBtn.addEventListener('click', async () => {
      // Request permission dynamically inside synchronous user click before closing/awaiting
      let granted = true;
      try {
        granted = await chrome.permissions.request({
          origins: ['https://api.dictionaryapi.dev/*', 'https://api.datamuse.com/*', 'https://jisho.org/*']
        });
      } catch (e) {
        granted = true; // Fallback if origins are already covered by host_permissions
      }
      if (onlineDictConsentModal?.open) onlineDictConsentModal.close();
      if (!granted) {
        await revertOnlineDict();
        showSettingsNotice('Dictionary API permission was declined.', 'error');
        return;
      }
      if (quickLookupOnlineDictSwitch) quickLookupOnlineDictSwitch.checked = true;
      await chrome.storage.local.set({ quickLookupOnlineDict: true });
      showSettingsNotice('Online Dictionary Calibration enabled.', 'success');
    });
  }

  const triggerOfflineDictDownload = (packId) => {
    const origins = packId === 'en_ipa'
      ? ['https://cdn.jsdelivr.net/*']
      : ['https://api.github.com/*', 'https://github.com/*', 'https://objects.githubusercontent.com/*'];
    // Dynamic permission check/request within click gesture
    Promise.resolve()
      .then(() => chrome.permissions.request({ origins }).catch(() => true))
      .then((granted) => {
        if (granted === false) {
          showSettingsNotice('Download permission was declined.', 'error');
          return;
        }
        if (offlineDictDownloadContainer) offlineDictDownloadContainer.hidden = false;
        if (offlineDictProgressBar) offlineDictProgressBar.value = 0;
        if (offlineDictDownloadText) offlineDictDownloadText.textContent = `Starting ${packId === 'en_ipa' ? 'English IPA' : 'Japanese JMdict'} download...`;
        if (offlineDictEnDownloadBtn) offlineDictEnDownloadBtn.disabled = true;
        if (offlineDictJaDownloadBtn) offlineDictJaDownloadBtn.disabled = true;
        chrome.runtime.sendMessage({ type: 'downloadOfflineDict', packId }).catch((err) => {
          showSettingsNotice(err?.message || 'Offline dictionary download failed.', 'error');
          refreshOfflineDictStatus();
        });
      });
  };

  if (offlineDictEnDownloadBtn) {
    offlineDictEnDownloadBtn.addEventListener('click', () => triggerOfflineDictDownload('en_ipa'));
  }
  if (offlineDictJaDownloadBtn) {
    offlineDictJaDownloadBtn.addEventListener('click', () => triggerOfflineDictDownload('ja_jmdict'));
  }

  const handleClearOfflineDict = async (packId) => {
    try {
      await chrome.runtime.sendMessage({ type: 'clearOfflineDict', packId });
      await refreshOfflineDictStatus();
      showSettingsNotice('Offline dictionary pack removed.', 'success');
    } catch (err) {
      showSettingsNotice(err?.message || 'Failed to remove dictionary pack.', 'error');
    }
  };

  if (offlineDictEnDeleteBtn) {
    offlineDictEnDeleteBtn.addEventListener('click', () => handleClearOfflineDict('en_ipa'));
  }
  if (offlineDictJaDeleteBtn) {
    offlineDictJaDeleteBtn.addEventListener('click', () => handleClearOfflineDict('ja_jmdict'));
  }

  chrome.runtime.onMessage.addListener((msg) => {
    if (!msg || msg.type !== 'offlineDictProgress') return;
    if (offlineDictDownloadContainer) offlineDictDownloadContainer.hidden = false;
    if (offlineDictProgressBar && typeof msg.percent === 'number') {
      offlineDictProgressBar.value = msg.percent;
    }
    const label = msg.packId === 'en_ipa' ? 'English US IPA' : 'Japanese JMdict';
    if (msg.stage === 'error') {
      if (offlineDictDownloadContainer) offlineDictDownloadContainer.hidden = true;
      showSettingsNotice(`${label} failed: ${msg.error || 'Unknown error'}`, 'error');
      refreshOfflineDictStatus();
      return;
    }
    if (msg.stage === 'done') {
      if (offlineDictProgressBar) offlineDictProgressBar.value = 100;
      if (offlineDictDownloadText) offlineDictDownloadText.textContent = `${label} installed!`;
      setTimeout(() => {
        if (offlineDictDownloadContainer) offlineDictDownloadContainer.hidden = true;
      }, 1500);
      showSettingsNotice(`${label} offline dictionary installed!`, 'success');
      refreshOfflineDictStatus();
      return;
    }
    const stageText = msg.stage === 'indexing' ? 'Indexing' : (msg.stage === 'extracting' ? 'Extracting' : 'Downloading');
    if (offlineDictDownloadText) {
      offlineDictDownloadText.textContent = `${stageText} ${label}... ${msg.percent || 0}%`;
    }
  });

  if (quickLookupSwitch) {
    quickLookupSwitch.addEventListener('change', async (e) => {
      await chrome.storage.local.set({ quickLookupActive: e.target.checked });
    });
  }

  if (quickLookupClipboardSwitch) {
    quickLookupClipboardSwitch.addEventListener('change', async (e) => {
      const wantEnable = e.target.checked;
      if (wantEnable) {
        try {
          const granted = await chrome.permissions.request({ permissions: ['clipboardRead'] });
          if (!granted) {
            quickLookupClipboardSwitch.checked = false;
            await chrome.storage.local.set({ quickLookupClipboard: false });
            showSettingsNotice('Clipboard permission was not granted.', 'error');
            return;
          }
          await chrome.storage.local.set({ quickLookupClipboard: true });
        } catch (err) {
          quickLookupClipboardSwitch.checked = false;
          await chrome.storage.local.set({ quickLookupClipboard: false });
          showSettingsNotice(err.message || 'Clipboard permission request failed.', 'error');
        }
      } else {
        await chrome.storage.local.set({ quickLookupClipboard: false });
        try {
          await chrome.permissions.remove({ permissions: ['clipboardRead'] });
        } catch (err) {}
      }
    });
  }

  if (quickLookupEngineNano) {
    quickLookupEngineNano.addEventListener('change', async () => {
      if (quickLookupEngineNano.checked) {
        await chrome.storage.local.set({ quickLookupEngine: 'nano' });
        syncQuickLookupEngineUI('nano');
      }
    });
  }

  if (quickLookupEngineCustom) {
    quickLookupEngineCustom.addEventListener('change', async () => {
      if (quickLookupEngineCustom.checked) {
        await chrome.storage.local.set({ quickLookupEngine: 'custom' });
        syncQuickLookupEngineUI('custom');
      }
    });
  }

  if (quickLookupLength) {
    quickLookupLength.addEventListener('change', async (e) => {
      await chrome.storage.local.set({ quickLookupLength: e.target.value });
      chrome.runtime.sendMessage({ type: 'invalidateQuickLookup' }).catch(() => {});
    });
  }

  if (nanoTempSlider) {
    nanoTempSlider.addEventListener('input', () => {
      if (nanoTempVal) nanoTempVal.textContent = nanoTempSlider.value;
    });
    nanoTempSlider.addEventListener('change', async () => {
      await chrome.storage.local.set({ nanoTemperature: parseFloat(nanoTempSlider.value) });
      chrome.runtime.sendMessage({ type: 'invalidateQuickLookup' }).catch(() => {});
    });
  }

  if (nanoTopKSlider) {
    nanoTopKSlider.addEventListener('input', () => {
      if (nanoTopKVal) nanoTopKVal.textContent = nanoTopKSlider.value;
    });
    nanoTopKSlider.addEventListener('change', async () => {
      await chrome.storage.local.set({ nanoTopK: parseInt(nanoTopKSlider.value, 10) });
      chrome.runtime.sendMessage({ type: 'invalidateQuickLookup' }).catch(() => {});
    });
  }

  if (resetNanoParamsBtn) {
    resetNanoParamsBtn.addEventListener('click', async () => {
      const defTemp = Math.min(0.3, nanoModelLimits.maxTemp);
      const defTopK = Math.min(nanoModelLimits.defaultTopK || 3, nanoModelLimits.maxTopK);
      if (nanoTempSlider) nanoTempSlider.value = defTemp;
      if (nanoTempVal) nanoTempVal.textContent = String(defTemp);
      if (nanoTopKSlider) nanoTopKSlider.value = defTopK;
      if (nanoTopKVal) nanoTopKVal.textContent = String(defTopK);
      if (quickLookupLength) quickLookupLength.value = 'standard';
      await chrome.storage.local.set({
        nanoTemperature: defTemp,
        nanoTopK: defTopK,
        quickLookupLength: 'standard'
      });
      chrome.runtime.sendMessage({ type: 'invalidateQuickLookup' }).catch(() => {});
      showSettingsNotice('Quick Lookup parameters reset to defaults.', 'success');
    });
  }

  if (refreshNanoStatusBtn) {
    refreshNanoStatusBtn.addEventListener('click', () => refreshNanoStatus());
  }

  if (downloadNanoBtn) {
    downloadNanoBtn.addEventListener('click', async () => {
      const status = await getNanoAvailability();
      if (status === 'available') {
        downloadNanoBtn.disabled = true;
        downloadNanoBtn.textContent = 'Warming up...';
        try {
          const resp = await chrome.runtime.sendMessage({ type: 'warmUpNano' });
          showSettingsNotice(resp?.ok ? 'Gemini Nano session ready.' : (resp?.error || 'Warm-up failed.'), resp?.ok ? 'success' : 'error');
        } catch (err) {
          showSettingsNotice(err.message || 'Warm-up failed.', 'error');
        } finally {
          await refreshNanoStatus();
        }
        return;
      }
      if (nanoDownloadModal && !nanoDownloadModal.open) {
        nanoDownloadModal.showModal();
      }
    });
  }

  if (nanoCancelDownloadBtn) {
    nanoCancelDownloadBtn.addEventListener('click', () => {
      if (nanoDownloadModal?.open) nanoDownloadModal.close();
    });
  }

  if (nanoConfirmDownloadBtn) {
    nanoConfirmDownloadBtn.addEventListener('click', async () => {
      if (nanoDownloadModal?.open) nanoDownloadModal.close();
      await triggerNanoDownloadInPopup();
    });
  }

  // Test Custom LLM connection
  if (testCustomBtn) {
    testCustomBtn.addEventListener('click', async () => {
      testCustomBtn.disabled = true;
      testStatusMsg.textContent = 'Testing connection...';
      testStatusMsg.style.color = 'var(--accent)';

      try {
        const resp = await chrome.runtime.sendMessage({
          type: 'testCustomLLM',
          apiUrl: customApiUrl ? customApiUrl.value : 'http://localhost:11434/v1',
          apiKey: customApiKey ? customApiKey.value : '',
          model: customModel ? customModel.value : 'qwen2.5:7b'
        });
        if (resp && resp.ok) {
          testStatusMsg.textContent = `✓ OK (${resp.latency}ms): "${resp.translation ? resp.translation.slice(0, 30) : ''}"`;
          testStatusMsg.style.color = 'var(--success-text)';
        } else {
          testStatusMsg.textContent = `✗ Failed: ${resp ? resp.error : 'Unknown'}`;
          testStatusMsg.style.color = 'var(--danger-text)';
        }
      } catch (err) {
        testStatusMsg.textContent = `✗ Error: ${err.message}`;
        testStatusMsg.style.color = 'var(--danger-text)';
      } finally {
        testCustomBtn.disabled = false;
      }
    });
  }

  // Show welcome modal if not hidden
  if (!saved.hideWelcome) {
    const welcomeModal = $('welcomeModal');
    if (welcomeModal) {
      welcomeModal.showModal();
      $('welcomeClose').addEventListener('click', () => {
        welcomeModal.close();
      });
      $('welcomeNeverShow').addEventListener('click', () => {
        welcomeModal.close();
        chrome.storage.local.set({ hideWelcome: true });
      });
    }
  }
}

function updateEnableState() {
  document.body.classList.toggle('disabled-ext', !isExtEnabled);
}

function applyI18n(lang) {
  const dict = I18N[lang] || I18N['en'];
  const pDict = I18N_PLACEHOLDERS[lang] || I18N_PLACEHOLDERS['en'];
  const enDict = I18N['en'];
  const enPDict = I18N_PLACEHOLDERS['en'];
  
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    if (dict[key]) {
      el.textContent = dict[key];
    } else if (enDict[key]) {
      el.textContent = enDict[key];
    }
  });
  
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
    const key = el.getAttribute('data-i18n-placeholder');
    if (pDict[key]) {
      el.setAttribute('placeholder', pDict[key]);
    } else if (enPDict[key]) {
      el.setAttribute('placeholder', enPDict[key]);
    }
  });

  document.querySelectorAll('[data-i18n-title]').forEach(el => {
    const key = el.getAttribute('data-i18n-title');
    if (dict[key]) {
      el.setAttribute('title', dict[key]);
    } else if (enDict[key]) {
      el.setAttribute('title', enDict[key]);
    }
  });
}

async function onSaveSettings() {
  saveSettingsBtn.disabled = true;
  await chrome.storage.local.set({
    uiLang: uiLangSelect.value,
    ttsVoice: ttsVoiceSelect.value,
    ttsRate: parseFloat(ttsRate.value),
    ttsPitch: parseFloat(ttsPitch.value),
    ttsVolume: parseFloat(ttsVolume.value),
    translationEngine: engineRadioCustom && engineRadioCustom.checked ? 'custom' : 'chrome',
    customApiUrl: customApiUrl ? customApiUrl.value : 'http://localhost:11434/v1',
    customModel: customModel ? customModel.value : 'qwen2.5:7b',
    customApiKey: customApiKey ? customApiKey.value : '',
    customConcurrency: customConcurrency ? parseInt(customConcurrency.value, 10) : 3,
    customChunkSize: customChunkSize ? parseInt(customChunkSize.value, 10) : 10,
    customPrompt: customPrompt ? customPrompt.value : '',
    s2tTriggerMode: s2tTriggerMode ? s2tTriggerMode.value : 'bubble',
    showReaderCapsule: showReaderCapsuleSwitch ? showReaderCapsuleSwitch.checked : true,
    useMemoryCache: useMemoryCacheSwitch ? useMemoryCacheSwitch.checked : true,
    excludedDomains: excludedDomains ? excludedDomains.value : '',
    quickLookupFeatureEnabled: quickLookupFeatureEnabledSwitch ? quickLookupFeatureEnabledSwitch.checked : false,
    quickLookupActive: quickLookupSwitch ? quickLookupSwitch.checked : true,
    quickLookupClipboard: quickLookupClipboardSwitch ? quickLookupClipboardSwitch.checked : false,
    quickLookupOnlineDict: quickLookupOnlineDictSwitch ? quickLookupOnlineDictSwitch.checked : false,
    quickLookupEngine: quickLookupEngineCustom && quickLookupEngineCustom.checked ? 'custom' : 'nano',
    quickLookupLength: quickLookupLength ? quickLookupLength.value : 'standard',
    nanoTemperature: nanoTempSlider ? parseFloat(nanoTempSlider.value) : 0.3,
    nanoTopK: nanoTopKSlider ? parseInt(nanoTopKSlider.value, 10) : 3
  });
  chrome.runtime.sendMessage({ type: 'invalidateQuickLookup' }).catch(() => {});
  
  settingsStatusMsg.textContent = 'Settings saved!';
  settingsStatusMsg.className = 'status-msg success';
  settingsStatusMsg.hidden = false;
  
  setTimeout(() => {
    settingsStatusMsg.hidden = true;
    saveSettingsBtn.disabled = false;
  }, 1500);

  await checkTranslatorApi();
}

// ── Tab switching ─────────────────────────────────────

function switchTab(tab) {
  const isSettings = tab === 'settings';
  document.getElementById('translateTab').hidden = isSettings;
  document.getElementById('settingsTab').hidden = !isSettings;
  $('btnSettings')?.setAttribute('aria-expanded', String(isSettings));
  if (isSettings) {
    $('settingsHeaderBackBtn')?.focus();
  } else {
    $('btnSettings')?.focus();
  }
}

// ── Translator API check ──────────────────────────────

async function checkTranslatorApi() {
  try {
    await sendToTab({ action: 'getStatus' });
  } catch (e) {}

  const storageData = await chrome.storage.local.get(['translationEngine']);
  if (storageData.translationEngine === 'custom') {
    apiStatus.textContent = '✓ Custom LLM Active (OpenAI Format)';
    apiStatus.className = 'status-bar api-available';
    translateBtn.disabled = false;
    return true;
  }

  // 1. Check background service worker API support
  try {
    const resp = await chrome.runtime.sendMessage({ type: 'checkApi' });
    if (resp?.available) {
      apiStatus.textContent = '✓ Translator API available';
      apiStatus.className = 'status-bar api-available';
      translateBtn.disabled = false;
      return true;
    }
  } catch (e) {}

  // 2. Check window context API support
  const localAvailable = (typeof window.Translator !== 'undefined' && !!window.Translator.create) ||
                         (typeof window.translation !== 'undefined' && !!window.translation.createTranslator) ||
                         (typeof window.ai !== 'undefined' && !!window.ai.translator && !!window.ai.translator.create);
  if (localAvailable) {
    apiStatus.textContent = '✓ Translator API available';
    apiStatus.className = 'status-bar api-available';
    translateBtn.disabled = false;
    return true;
  }

  // 3. Fallback test translation verification
  try {
    const test = await chrome.runtime.sendMessage({
      type: 'translate', texts: ['Hello'], sourceLang: 'en', targetLang: 'zh'
    });
    if (test?.translations && !test.error && test.translations['Hello'] && test.translations['Hello'] !== 'Hello') {
      apiStatus.textContent = '✓ Translator API available';
      apiStatus.className = 'status-bar api-available';
      translateBtn.disabled = false;
      return true;
    }
  } catch (e) {}

  apiStatus.textContent = 'Translator API not available (Chrome 138+)';
  apiStatus.className = 'status-bar api-unavailable';
  translateBtn.disabled = true;
  return false;
}

// ── Messaging ─────────────────────────────────────────

async function sendToTab(msg) {
  if (!currentTabId) throw new Error('No tab');
  return await chrome.tabs.sendMessage(currentTabId, msg);
}

// ── Mode ──────────────────────────────────────────────

function setMode(mode) {
  currentMode = mode;
  modeTranslate.classList.toggle('active', mode === 'translate-only');
  modeBilingual.classList.toggle('active', mode === 'bilingual');
  modeTranslate.setAttribute('aria-pressed', String(mode === 'translate-only'));
  modeBilingual.setAttribute('aria-pressed', String(mode === 'bilingual'));
  saveSettings();
  if (!restoreBtn.disabled) {
    onTranslate();
  }
}

function saveSettings() {
  chrome.storage.local.set({
    sourceLang: sourceLang.value, targetLang: targetLang.value, mode: currentMode
  });
}

function getI18nText(key, fallback = '') {
  const lang = (uiLangSelect && uiLangSelect.value) || 'en';
  const dict = I18N[lang] || I18N['en'];
  return (dict && dict[key]) || (I18N['en'] && I18N['en'][key]) || fallback;
}

function updateTranslationUI(state) {
  if (!state) return;
  if (state.count !== undefined) {
    translatedCount.textContent = state.count;
  }

  if (state.isTranslating) {
    translateBtn.disabled = true;
    translateBtn.classList.add('loading');
    translateBtn.textContent = getI18nText('translatingBtn', 'Translating...');
    pageStatus.textContent = getI18nText('statusTranslating', 'Translating...');
    restoreBtn.disabled = false;
  } else if (state.isTranslated) {
    translateBtn.disabled = false;
    translateBtn.classList.remove('loading');
    translateBtn.textContent = getI18nText('reTranslateBtn', 'Re-translate');
    const src = state.sourceLang || sourceLang.value;
    const tgt = state.targetLang || targetLang.value;
    pageStatus.textContent = `${getI18nText('statusActive', 'Active')} (${src} → ${tgt})`;
    restoreBtn.disabled = false;
  } else {
    translateBtn.disabled = false;
    translateBtn.classList.remove('loading');
    translateBtn.textContent = getI18nText('translateBtn', 'Translate Page');
    pageStatus.textContent = getI18nText('statusReady', 'Ready');
    restoreBtn.disabled = true;
  }
}

// Listen for live page translation progress and status events
chrome.runtime.onMessage.addListener((msg) => {
  if (msg && msg.type === 'page_translation_status') {
    updateTranslationUI(msg);
  }
  if (msg && msg.type === 'model_download_progress') {
    if (modelDownloadContainer && modelProgressBar && modelDownloadText) {
      modelDownloadContainer.hidden = false;
      modelProgressBar.value = msg.percent || 0;
      const loadedMB = ((msg.loaded || 0) / (1024 * 1024)).toFixed(1);
      const totalMB = ((msg.total || 0) / (1024 * 1024)).toFixed(1);
      modelDownloadText.textContent = `${getI18nText('modelDownloading', 'Downloading Model')}... ${msg.percent}% (${loadedMB}MB / ${totalMB}MB)`;
      if (msg.percent >= 100) {
        setTimeout(() => {
          modelDownloadContainer.hidden = true;
        }, 2000);
      }
    }
  }
});

// ── Translate ─────────────────────────────────────────

async function onTranslate() {
  const src = sourceLang.value;
  const tgt = targetLang.value;
  updateTranslationUI({
    isTranslating: true,
    isTranslated: true,
    sourceLang: src,
    targetLang: tgt
  });
  hideStatus();

  try {
    const resp = await sendToTab({ action: 'translate', mode: currentMode, sourceLang: src, targetLang: tgt });
    if (resp && resp.status === 'done') {
      const statData = await chrome.storage.local.get(['totalTranslates']);
      const count = (statData.totalTranslates || 0) + 1;
      await chrome.storage.local.set({ totalTranslates: count });
      const el = $('totalTranslateCount');
      if (el) el.textContent = count;

      updateTranslationUI({
        isTranslated: true,
        isTranslating: false,
        count: resp.count,
        sourceLang: src,
        targetLang: tgt
      });
      showStatus(getI18nText('statusActive', 'Active Translation') + ': ' + resp.count + ' ' + (getI18nText('translatedNodes', 'nodes')), 'success');
    } else {
      showStatus('Translation failed: ' + (resp ? resp.error : 'unknown error'), 'error');
      updateTranslationUI({ isTranslated: false, isTranslating: false });
      pageStatus.textContent = 'Error';
    }
  } catch (e) {
    showStatus('Cannot connect to page: ' + e.message, 'error');
    updateTranslationUI({ isTranslated: false, isTranslating: false });
    pageStatus.textContent = 'Connection failed';
  }
}

async function onRestore() {
  restoreBtn.disabled = true;
  hideStatus();
  try {
    await sendToTab({ action: 'restore' });
    updateTranslationUI({ isTranslated: false, isTranslating: false, count: 0 });
    showStatus('Restored original text', 'success');
  } catch (e) {
    showStatus('Restore failed: ' + e.message, 'error');
    restoreBtn.disabled = false;
  }
}

async function refreshStatus() {
  try {
    const resp = await sendToTab({ action: 'getStatus' });
    if (resp) {
      updateTranslationUI(resp);
    }
  } catch (e) {}
}

// ── UI helpers ────────────────────────────────────────

function showStatus(msg, type) {
  statusMsg.textContent = msg;
  statusMsg.className = 'status-msg ' + type;
  statusMsg.hidden = false;
}

function hideStatus() {
  statusMsg.hidden = true;
}

// ── Quick Lookup helpers ──────────────────────────────

function syncQuickLookupVisibility(enabled) {
  if (itemQuickLookup) {
    itemQuickLookup.hidden = !enabled;
  }
  if (quickLookupSettingsBody) {
    quickLookupSettingsBody.classList.toggle('is-disabled', !enabled);
  }
}

async function refreshOfflineDictStatus() {
  try {
    const resp = await chrome.runtime.sendMessage({ type: 'getOfflineDictStatus' });
    const meta = resp?.meta || {};
    const active = resp?.activeDownload || null;

    if (offlineDictEnDownloadBtn) offlineDictEnDownloadBtn.disabled = Boolean(active);
    if (offlineDictJaDownloadBtn) offlineDictJaDownloadBtn.disabled = Boolean(active);

    if (active && offlineDictDownloadContainer) {
      offlineDictDownloadContainer.hidden = false;
      if (offlineDictProgressBar) offlineDictProgressBar.value = active.percent || 0;
      if (offlineDictDownloadText) {
        const label = active.packId === 'en_ipa' ? 'English US IPA' : 'Japanese JMdict';
        offlineDictDownloadText.textContent = `Downloading ${label}... ${active.percent || 0}%`;
      }
    }

    const formatSizeMb = (bytes) => bytes ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : '';

    if (offlineDictEnStatus) {
      if (meta.en_ipa) {
        offlineDictEnStatus.textContent = `Installed · ${Number(meta.en_ipa.count || 0).toLocaleString()} US entries (${formatSizeMb(meta.en_ipa.bytes)})`;
        offlineDictEnStatus.classList.add('is-installed');
        if (offlineDictEnDownloadBtn) offlineDictEnDownloadBtn.textContent = 'Update';
        if (offlineDictEnDeleteBtn) offlineDictEnDeleteBtn.hidden = false;
      } else {
        offlineDictEnStatus.textContent = getI18nText('offlineDictEnMeta', 'Not downloaded (~2.6 MB · ~125k US words)');
        offlineDictEnStatus.classList.remove('is-installed');
        if (offlineDictEnDownloadBtn) offlineDictEnDownloadBtn.textContent = getI18nText('downloadBtn', 'Download');
        if (offlineDictEnDeleteBtn) offlineDictEnDeleteBtn.hidden = true;
      }
    }

    if (offlineDictJaStatus) {
      if (meta.ja_jmdict) {
        offlineDictJaStatus.textContent = `Installed · ${Number(meta.ja_jmdict.count || 0).toLocaleString()} entries (${formatSizeMb(meta.ja_jmdict.bytes)})`;
        offlineDictJaStatus.classList.add('is-installed');
        if (offlineDictJaDownloadBtn) offlineDictJaDownloadBtn.textContent = 'Update';
        if (offlineDictJaDeleteBtn) offlineDictJaDeleteBtn.hidden = false;
      } else {
        offlineDictJaStatus.textContent = getI18nText('offlineDictJaMeta', 'Not downloaded (~1.5 MB · ~22k Kana + glosses)');
        offlineDictJaStatus.classList.remove('is-installed');
        if (offlineDictJaDownloadBtn) offlineDictJaDownloadBtn.textContent = getI18nText('downloadBtn', 'Download');
        if (offlineDictJaDeleteBtn) offlineDictJaDeleteBtn.hidden = true;
      }
    }
  } catch (e) {}
}

function syncQuickLookupEngineUI(engine) {
  const isCustom = engine === 'custom';
  if (quickLookupNanoPanel) {
    quickLookupNanoPanel.hidden = isCustom;
  }
  if (quickLookupCustomHint) {
    quickLookupCustomHint.hidden = !isCustom;
    if (isCustom && quickLookupCustomHintText) {
      const urlVal = customApiUrl?.value?.trim() || 'http://localhost:11434/v1';
      const modelVal = customModel?.value?.trim() || 'qwen2.5:7b';
      quickLookupCustomHintText.textContent = `Reusing Custom LLM: ${modelVal} (${urlVal})`;
    }
  }
}

function showSettingsNotice(msg, type = 'success') {
  if (!settingsStatusMsg) return;
  settingsStatusMsg.textContent = msg;
  settingsStatusMsg.className = 'status-msg ' + type;
  settingsStatusMsg.hidden = false;
  setTimeout(() => {
    settingsStatusMsg.hidden = true;
  }, 2400);
}

async function getNanoAvailability() {
  if (typeof globalThis.LanguageModel === 'undefined' || !globalThis.LanguageModel.availability) {
    return 'unavailable';
  }
  try {
    return await globalThis.LanguageModel.availability({
      expectedInputs: [{ type: 'text', languages: ['en'] }],
      expectedOutputs: [{ type: 'text', languages: ['en'] }]
    });
  } catch (e) {
    try {
      return await globalThis.LanguageModel.availability();
    } catch (e2) {
      return 'unavailable';
    }
  }
}

async function refreshNanoStatus() {
  if (!nanoAvailabilityBadge) return;
  if (nanoStatusPollTimer) {
    clearTimeout(nanoStatusPollTimer);
    nanoStatusPollTimer = null;
  }

  if (typeof globalThis.LanguageModel === 'undefined') {
    nanoAvailabilityBadge.textContent = 'Unavailable';
    nanoAvailabilityBadge.className = 'nano-status-badge is-unavailable';
    if (downloadNanoBtn) {
      downloadNanoBtn.disabled = true;
      downloadNanoBtn.textContent = 'Prompt API Unavailable (Chrome 138+)';
    }
    if (nanoInternalsHint) nanoInternalsHint.hidden = false;
    return;
  }

  try {
    if (typeof globalThis.LanguageModel.params === 'function') {
      const p = await globalThis.LanguageModel.params();
      if (p) {
        nanoModelLimits = {
          defaultTemp: p.defaultTemperature ?? 0.3,
          maxTemp: p.maxTemperature ?? 2.0,
          defaultTopK: p.defaultTopK ?? 3,
          maxTopK: p.maxTopK ?? 128
        };
        if (nanoTempSlider) nanoTempSlider.max = String(nanoModelLimits.maxTemp);
        if (nanoTopKSlider) nanoTopKSlider.max = String(nanoModelLimits.maxTopK);
      }
    }
  } catch (e) {}

  const status = await getNanoAvailability();
  if (status === 'available') {
    nanoAvailabilityBadge.textContent = 'Ready';
    nanoAvailabilityBadge.className = 'nano-status-badge is-ready';
    if (downloadNanoBtn) {
      downloadNanoBtn.disabled = false;
      downloadNanoBtn.textContent = '✓ Ready (Warm Up)';
    }
    if (nanoInternalsHint) nanoInternalsHint.hidden = true;
    if (nanoDownloadContainer) nanoDownloadContainer.hidden = true;
  } else if (status === 'downloadable') {
    nanoAvailabilityBadge.textContent = 'Downloadable';
    nanoAvailabilityBadge.className = 'nano-status-badge is-downloadable';
    if (downloadNanoBtn) {
      downloadNanoBtn.disabled = false;
      downloadNanoBtn.textContent = 'Download Gemini Nano (~1.5–2+ GB)';
    }
    if (nanoInternalsHint) nanoInternalsHint.hidden = true;
  } else if (status === 'downloading') {
    nanoAvailabilityBadge.textContent = 'Downloading...';
    nanoAvailabilityBadge.className = 'nano-status-badge is-downloading';
    if (downloadNanoBtn) {
      downloadNanoBtn.disabled = true;
      downloadNanoBtn.textContent = 'Downloading in Chrome...';
    }
    if (nanoInternalsHint) nanoInternalsHint.hidden = true;
    nanoStatusPollTimer = setTimeout(() => {
      refreshNanoStatus();
    }, 2500);
  } else {
    nanoAvailabilityBadge.textContent = 'Unavailable';
    nanoAvailabilityBadge.className = 'nano-status-badge is-unavailable';
    if (downloadNanoBtn) {
      downloadNanoBtn.disabled = true;
      downloadNanoBtn.textContent = 'Model Unavailable';
    }
    if (nanoInternalsHint) nanoInternalsHint.hidden = false;
  }
}

async function triggerNanoDownloadInPopup() {
  if (typeof globalThis.LanguageModel === 'undefined') {
    showSettingsNotice('LanguageModel API not available in this Chrome version.', 'error');
    return;
  }

  if (downloadNanoBtn) {
    downloadNanoBtn.disabled = true;
    downloadNanoBtn.textContent = 'Starting download...';
  }
  if (nanoAvailabilityBadge) {
    nanoAvailabilityBadge.textContent = 'Downloading...';
    nanoAvailabilityBadge.className = 'nano-status-badge is-downloading';
  }
  if (nanoDownloadContainer) nanoDownloadContainer.hidden = false;
  if (nanoProgressBar) nanoProgressBar.value = 0;
  if (nanoDownloadText) nanoDownloadText.textContent = 'Downloading Gemini Nano... 0%';

  try {
    const temp = nanoTempSlider ? parseFloat(nanoTempSlider.value) : 0.3;
    const topK = nanoTopKSlider ? parseInt(nanoTopKSlider.value, 10) : 3;
    const session = await globalThis.LanguageModel.create({
      expectedInputs: [{ type: 'text', languages: ['en'] }],
      expectedOutputs: [{ type: 'text', languages: ['en'] }],
      temperature: temp,
      topK: topK,
      monitor(m) {
        m.addEventListener('downloadprogress', (e) => {
          const total = e.total || 1;
          const loaded = e.loaded || 0;
          const percent = Math.min(100, Math.max(0, Math.round((loaded / total) * 100)));
          if (nanoProgressBar) nanoProgressBar.value = percent;
          if (nanoDownloadText) {
            if (total > 1000) {
              const loadedMB = (loaded / (1024 * 1024)).toFixed(0);
              const totalMB = (total / (1024 * 1024)).toFixed(0);
              nanoDownloadText.textContent = `Downloading Gemini Nano... ${percent}% (${loadedMB}MB / ${totalMB}MB)`;
            } else {
              nanoDownloadText.textContent = `Downloading Gemini Nano... ${percent}%`;
            }
          }
        });
      }
    });
    session?.destroy?.();
    if (nanoProgressBar) nanoProgressBar.value = 100;
    if (nanoDownloadText) nanoDownloadText.textContent = 'Gemini Nano Ready (100%)';
    chrome.runtime.sendMessage({ type: 'invalidateQuickLookup' }).catch(() => {});
    showSettingsNotice('Gemini Nano downloaded and ready!', 'success');
    await refreshNanoStatus();
  } catch (err) {
    showSettingsNotice('Gemini Nano download failed: ' + (err?.message || String(err)), 'error');
    if (nanoDownloadContainer) nanoDownloadContainer.hidden = true;
    await refreshNanoStatus();
  }
}

// ── Start ─────────────────────────────────────────────

init();
