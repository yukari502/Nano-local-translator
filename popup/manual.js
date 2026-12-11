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

const DICT = {
  en: {
    autoDetect: 'Auto Detect',
    placeholder: 'Type or paste text to translate...',
    translate: 'Translate',
    translating: 'Translating...',
    clear: 'Clear',
    copy: 'Copy',
    copied: 'Copied',
    close: 'Close',
    failed: 'Translation failed. Built-in AI may not be ready.'
  },
  zh: {
    autoDetect: '自动检测',
    placeholder: '输入或粘贴要翻译的文本...',
    translate: '翻译',
    translating: '翻译中...',
    clear: '清空',
    copy: '复制',
    copied: '已复制',
    close: '关闭',
    failed: '翻译失败，内置 AI 可能尚未就绪。'
  },
  'zh-Hant': {
    autoDetect: '自動檢測',
    placeholder: '輸入或貼上要翻譯的文本...',
    translate: '翻譯',
    translating: '翻譯中...',
    clear: '清空',
    copy: '複製',
    copied: '已複製',
    close: '關閉',
    failed: '翻譯失敗，內建 AI 可能尚未就緒。'
  },
  ja: {
    autoDetect: '自動検出',
    placeholder: '翻訳するテキストを入力または貼り付け...',
    translate: '翻訳',
    translating: '翻訳中...',
    clear: 'クリア',
    copy: 'コピー',
    copied: 'コピー済み',
    close: '閉じる',
    failed: '翻訳に失敗しました。'
  }
};

function isMacPlatform() {
  const p = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
  return /mac/i.test(p) || /macintosh|mac os x/i.test(navigator.userAgent || '');
}

if (isMacPlatform()) {
  document.body.classList.add('is-mac');
}

const sourceSelect = document.getElementById('manualSourceLang');
const targetSelect = document.getElementById('manualTargetLang');
const swapBtn = document.getElementById('manualSwapBtn');
const inputEl = document.getElementById('manualInput');
const clearBtn = document.getElementById('manualClearBtn');
const speakOrigBtn = document.getElementById('manualSpeakOrigBtn');
const translateBtn = document.getElementById('manualTranslateBtn');
const resultBox = document.getElementById('manualResultBox');
const resultTextEl = document.getElementById('manualResultText');
const speakResBtn = document.getElementById('manualSpeakResBtn');
const copyBtn = document.getElementById('manualCopyBtn');
const closeBtn = document.getElementById('manualCloseBtn');

const autoOpt = new Option('Auto Detect', 'auto');
sourceSelect.appendChild(autoOpt);
for (const [code, name] of LANGUAGES) {
  sourceSelect.appendChild(new Option(name, code));
  targetSelect.appendChild(new Option(name, code));
}

let uiLang = 'en';
let debounceTimer = null;
let translateSeq = 0;

function getLabels() {
  return DICT[uiLang] || DICT.en;
}

function applyLabels() {
  const d = getLabels();
  autoOpt.textContent = d.autoDetect;
  inputEl.placeholder = d.placeholder;
  translateBtn.textContent = d.translate;
  clearBtn.textContent = d.clear;
  copyBtn.textContent = d.copy;
  closeBtn.title = d.close;
}

function getDefaultTargetLang() {
  const browserLang = navigator.language || 'en';
  if (browserLang.startsWith('zh')) {
    return (browserLang.toLowerCase() === 'zh-tw' || browserLang.toLowerCase() === 'zh-hk') ? 'zh-Hant' : 'zh';
  }
  const shortCode = browserLang.split('-')[0];
  const match = LANGUAGES.find(l => l[0] === shortCode);
  return match ? shortCode : 'zh';
}

chrome.storage.local.get(['sourceLang', 'targetLang', 'uiLang'], (res) => {
  const defaultUi = (navigator.language || 'en').startsWith('zh') ? 'zh' : 'en';
  uiLang = res.uiLang || defaultUi;
  applyLabels();
  if (res.sourceLang && sourceSelect.querySelector(`option[value="${res.sourceLang}"]`)) {
    sourceSelect.value = res.sourceLang;
  } else {
    sourceSelect.value = 'en';
  }
  if (res.targetLang && targetSelect.querySelector(`option[value="${res.targetLang}"]`)) {
    targetSelect.value = res.targetLang;
  } else {
    targetSelect.value = getDefaultTargetLang();
  }
});

chrome.storage.onChanged.addListener((changes) => {
  if (changes.uiLang) {
    uiLang = changes.uiLang.newValue || 'en';
    applyLabels();
  }
  let langChanged = false;
  if (changes.sourceLang && sourceSelect.querySelector(`option[value="${changes.sourceLang.newValue}"]`)) {
    sourceSelect.value = changes.sourceLang.newValue;
    langChanged = true;
  }
  if (changes.targetLang && targetSelect.querySelector(`option[value="${changes.targetLang.newValue}"]`)) {
    targetSelect.value = changes.targetLang.newValue;
    langChanged = true;
  }
  if (langChanged && inputEl.value.trim()) {
    clearTimeout(debounceTimer);
    runTranslate();
  }
});

async function runTranslate() {
  const text = inputEl.value.trim();
  if (!text) {
    translateSeq++;
    resultBox.hidden = true;
    resultTextEl.textContent = '';
    return;
  }
  const seq = ++translateSeq;
  const d = getLabels();
  translateBtn.disabled = true;
  translateBtn.textContent = d.translating;
  resultBox.hidden = false;
  resultTextEl.textContent = d.translating;
  speakResBtn.hidden = true;

  try {
    const resp = await chrome.runtime.sendMessage({
      type: 'translate',
      texts: [text],
      sourceLang: sourceSelect.value || 'auto',
      targetLang: targetSelect.value || 'zh'
    });
    if (seq !== translateSeq) return;
    if (resp && resp.translations && resp.translations[text] !== undefined && !resp.error) {
      resultTextEl.textContent = resp.translations[text];
      speakResBtn.hidden = false;
    } else {
      resultTextEl.textContent = (resp && resp.error) ? resp.error : d.failed;
    }
  } catch (err) {
    if (seq !== translateSeq) return;
    resultTextEl.textContent = d.failed;
  } finally {
    if (seq === translateSeq) {
      translateBtn.disabled = false;
      translateBtn.textContent = getLabels().translate;
    }
  }
}

closeBtn.addEventListener('click', () => window.close());

swapBtn.addEventListener('click', () => {
  if (sourceSelect.value === 'auto') return;
  const prev = sourceSelect.value;
  sourceSelect.value = targetSelect.value;
  targetSelect.value = prev;
  if (inputEl.value.trim()) runTranslate();
});

sourceSelect.addEventListener('change', () => {
  if (inputEl.value.trim()) runTranslate();
});
targetSelect.addEventListener('change', () => {
  if (inputEl.value.trim()) runTranslate();
});

clearBtn.addEventListener('click', () => {
  clearTimeout(debounceTimer);
  translateSeq++;
  inputEl.value = '';
  resultBox.hidden = true;
  resultTextEl.textContent = '';
  inputEl.focus();
});

speakOrigBtn.addEventListener('click', async () => {
  const text = inputEl.value.trim();
  if (!text) return;
  const lang = sourceSelect.value === 'auto' ? 'en' : sourceSelect.value;
  try {
    await chrome.runtime.sendMessage({ type: 'speak', text, lang });
  } catch {}
});

speakResBtn.addEventListener('click', async () => {
  const text = resultTextEl.textContent.trim();
  if (!text) return;
  try {
    await chrome.runtime.sendMessage({ type: 'speak', text, lang: targetSelect.value || 'zh' });
  } catch {}
});

copyBtn.addEventListener('click', async () => {
  const text = resultTextEl.textContent;
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    const d = getLabels();
    copyBtn.textContent = '✓ ' + d.copied;
    setTimeout(() => {
      copyBtn.textContent = getLabels().copy;
    }, 1200);
  } catch (e) {}
});

translateBtn.addEventListener('click', () => {
  clearTimeout(debounceTimer);
  runTranslate();
});

inputEl.addEventListener('input', () => {
  clearTimeout(debounceTimer);
  if (!inputEl.value.trim()) {
    translateSeq++;
    resultBox.hidden = true;
    resultTextEl.textContent = '';
    return;
  }
  debounceTimer = setTimeout(runTranslate, 600);
});

inputEl.addEventListener('keydown', (e) => {
  if (e.isComposing) return;
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
    e.preventDefault();
    clearTimeout(debounceTimer);
    runTranslate();
  } else if (e.key === 'Escape') {
    window.close();
  }
});
