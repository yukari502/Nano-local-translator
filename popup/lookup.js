// Standalone Lightweight Quick Lookup Window
const LOOKUP_I18N = {
  en: {
    title: 'Quick Lookup',
    wordMode: 'Word',
    sentenceMode: 'Breakdown',
    generating: 'Generating...',
    translatingOut: 'Translating output...',
    done: 'Done',
    stopped: 'Stopped',
    ready: 'Ready',
    stop: 'Stop',
    copy: 'Copy',
    copied: 'Copied',
    askAi: 'Ask AI',
    cancel: 'Cancel',
    meaning: 'Meaning',
    otherMeanings: 'Other Meanings',
    example: 'Example',
    summary: 'Summary',
    breakdown: 'Key Points & Structure',
    terms: 'Key Terms',
    placeholder: 'Paste or type a word, phrase, or paragraph...',
    emptyHint: 'Select text on any web page and press Alt+Q, or paste/type above. For PDFs or outside Chrome, enable Clipboard Fallback in Settings.'
  },
  zh: {
    title: '快速询问',
    wordMode: '单词释义',
    sentenceMode: '段落拆解',
    generating: '正在生成...',
    translatingOut: '正在转为目标语言...',
    done: '完成',
    stopped: '已停止',
    ready: '就绪',
    stop: '停止',
    copy: '复制',
    copied: '已复制',
    askAi: '查询',
    cancel: '取消',
    meaning: '核心释义',
    otherMeanings: '其他含义',
    example: '例句',
    summary: '核心摘要',
    breakdown: '句法与要点拆解',
    terms: '重点词汇',
    placeholder: '粘贴或输入单词、短语或句子段落...',
    emptyHint: '在网页划词后按 Alt+Q 即可查询；也可直接在此输入或粘贴。若需在 PDF / 浏览器外查词，请在设置中开启剪贴板兜底读取。'
  },
  'zh-Hant': {
    title: '快速詢問',
    wordMode: '單詞釋義',
    sentenceMode: '段落拆解',
    generating: '正在生成...',
    translatingOut: '正在轉為目標語言...',
    done: '完成',
    stopped: '已停止',
    ready: '就緒',
    stop: '停止',
    copy: '複製',
    copied: '已複製',
    askAi: '查詢',
    cancel: '取消',
    meaning: '核心釋義',
    otherMeanings: '其他含義',
    example: '例句',
    summary: '核心摘要',
    breakdown: '句法與要點拆解',
    terms: '重點詞彙',
    placeholder: '貼上或輸入單詞、片語或段落...',
    emptyHint: '在網頁劃詞後按 Alt+Q 即可查詢；也可直接在此輸入或貼上。若需在 PDF / 瀏覽器外查詞，請在設置中開啟剪貼簿讀取。'
  },
  ja: {
    title: 'クイック照会',
    wordMode: '単語',
    sentenceMode: '文・段落解説',
    generating: '生成中...',
    translatingOut: '出力言語を変換中...',
    done: '完了',
    stopped: '停止',
    ready: '準備完了',
    stop: '停止',
    copy: 'コピー',
    copied: 'コピー済み',
    askAi: '照会',
    cancel: 'キャンセル',
    meaning: '意味',
    otherMeanings: 'その他の意味',
    example: '例文',
    summary: '要約',
    breakdown: '構造・ポイント解説',
    terms: '重要語句',
    placeholder: '単語・フレーズ・文章を入力または貼り付け...',
    emptyHint: 'Webページで文字を選択して Alt+Q を押すか、上に入力してください。PDF等では設定のクリップボードフォールバックを有効にできます。'
  }
};

const QUICK_LANG_CHOICES = [
  ['en', 'EN'],
  ['ja', 'JA'],
  ['zh', 'ZH'],
  ['zh-Hant', 'ZH-HANT'],
  ['ko', 'KO'],
  ['fr', 'FR'],
  ['de', 'DE'],
  ['es', 'ES'],
  ['it', 'IT'],
  ['pt', 'PT'],
  ['ru', 'RU'],
  ['ar', 'AR'],
  ['th', 'TH'],
  ['vi', 'VI'],
  ['id', 'ID'],
  ['hi', 'HI']
];

const $ = (id) => document.getElementById(id);

const lookupTitle = $('lookupTitle');
const lookupEnginePill = $('lookupEnginePill');
const lookupCloseBtn = $('lookupCloseBtn');
const lookupTermDisplay = $('lookupTermDisplay');
const lookupSpeakBtn = $('lookupSpeakBtn');
const lookupEditorBox = $('lookupEditorBox');
const lookupInput = $('lookupInput');
const lookupEditorCancelBtn = $('lookupEditorCancelBtn');
const lookupRunBtn = $('lookupRunBtn');
const lookupModeWordBtn = $('lookupModeWordBtn');
const lookupModeSentenceBtn = $('lookupModeSentenceBtn');
const lookupSourceSelect = $('lookupSourceSelect');
const lookupTargetSelect = $('lookupTargetSelect');
const lookupContextQuote = $('lookupContextQuote');
const lookupStatusText = $('lookupStatusText');
const lookupFixLangBtn = $('lookupFixLangBtn');
const lookupStopBtn = $('lookupStopBtn');
const lookupRetryBtn = $('lookupRetryBtn');
const lookupCopyBtn = $('lookupCopyBtn');
const lookupEmptyHint = $('lookupEmptyHint');
const lookupStructuredBody = $('lookupStructuredBody');

let uiDict = LOOKUP_I18N.en;
let port = null;
let currentRequestId = 0;
let mainTargetLang = 'en';
let quickLookupTargetSetting = 'follow_main';
let pendingTranslationFix = null;
let currentState = {
  text: '',
  contextSentence: '',
  pageLang: '',
  sourceLang: 'en',
  forceSourceLang: null,
  targetLang: 'en',
  forceTargetLang: null,
  mode: 'word',
  lengthPreset: 'standard',
  engine: 'nano',
  dictSource: '',
  verifiedReading: '',
  rawOutput: '',
  streaming: false
};

function applyLookupI18n(lang) {
  uiDict = LOOKUP_I18N[lang] || LOOKUP_I18N.en;
  if (lookupTitle) lookupTitle.textContent = uiDict.title;
  if (lookupModeWordBtn) lookupModeWordBtn.textContent = uiDict.wordMode;
  if (lookupModeSentenceBtn) lookupModeSentenceBtn.textContent = uiDict.sentenceMode;
  if (lookupStopBtn) lookupStopBtn.textContent = uiDict.stop;
  if (lookupCopyBtn) lookupCopyBtn.textContent = uiDict.copy;
  if (lookupRunBtn) lookupRunBtn.textContent = uiDict.askAi;
  if (lookupEditorCancelBtn) lookupEditorCancelBtn.textContent = uiDict.cancel;
  if (lookupInput) lookupInput.placeholder = uiDict.placeholder;
  if (lookupEmptyHint) lookupEmptyHint.textContent = uiDict.emptyHint;
}

function populateLangSelects() {
  if (lookupSourceSelect) {
    lookupSourceSelect.replaceChildren();
    for (const [code, label] of QUICK_LANG_CHOICES) {
      lookupSourceSelect.appendChild(new Option(label, code));
    }
  }
  if (lookupTargetSelect) {
    lookupTargetSelect.replaceChildren();
    lookupTargetSelect.appendChild(new Option('Auto', 'follow_main'));
    for (const [code, label] of QUICK_LANG_CHOICES) {
      lookupTargetSelect.appendChild(new Option(label, code));
    }
  }
}

function syncTargetSelectDisplay() {
  if (!lookupTargetSelect) return;
  const followOpt = lookupTargetSelect.querySelector('option[value="follow_main"]');
  if (followOpt) {
    followOpt.textContent = 'Auto';
  }
  if (!quickLookupTargetSetting || quickLookupTargetSetting === 'follow_main') {
    lookupTargetSelect.value = 'follow_main';
  } else {
    const hasOpt = Array.from(lookupTargetSelect.options).some((opt) => opt.value === quickLookupTargetSetting);
    if (!hasOpt) {
      lookupTargetSelect.appendChild(new Option(String(quickLookupTargetSetting).toUpperCase(), quickLookupTargetSetting));
    }
    lookupTargetSelect.value = quickLookupTargetSetting;
  }
}

function setModeButtons(mode) {
  const isWord = mode === 'word';
  if (lookupModeWordBtn) {
    lookupModeWordBtn.classList.toggle('active', isWord);
    lookupModeWordBtn.setAttribute('aria-pressed', String(isWord));
  }
  if (lookupModeSentenceBtn) {
    lookupModeSentenceBtn.classList.toggle('active', !isWord);
    lookupModeSentenceBtn.setAttribute('aria-pressed', String(!isWord));
  }
  updateTermDisplayLayout(currentState.text, mode);
}

function updateTermDisplayLayout(text, mode) {
  if (!lookupTermDisplay) return;
  const clean = (text || '').trim();
  const isLong = mode === 'sentence' || clean.length > 36;
  lookupTermDisplay.classList.toggle('is-long', isLong);
  if (lookupContextQuote) {
    const showContext = mode === 'word' && currentState.contextSentence && currentState.contextSentence !== clean;
    lookupContextQuote.hidden = !showContext;
    if (showContext) {
      lookupContextQuote.textContent = currentState.contextSentence;
    }
  }
}

function setSourceSelectValue(langCode) {
  if (!lookupSourceSelect) return;
  const raw = String(langCode || 'en').toLowerCase();
  const code = raw === 'zh-hant' || raw === 'zh-tw' ? 'zh-Hant' : raw.split('-')[0];
  const hasOption = Array.from(lookupSourceSelect.options).some((opt) => opt.value === code);
  if (!hasOption && code) {
    lookupSourceSelect.appendChild(new Option(code.toUpperCase(), code));
  }
  lookupSourceSelect.value = code || 'en';
}

function setStreamingUI(isStreaming, statusLabel = '') {
  currentState.streaming = isStreaming;
  if (lookupStopBtn) lookupStopBtn.hidden = !isStreaming;
  if (lookupRetryBtn) lookupRetryBtn.disabled = isStreaming || !currentState.text;
  if (lookupStatusText) {
    lookupStatusText.textContent = statusLabel || (isStreaming ? uiDict.generating : uiDict.ready);
    lookupStatusText.classList.remove('is-error');
  }
}

function isNoneValue(val) {
  const s = (val || '').trim().toLowerCase();
  return !s || s === 'none' || s === 'n/a' || s === '-' || s === '无' || s === '無' || s === 'なし';
}

function makeBlock(labelText, valueText, valueClass = 'lookup-block-value') {
  const block = document.createElement('div');
  block.className = 'lookup-block';

  const label = document.createElement('div');
  label.className = 'lookup-block-label';
  label.textContent = labelText;
  block.appendChild(label);

  const val = document.createElement('div');
  val.className = valueClass;
  val.textContent = valueText;
  block.appendChild(val);

  return block;
}

function renderStructuredOutput(rawText, mode) {
  if (!lookupStructuredBody) return;
  const parsed = globalThis.QuickLookupUtils.parseStructuredLookup(rawText, mode);

  if (!parsed.structured) {
    if (!parsed.raw) {
      lookupStructuredBody.replaceChildren();
      return;
    }
    const pre = document.createElement('div');
    pre.className = 'lookup-raw-fallback';
    pre.textContent = parsed.raw;
    lookupStructuredBody.replaceChildren(pre);
    return;
  }

  const frag = document.createDocumentFragment();
  const s = parsed.sections;

  if (mode === 'word') {
    const hasReading = s.READING && s.READING !== '-';
    const hasPos = s.POS && !isNoneValue(s.POS);
    if (hasReading || hasPos) {
      const chipsRow = document.createElement('div');
      chipsRow.className = 'lookup-word-chips';
      if (hasReading) {
        const rChip = document.createElement('span');
        rChip.className = 'lookup-reading-chip';
        rChip.textContent = s.READING;
        chipsRow.appendChild(rChip);
        if (currentState.verifiedReading) {
          const dChip = document.createElement('span');
          dChip.className = 'lookup-dict-badge';
          const src = currentState.dictSource || '';
          dChip.textContent = src.includes('jisho')
            ? '✓ Jisho'
            : (src.includes('jmdict')
              ? '✓ JMdict'
              : (src.includes('us') || src.includes('ipa') ? '✓ US Dict' : '✓ Dict'));
          dChip.title = `Verified via dictionary (${src})`;
          chipsRow.appendChild(dChip);
        }
      }
      if (hasPos) {
        const pChip = document.createElement('span');
        pChip.className = 'lookup-pos-chip';
        pChip.textContent = s.POS;
        chipsRow.appendChild(pChip);
      }
      frag.appendChild(chipsRow);
    }

    if (s.MEANING) {
      frag.appendChild(makeBlock(uiDict.meaning, s.MEANING));
    }

    if (s.OTHER && !isNoneValue(s.OTHER) && currentState.lengthPreset !== 'concise') {
      frag.appendChild(makeBlock(uiDict.otherMeanings, s.OTHER, 'lookup-other-value'));
    }

    if (s.EXAMPLE && !isNoneValue(s.EXAMPLE) && currentState.lengthPreset !== 'concise') {
      const cleanExample = globalThis.QuickLookupUtils.stripExampleTranslation(s.EXAMPLE);
      if (cleanExample) {
        const exBlock = document.createElement('div');
        exBlock.className = 'lookup-block';
        const label = document.createElement('div');
        label.className = 'lookup-block-label';
        label.textContent = uiDict.example;
        const exBox = document.createElement('div');
        exBox.className = 'lookup-example-box';
        exBox.textContent = cleanExample;
        exBlock.appendChild(label);
        exBlock.appendChild(exBox);
        frag.appendChild(exBlock);
      }
    }
  } else {
    if (s.SUMMARY) {
      frag.appendChild(makeBlock(uiDict.summary, s.SUMMARY));
    }

    if (s.BREAKDOWN) {
      const bdBlock = document.createElement('div');
      bdBlock.className = 'lookup-block';
      const label = document.createElement('div');
      label.className = 'lookup-block-label';
      label.textContent = uiDict.breakdown;
      bdBlock.appendChild(label);

      const bullets = s.BREAKDOWN
        .split('\n')
        .map((line) => line.replace(/^\s*[-*•\d+.)]+\s*/, '').trim())
        .filter(Boolean);

      if (bullets.length > 0) {
        const ul = document.createElement('ul');
        ul.className = 'lookup-breakdown-list';
        for (const item of bullets) {
          const li = document.createElement('li');
          li.textContent = item;
          ul.appendChild(li);
        }
        bdBlock.appendChild(ul);
      } else {
        const txt = document.createElement('div');
        txt.className = 'lookup-block-value';
        txt.textContent = s.BREAKDOWN;
        bdBlock.appendChild(txt);
      }
      frag.appendChild(bdBlock);
    }

    if (s.TERMS && !isNoneValue(s.TERMS) && currentState.lengthPreset !== 'concise') {
      frag.appendChild(makeBlock(uiDict.terms, s.TERMS, 'lookup-other-value'));
    }
  }

  lookupStructuredBody.replaceChildren(frag);
}

function toggleEditor(show) {
  if (!lookupEditorBox) return;
  lookupEditorBox.hidden = !show;
  if (show && lookupInput) {
    lookupInput.value = currentState.text || '';
    lookupInput.focus();
  }
}

function getEffectiveTargetLang() {
  return (quickLookupTargetSetting && quickLookupTargetSetting !== 'follow_main')
    ? quickLookupTargetSetting
    : mainTargetLang;
}

// Pre-warm Chrome's built-in Translator pack inside click/change gesture so non-EN/JA/ES outputs always convert
function prewarmTranslatorPackInGesture(targetCode) {
  if (!globalThis.Translator || typeof globalThis.Translator.create !== 'function') return;
  const tgt = targetCode || getEffectiveTargetLang();
  const base = String(tgt || 'en').split('-')[0].toLowerCase();
  if (base === 'en' || base === 'ja' || base === 'es') return;
  try {
    globalThis.Translator.create({
      sourceLanguage: 'en',
      targetLanguage: tgt
    }).then((t) => t?.destroy?.()).catch(() => {});
  } catch (e) {}
}

async function translateResultInWindow({ rawText, mode, lengthPreset, fromLang, toLang }) {
  if (!globalThis.Translator || typeof globalThis.Translator.create !== 'function') {
    return null;
  }
  const parsed = globalThis.QuickLookupUtils.parseStructuredLookup(rawText, mode);
  if (!parsed.structured) return null;

  const s = parsed.sections;
  const translator = await globalThis.Translator.create({
    sourceLanguage: fromLang,
    targetLanguage: toLang
  });
  const translateSafe = async (val) => {
    if (!val || /^(none|-)$/i.test(val.trim())) return val;
    try {
      return (await translator.translate(val)).trim() || val;
    } catch (e) {
      return val;
    }
  };

  try {
    if (mode === 'word') {
      const posOut = await translateSafe(s.POS || '');
      const meaningOut = await translateSafe(s.MEANING || '');
      const otherOut = s.OTHER ? await translateSafe(s.OTHER) : '';
      const outLines = [];
      if (s.READING) outLines.push(`[READING] ${s.READING}`);
      if (posOut) outLines.push(`[POS] ${posOut}`);
      if (meaningOut) outLines.push(`[MEANING] ${meaningOut}`);
      if (lengthPreset !== 'concise') {
        if (otherOut) outLines.push(`[OTHER] ${otherOut}`);
        if (s.EXAMPLE) outLines.push(`[EXAMPLE] ${globalThis.QuickLookupUtils.stripExampleTranslation(s.EXAMPLE)}`);
      }
      return outLines.join('\n');
    } else {
      const sumOut = await translateSafe(s.SUMMARY || '');
      const bdOut = s.BREAKDOWN ? await translateSafe(s.BREAKDOWN) : '';
      const termsOut = s.TERMS ? await translateSafe(s.TERMS) : '';
      const outLines = [];
      if (sumOut) outLines.push(`[SUMMARY] ${sumOut}`);
      if (bdOut) outLines.push(`[BREAKDOWN]\n${bdOut}`);
      if (lengthPreset !== 'concise' && termsOut) outLines.push(`[TERMS] ${termsOut}`);
      return outLines.join('\n');
    }
  } finally {
    translator?.destroy?.();
  }
}

function ensureLookupPort(notifyReady = false) {
  if (port) return port;
  port = chrome.runtime.connect({ name: 'quick-lookup-port' });

  port.onMessage.addListener(async (msg) => {
    if (!msg) return;

    if (msg.type === 'incoming_query') {
      const p = msg.payload || {};
      startLookupQuery({
        text: p.text || '',
        contextSentence: p.contextSentence || '',
        pageLang: p.pageLang || '',
        forceMode: null,
        forceSourceLang: null,
        forceTargetLang: quickLookupTargetSetting === 'follow_main' ? null : quickLookupTargetSetting
      });
      return;
    }

    // Ignore stale messages from earlier aborted requests
    if (msg.requestId && msg.requestId !== currentRequestId) {
      return;
    }

    if (msg.type === 'meta') {
      const m = msg.payload || {};
      currentState.sourceLang = currentState.forceSourceLang || m.sourceLang || 'en';
      currentState.targetLang = m.targetLang || 'en';
      currentState.mode = m.mode || 'word';
      currentState.lengthPreset = m.lengthPreset || 'standard';
      currentState.engine = m.engine || 'nano';
      currentState.dictSource = m.dictSource || '';
      currentState.verifiedReading = m.verifiedReading || '';

      setModeButtons(currentState.mode);
      setSourceSelectValue(currentState.sourceLang);
      syncTargetSelectDisplay();
      if (lookupEnginePill) lookupEnginePill.textContent = m.modelLabel || (currentState.engine === 'custom' ? 'Custom LLM' : 'Gemini Nano');
      return;
    }

    if (msg.type === 'chunk') {
      currentState.rawOutput = msg.fullText || '';
      renderStructuredOutput(currentState.rawOutput, currentState.mode);
      return;
    }

    if (msg.type === 'done') {
      currentState.rawOutput = msg.fullText || currentState.rawOutput || '';
      pendingTranslationFix = msg.needsTranslation || null;

      if (pendingTranslationFix) {
        if (lookupStatusText) lookupStatusText.textContent = uiDict.translatingOut;
        try {
          const translated = await translateResultInWindow({
            rawText: currentState.rawOutput,
            mode: currentState.mode,
            lengthPreset: currentState.lengthPreset,
            fromLang: pendingTranslationFix.from,
            toLang: pendingTranslationFix.to
          });
          if (translated) {
            currentState.rawOutput = translated;
            pendingTranslationFix = null;
          }
        } catch (err) {
          // Pack needs explicit user click gesture -> offer 1-click button
          if (lookupFixLangBtn) {
            lookupFixLangBtn.textContent = `→ ${String(pendingTranslationFix.to).toUpperCase()}`;
            lookupFixLangBtn.hidden = false;
          }
        }
      } else if (lookupFixLangBtn) {
        lookupFixLangBtn.hidden = true;
      }

      renderStructuredOutput(currentState.rawOutput, currentState.mode);
      setStreamingUI(false, uiDict.done);
      return;
    }

    if (msg.type === 'aborted') {
      setStreamingUI(false, uiDict.stopped);
      return;
    }

    if (msg.type === 'error') {
      setStreamingUI(false, 'Error');
      if (lookupStatusText) {
        lookupStatusText.textContent = msg.message || 'Lookup failed';
        lookupStatusText.classList.add('is-error');
      }
    }
  });

  port.onDisconnect.addListener(() => {
    port = null;
  });

  if (notifyReady) {
    port.postMessage({ type: 'lookup_ready' });
  }
  return port;
}

function startLookupQuery({ text, contextSentence = '', pageLang = '', forceMode = null, forceSourceLang = null, forceTargetLang = null }) {
  const cleanText = (text || '').trim();
  if (!cleanText) {
    if (lookupTermDisplay) {
      lookupTermDisplay.textContent = '—';
      lookupTermDisplay.classList.remove('is-long');
    }
    if (lookupContextQuote) lookupContextQuote.hidden = true;
    if (lookupFixLangBtn) lookupFixLangBtn.hidden = true;
    if (lookupEmptyHint) lookupEmptyHint.hidden = false;
    toggleEditor(true);
    setStreamingUI(false, uiDict.ready);
    return;
  }

  if (lookupEmptyHint) lookupEmptyHint.hidden = true;
  if (lookupFixLangBtn) lookupFixLangBtn.hidden = true;
  pendingTranslationFix = null;
  toggleEditor(false);

  currentRequestId += 1;
  const reqId = currentRequestId;

  currentState.text = cleanText;
  currentState.contextSentence = contextSentence || '';
  currentState.pageLang = pageLang || '';
  currentState.forceSourceLang = forceSourceLang || null;
  if (forceSourceLang) {
    currentState.sourceLang = forceSourceLang;
    setSourceSelectValue(forceSourceLang);
  }
  currentState.forceTargetLang = forceTargetLang || null;
  currentState.dictSource = '';
  currentState.verifiedReading = '';
  currentState.rawOutput = '';

  if (lookupTermDisplay) {
    lookupTermDisplay.textContent = cleanText;
  }
  updateTermDisplayLayout(cleanText, forceMode || currentState.mode);

  if (lookupStructuredBody) lookupStructuredBody.replaceChildren();
  setStreamingUI(true, uiDict.generating);

  const activePort = ensureLookupPort(false);
  activePort.postMessage({
    type: 'run_lookup',
    requestId: reqId,
    text: cleanText,
    contextSentence: currentState.contextSentence,
    pageLang: currentState.pageLang,
    forceMode,
    forceSourceLang: currentState.forceSourceLang,
    forceTargetLang: currentState.forceTargetLang
  });
}

async function initLookupWindow() {
  if (navigator.platform && navigator.platform.toUpperCase().includes('MAC')) {
    document.body.classList.add('is-mac');
  }

  const saved = await chrome.storage.local.get([
    'uiLang',
    'targetLang',
    'quickLookupTargetLang',
    'quickLookupEngine',
    'customModel'
  ]);

  mainTargetLang = saved.targetLang || 'en';
  quickLookupTargetSetting = saved.quickLookupTargetLang || 'follow_main';

  const lang = saved.uiLang || ((navigator.language || 'en').startsWith('zh') ? 'zh' : 'en');
  applyLookupI18n(lang);
  populateLangSelects();
  syncTargetSelectDisplay();

  if (lookupEnginePill) {
    lookupEnginePill.textContent = saved.quickLookupEngine === 'custom'
      ? (saved.customModel || 'Custom LLM')
      : 'Gemini Nano';
  }

  chrome.storage.onChanged.addListener((changes) => {
    if (changes.targetLang) {
      mainTargetLang = changes.targetLang.newValue || 'en';
      syncTargetSelectDisplay();
    }
  });

  ensureLookupPort(true);

  lookupCloseBtn?.addEventListener('click', () => window.close());

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      window.close();
    }
  });

  lookupSpeakBtn?.addEventListener('click', () => {
    if (!currentState.text) return;
    chrome.runtime.sendMessage({
      type: 'speak',
      text: currentState.text,
      lang: currentState.forceSourceLang || currentState.sourceLang || 'en'
    }).catch(() => {});
  });

  lookupEditorCancelBtn?.addEventListener('click', () => {
    toggleEditor(false);
  });

  lookupRunBtn?.addEventListener('click', () => {
    const val = lookupInput ? lookupInput.value.trim() : '';
    startLookupQuery({
      text: val,
      contextSentence: '',
      pageLang: '',
      forceTargetLang: quickLookupTargetSetting === 'follow_main' ? null : quickLookupTargetSetting
    });
  });

  lookupInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      const val = lookupInput.value.trim();
      startLookupQuery({
        text: val,
        contextSentence: '',
        pageLang: '',
        forceTargetLang: quickLookupTargetSetting === 'follow_main' ? null : quickLookupTargetSetting
      });
    }
  });

  lookupSourceSelect?.addEventListener('change', (e) => {
    const chosenSource = e.target.value;
    if (!chosenSource) return;
    currentState.forceSourceLang = chosenSource;
    currentState.sourceLang = chosenSource;
    if (!currentState.text) return;
    startLookupQuery({
      text: currentState.text,
      contextSentence: currentState.contextSentence,
      pageLang: currentState.pageLang,
      forceMode: currentState.mode,
      forceSourceLang: chosenSource,
      forceTargetLang: quickLookupTargetSetting === 'follow_main' ? null : quickLookupTargetSetting
    });
  });

  lookupTargetSelect?.addEventListener('change', async (e) => {
    const val = e.target.value || 'follow_main';
    quickLookupTargetSetting = val;
    const resolvedTarget = val === 'follow_main' ? mainTargetLang : val;
    // Pre-warm/download Chrome Translator pack within this user gesture
    prewarmTranslatorPackInGesture(resolvedTarget);
    await chrome.storage.local.set({ quickLookupTargetLang: val });
    syncTargetSelectDisplay();
    if (!currentState.text) return;
    startLookupQuery({
      text: currentState.text,
      contextSentence: currentState.contextSentence,
      pageLang: currentState.pageLang,
      forceMode: currentState.mode,
      forceSourceLang: currentState.forceSourceLang || currentState.sourceLang,
      forceTargetLang: val === 'follow_main' ? null : val
    });
  });

  lookupFixLangBtn?.addEventListener('click', async () => {
    if (!pendingTranslationFix || !currentState.rawOutput) return;
    lookupFixLangBtn.disabled = true;
    if (lookupStatusText) lookupStatusText.textContent = uiDict.translatingOut;
    try {
      const translated = await translateResultInWindow({
        rawText: currentState.rawOutput,
        mode: currentState.mode,
        lengthPreset: currentState.lengthPreset,
        fromLang: pendingTranslationFix.from,
        toLang: pendingTranslationFix.to
      });
      if (translated) {
        currentState.rawOutput = translated;
        pendingTranslationFix = null;
        lookupFixLangBtn.hidden = true;
        renderStructuredOutput(currentState.rawOutput, currentState.mode);
      }
      setStreamingUI(false, uiDict.done);
    } catch (err) {
      if (lookupStatusText) lookupStatusText.textContent = err?.message || 'Translation failed';
    } finally {
      lookupFixLangBtn.disabled = false;
    }
  });

  lookupModeWordBtn?.addEventListener('click', () => {
    if (!currentState.text || currentState.mode === 'word') return;
    startLookupQuery({
      text: currentState.text,
      contextSentence: currentState.contextSentence,
      pageLang: currentState.pageLang,
      forceMode: 'word',
      forceSourceLang: currentState.forceSourceLang || currentState.sourceLang,
      forceTargetLang: quickLookupTargetSetting === 'follow_main' ? null : quickLookupTargetSetting
    });
  });

  lookupModeSentenceBtn?.addEventListener('click', () => {
    if (!currentState.text || currentState.mode === 'sentence') return;
    startLookupQuery({
      text: currentState.text,
      contextSentence: currentState.contextSentence,
      pageLang: currentState.pageLang,
      forceMode: 'sentence',
      forceSourceLang: currentState.forceSourceLang || currentState.sourceLang,
      forceTargetLang: quickLookupTargetSetting === 'follow_main' ? null : quickLookupTargetSetting
    });
  });

  lookupStopBtn?.addEventListener('click', () => {
    ensureLookupPort(false)?.postMessage({ type: 'abort_lookup' });
  });

  lookupRetryBtn?.addEventListener('click', () => {
    if (!currentState.text) return;
    prewarmTranslatorPackInGesture(getEffectiveTargetLang());
    startLookupQuery({
      text: currentState.text,
      contextSentence: currentState.contextSentence,
      pageLang: currentState.pageLang,
      forceMode: currentState.mode,
      forceSourceLang: currentState.forceSourceLang || currentState.sourceLang,
      forceTargetLang: quickLookupTargetSetting === 'follow_main' ? null : quickLookupTargetSetting
    });
  });

  lookupCopyBtn?.addEventListener('click', async () => {
    if (!currentState.rawOutput) return;
    try {
      await navigator.clipboard.writeText(currentState.rawOutput);
      lookupCopyBtn.textContent = uiDict.copied;
      setTimeout(() => {
        lookupCopyBtn.textContent = uiDict.copy;
      }, 1400);
    } catch (e) {}
  });
}

initLookupWindow();
