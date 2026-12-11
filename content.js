// Content Script — DOM traversal, text replacement & restore

const SKIP_TAGS = new Set([
  'SCRIPT', 'STYLE', 'META', 'LINK', 'NOSCRIPT',
  'TEXTAREA', 'INPUT', 'SELECT', 'OPTION',
  'SVG', 'CANVAS', 'CODE', 'PRE'
]);

let isTranslated = false;
let translatedCount = 0;
let currentMode = 'bilingual';
let currentSource = 'en';
let currentTarget = 'zh';

// Stores original text for translate-only mode: TextNode → originalText
// Bilingual mode uses dataset.original on the DOM span instead
const originalMap = new Map();

let showReaderCapsule = true;
let readerCapsuleDiv = null;
let excludedDomainsRaw = '';

chrome.storage.local.get(['showReaderCapsule', 'excludedDomains'], (res) => {
  if (res.showReaderCapsule !== undefined) showReaderCapsule = res.showReaderCapsule;
  if (res.excludedDomains !== undefined) excludedDomainsRaw = res.excludedDomains;
});

chrome.storage.onChanged.addListener((changes) => {
  if (changes.showReaderCapsule !== undefined) {
    showReaderCapsule = changes.showReaderCapsule.newValue;
    updateReaderCapsule();
  }
  if (changes.excludedDomains !== undefined) {
    excludedDomainsRaw = changes.excludedDomains.newValue || '';
  }
});

function isDomainExcluded() {
  const host = window.location.hostname.toLowerCase();
  if (!host || !excludedDomainsRaw) return false;
  const list = excludedDomainsRaw.split(/[\n,]+/).map(s => s.trim().toLowerCase()).filter(Boolean);
  return list.some(d => host === d || host.endsWith('.' + d));
}

// ── Inject CSS ────────────────────────────────────────

function injectStyles() {
  if (!document.getElementById('ai-translator-shared-tokens')) {
    const tokenLink = document.createElement('link');
    tokenLink.id = 'ai-translator-shared-tokens';
    tokenLink.rel = 'stylesheet';
    tokenLink.href = chrome.runtime.getURL('shared/tokens.css');
    (document.head || document.documentElement).appendChild(tokenLink);
  }

  if (document.getElementById('ai-translator-injected-styles')) return;
  const style = document.createElement('style');
  style.id = 'ai-translator-injected-styles';
  style.textContent = `
.ai-pair {
  display: inline-flex;
  flex-direction: column;
  line-height: 1.3;
  vertical-align: baseline;
}
.ai-pair .ai-trans {
  font-size: inherit;
  color: inherit;
}
.ai-pair .ai-orig {
  font-size: 0.7em;
  opacity: 0.55;
  line-height: 1.2;
}

#ai-web-translator-tooltip,
#ai-manual-translator-window,
#ai-reader-capsule,
#ai-web-translator-bubble,
.ai-ocr-popup {
  color-scheme: light dark;
}

/* Select-to-Translate Tooltip (follows shared/tokens.css) */
#ai-web-translator-tooltip {
  position: absolute;
  z-index: 2147483647;
  background: var(--nt-bg-surface-glass, rgba(250, 249, 246, 0.94));
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border: 1px solid var(--nt-border-color, #ccc9bf);
  border-radius: var(--nt-radius-lg, 12px);
  padding: 12px 14px;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.16), 0 2px 6px rgba(0, 0, 0, 0.06);
  font-size: 13.5px;
  color: var(--nt-text-primary, #151513);
  max-width: 360px;
  word-wrap: break-word;
  display: none;
  font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  animation: ai-bubble-pop 0.18s cubic-bezier(0.34, 1.56, 0.64, 1);
}
#ai-web-translator-tooltip .tooltip-header {
  font-weight: 600;
  margin-bottom: 8px;
  font-size: 12px;
  color: var(--nt-accent, #1a73e8);
  display: flex;
  justify-content: space-between;
  align-items: center;
}
#ai-web-translator-tooltip .tooltip-header .star {
  font-size: 10px;
  opacity: 0.75;
}
#ai-web-translator-original-container {
  margin-bottom: 10px;
  color: var(--nt-text-secondary, #3f3e3a);
  font-style: italic;
  border-bottom: 1px dashed var(--nt-border-color, #ccc9bf);
  padding-bottom: 8px;
  max-height: 100px;
  overflow-y: auto;
}
#ai-web-translator-result-container {
  color: var(--nt-text-primary, #151513);
  font-size: 14.5px;
  font-weight: 500;
  line-height: 1.5;
  max-height: 200px;
  overflow-y: auto;
}
#ai-web-translator-tooltip .speak-btn {
  float: left;
  margin-right: 8px;
  margin-top: 2px;
  cursor: pointer;
  opacity: 0.65;
  font-size: 14px;
  user-select: none;
  transition: opacity 0.2s, transform 0.15s;
}
#ai-web-translator-tooltip .speak-btn:hover {
  opacity: 1;
  transform: scale(1.12);
}

/* Manual Input Translator Floating Window (follows shared/tokens.css) */
#ai-manual-translator-window {
  position: fixed;
  z-index: 2147483647;
  width: 380px;
  max-width: calc(100vw - 24px);
  background: var(--nt-bg-surface-glass, rgba(250, 249, 246, 0.94));
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border: 1px solid var(--nt-border-strong, #a4a095);
  border-radius: var(--nt-radius-lg, 12px);
  padding: 12px 14px 14px;
  box-shadow: 0 14px 38px rgba(0, 0, 0, 0.2), 0 2px 8px rgba(0, 0, 0, 0.08);
  font-size: 13px;
  color: var(--nt-text-primary, #151513);
  font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  display: none;
  flex-direction: column;
  gap: 10px;
  box-sizing: border-box;
  animation: ai-bubble-pop 0.18s cubic-bezier(0.34, 1.56, 0.64, 1);
}
#ai-manual-translator-window .manual-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  cursor: grab;
  user-select: none;
  padding-bottom: 6px;
  border-bottom: 1px solid var(--nt-border-color, #ccc9bf);
}
#ai-manual-translator-window .manual-header:active {
  cursor: grabbing;
}
#ai-manual-translator-window .manual-title {
  font-weight: 600;
  font-size: 13px;
  color: var(--nt-accent, #1a73e8);
  display: flex;
  align-items: center;
  gap: 5px;
}
#ai-manual-translator-window.is-mac .manual-close-btn {
  order: -1;
}
#ai-manual-translator-window.is-mac .manual-title {
  flex: 1;
}
#ai-manual-translator-window .manual-close-btn {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  border: none;
  background: var(--nt-bg-hover, rgba(0, 0, 0, 0.06));
  color: var(--nt-text-secondary, #3f3e3a);
  font-size: 12px;
  line-height: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  padding: 0;
  transition: background 0.15s, color 0.15s, transform 0.1s;
  flex-shrink: 0;
}
#ai-manual-translator-window .manual-close-btn:hover {
  background: var(--nt-bg-active, rgba(0, 0, 0, 0.12));
  color: var(--nt-text-primary, #151513);
}
#ai-manual-translator-window .manual-lang-row {
  display: flex;
  align-items: center;
  gap: 6px;
}
#ai-manual-translator-window .manual-lang-select {
  flex: 1;
  min-width: 0;
  padding: 6px 8px;
  border-radius: var(--nt-radius-sm, 6px);
  border: 1px solid var(--nt-border-strong, #a4a095);
  background: var(--nt-bg-page, #eceae4);
  color: var(--nt-text-primary, #151513);
  font-size: 12.5px;
  font-family: inherit;
  cursor: pointer;
  outline: none;
}
#ai-manual-translator-window .manual-lang-select:focus {
  border-color: var(--nt-accent, #1a73e8);
  box-shadow: 0 0 0 3px var(--nt-accent-ring, rgba(26, 115, 232, 0.2));
}
#ai-manual-translator-window .manual-swap-btn {
  width: 30px;
  height: 30px;
  border-radius: var(--nt-radius-sm, 6px);
  border: 1px solid var(--nt-border-strong, #a4a095);
  background: var(--nt-bg-subtle, #e2dfd7);
  color: var(--nt-text-secondary, #3f3e3a);
  font-size: 13px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  flex-shrink: 0;
  transition: background 0.15s, color 0.15s, border-color 0.15s;
}
#ai-manual-translator-window .manual-swap-btn:hover {
  background: var(--nt-accent-tint, rgba(26, 115, 232, 0.08));
  border-color: var(--nt-accent, #1a73e8);
  color: var(--nt-accent, #1a73e8);
}
#ai-manual-translator-window .manual-textarea {
  width: 100%;
  min-height: 82px;
  max-height: 220px;
  resize: vertical;
  padding: 8px 10px;
  border-radius: var(--nt-radius-sm, 6px);
  border: 1px solid var(--nt-border-strong, #a4a095);
  background: var(--nt-bg-page, #eceae4);
  color: var(--nt-text-primary, #151513);
  font-size: 13px;
  line-height: 1.45;
  font-family: inherit;
  box-sizing: border-box;
  outline: none;
  transition: border-color 0.15s, box-shadow 0.15s;
}
#ai-manual-translator-window .manual-textarea:focus {
  border-color: var(--nt-accent, #1a73e8);
  box-shadow: 0 0 0 3px var(--nt-accent-ring, rgba(26, 115, 232, 0.2));
}
#ai-manual-translator-window .manual-actions-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
#ai-manual-translator-window .manual-tool-group {
  display: flex;
  align-items: center;
  gap: 6px;
}
#ai-manual-translator-window .manual-icon-btn {
  border: 1px solid var(--nt-border-strong, #a4a095);
  background: var(--nt-bg-surface, #faf9f6);
  color: var(--nt-text-primary, #151513);
  border-radius: var(--nt-radius-sm, 6px);
  padding: 5px 10px;
  font-size: 12px;
  cursor: pointer;
  line-height: 1.2;
  transition: background 0.15s, color 0.15s;
}
#ai-manual-translator-window .manual-icon-btn:hover {
  background: var(--nt-bg-hover, rgba(0, 0, 0, 0.06));
}
#ai-manual-translator-window .manual-translate-submit {
  background: var(--nt-accent, #1a73e8);
  color: var(--nt-accent-contrast, #ffffff);
  border: none;
  border-radius: var(--nt-radius-sm, 6px);
  padding: 6px 14px;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.15s, transform 0.1s;
}
#ai-manual-translator-window .manual-translate-submit:hover:not(:disabled) {
  background: var(--nt-accent-hover, #1557b0);
}
#ai-manual-translator-window .manual-translate-submit:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
#ai-manual-translator-window .manual-result-box {
  border-top: 1px solid var(--nt-border-color, #ccc9bf);
  padding-top: 10px;
  display: none;
  flex-direction: column;
  gap: 6px;
}
#ai-manual-translator-window .manual-result-tools {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 6px;
}
#ai-manual-translator-window .manual-result-text {
  color: var(--nt-text-primary, #151513);
  font-size: 14px;
  font-weight: 500;
  line-height: 1.5;
  max-height: 190px;
  overflow-y: auto;
  white-space: pre-wrap;
  word-break: break-word;
  user-select: text;
}

/* Floating spherical translation bubble */
#ai-web-translator-bubble {
  position: absolute;
  z-index: 2147483647;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--nt-accent, #1a73e8), var(--nt-accent-hover, #1557b0));
  color: var(--nt-accent-contrast, #ffffff);
  box-shadow: 0 3px 10px rgba(26, 115, 232, 0.4), 0 1px 3px rgba(0, 0, 0, 0.2);
  display: none;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  user-select: none;
  transition: transform 0.16s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.16s ease;
  animation: ai-bubble-pop 0.22s cubic-bezier(0.34, 1.56, 0.64, 1);
  border: 1px solid rgba(255, 255, 255, 0.25);
  box-sizing: border-box;
}
#ai-web-translator-bubble:hover {
  transform: scale(1.18);
  box-shadow: 0 5px 14px rgba(26, 115, 232, 0.55), 0 2px 4px rgba(0, 0, 0, 0.25);
}
#ai-web-translator-bubble:active {
  transform: scale(0.95);
}
@keyframes ai-bubble-pop {
  0% { transform: scale(0.4); opacity: 0; }
  100% { transform: scale(1); opacity: 1; }
}

/* Floating Reader Capsule */
#ai-reader-capsule {
  position: fixed;
  bottom: 24px;
  right: 24px;
  z-index: 2147483646;
  display: none;
  align-items: center;
  gap: 8px;
  padding: 7px 14px;
  background: var(--nt-bg-surface-glass, rgba(250, 249, 246, 0.94));
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  border: 1px solid var(--nt-border-color, #ccc9bf);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.14), 0 2px 6px rgba(0, 0, 0, 0.05);
  border-radius: 9999px;
  font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  font-size: 12px;
  color: var(--nt-text-primary, #151513);
  user-select: none;
  transition: box-shadow 0.2s ease, transform 0.2s ease;
}
#ai-reader-capsule:hover {
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.18), 0 3px 8px rgba(0, 0, 0, 0.08);
  transform: translateY(-2px);
}
#ai-reader-capsule .capsule-status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background-color: #10b981;
  display: inline-block;
}
#ai-reader-capsule.translating .capsule-status-dot {
  background-color: var(--nt-accent, #1a73e8);
  animation: ai-pulse 1.2s infinite;
}
@keyframes ai-pulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.4; transform: scale(1.3); }
}
#ai-reader-capsule .capsule-btn {
  background: var(--nt-bg-hover, rgba(0, 0, 0, 0.06));
  border: none;
  border-radius: 12px;
  padding: 3px 8px;
  font-size: 11px;
  cursor: pointer;
  color: inherit;
  font-weight: 500;
  transition: background 0.15s, color 0.15s;
}
#ai-reader-capsule .capsule-btn:hover {
  background: var(--nt-bg-active, rgba(0, 0, 0, 0.11));
}
#ai-reader-capsule .capsule-close-btn {
  background: transparent;
  border: none;
  cursor: pointer;
  font-size: 14px;
  color: var(--nt-text-muted, #62605a);
  padding: 0 2px;
  line-height: 1;
}
#ai-reader-capsule .capsule-close-btn:hover {
  color: var(--nt-text-primary, #151513);
}

/* YouTube Dual Subtitles */
.ai-yt-sub-br {
  display: block !important;
  content: "" !important;
  line-height: 0 !important;
  margin: 0 !important;
  padding: 0 !important;
}
.ai-yt-sub {
  display: inline !important;
  font-size: 0.88em !important;
  line-height: 1.25 !important;
  user-select: text !important;
}

@media (prefers-color-scheme: dark) {
  #ai-web-translator-tooltip {
    box-shadow: 0 12px 32px rgba(0, 0, 0, 0.5);
  }
  #ai-web-translator-bubble {
    box-shadow: 0 3px 12px rgba(0, 0, 0, 0.5), 0 0 10px rgba(138, 180, 248, 0.35);
    border: 1px solid rgba(255, 255, 255, 0.15);
  }
  #ai-reader-capsule {
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45);
  }
  .ai-ocr-popup {
    --ai-ocr-bg: var(--nt-bg-surface, #1b1b19) !important;
    --ai-ocr-border: var(--nt-border-strong, #4d4d47) !important;
    --ai-ocr-color: var(--nt-text-primary, #f2f1ec) !important;
    --ai-ocr-header-bg: var(--nt-bg-page, #111110) !important;
    --ai-ocr-divider: var(--nt-border-color, #33332f) !important;
    --ai-ocr-orig-color: var(--nt-text-muted, #94928a) !important;
    --ai-ocr-trans-color: var(--nt-accent, #8ab4f8) !important;
    --ai-ocr-footer-bg: var(--nt-bg-subtle, #242421) !important;
  }
  #ai-manual-translator-window {
    box-shadow: 0 14px 38px rgba(0, 0, 0, 0.55);
  }
}
  `;
  (document.head || document.documentElement).appendChild(style);
}
injectStyles();

// ── DOM walk ──────────────────────────────────────────

const EXTENSION_UI_SELECTOR = '[data-ai-translator-ui], #ai-web-translator-tooltip, #ai-web-translator-bubble, #ai-reader-capsule, .ai-ocr-popup, .ai-crop-overlay, #ai-manual-translator-window, .ai-pair, .ai-yt-sub';

function isExtensionUiNode(node) {
  if (!node) return false;
  const el = node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement;
  return !!(el && typeof el.closest === 'function' && el.closest(EXTENSION_UI_SELECTOR));
}

function* walkTextNodes(root) {
  if (isExtensionUiNode(root)) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (!node.textContent.trim()) return NodeFilter.FILTER_REJECT;
      const el = node.parentElement;
      if (!el || SKIP_TAGS.has(el.tagName)) return NodeFilter.FILTER_REJECT;
      if (isExtensionUiNode(el)) return NodeFilter.FILTER_REJECT;
      // Skip hidden elements
      const style = window.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden') {
        return NodeFilter.FILTER_REJECT;
      }
      return NodeFilter.FILTER_ACCEPT;
    }
  });
  let n;
  while ((n = walker.nextNode()) !== null) yield n;
}

function gatherTexts(root) {
  const nodes = [];
  for (const node of walkTextNodes(root)) {
    const text = node.textContent.trim();
    if (text.length < 2) continue;          // Skip very short text
    if (isTextTranslated(node)) continue;   // Already translated
    nodes.push({ node, text });
  }
  return nodes;
}

// ── Translation marks ─────────────────────────────────

const TRANS_MARK = '__ai_translated__';
let translatedNodes = new WeakSet();

function markTextNode(node) {
  if (node) {
    translatedNodes.add(node);
  }
}

function isTextTranslated(node) {
  if (!node) return false;
  return translatedNodes.has(node) || isExtensionUiNode(node);
}

const BLOCK_TAGS = new Set([
  'P', 'DIV', 'ARTICLE', 'SECTION', 'MAIN', 'ASIDE', 'NAV', 'HEADER', 'FOOTER',
  'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'LI', 'BLOCKQUOTE', 'TD', 'TH', 'FIGCAPTION', 'DD', 'DT'
]);

function getBlockContainer(node) {
  let curr = node.nodeType === Node.TEXT_NODE ? node.parentElement : node;
  while (curr && curr !== document.body && curr !== document.documentElement) {
    if (BLOCK_TAGS.has(curr.tagName)) return curr;
    curr = curr.parentElement;
  }
  return (node.nodeType === Node.TEXT_NODE ? node.parentElement : node) || document.body;
}

// ── Translate page (Viewport-First Active Dynamic Translation) ──

let pageTranslationObserver = null;
let pageTranslationMutationObserver = null;
let pendingPageTranslations = new Set();
let pageTranslateTimeout = null;
let elementsToObserve = new Map();
let isTranslating = false;
let activeBatchCount = 0;

function getOrCreateReaderCapsule() {
  if (readerCapsuleDiv) return readerCapsuleDiv;
  readerCapsuleDiv = document.createElement('div');
  readerCapsuleDiv.id = 'ai-reader-capsule';
  readerCapsuleDiv.setAttribute('data-ai-translator-ui', 'true');
  readerCapsuleDiv.innerHTML = `
    <span class="capsule-status-dot"></span>
    <span class="capsule-text" id="ai-capsule-text">Ready</span>
    <button class="capsule-btn" id="ai-capsule-mode-btn" title="Toggle Mode">Bilingual</button>
    <button class="capsule-close-btn" id="ai-capsule-restore-btn" title="Restore Original (✕)">✕</button>
  `;
  document.body.appendChild(readerCapsuleDiv);

  const modeBtn = readerCapsuleDiv.querySelector('#ai-capsule-mode-btn');
  const restoreBtn = readerCapsuleDiv.querySelector('#ai-capsule-restore-btn');

  modeBtn.addEventListener('click', () => {
    const newMode = currentMode === 'translate-only' ? 'bilingual' : 'translate-only';
    restorePage();
    translatePage(newMode, currentSource, currentTarget);
  });

  restoreBtn.addEventListener('click', () => {
    restorePage();
  });

  return readerCapsuleDiv;
}

function updateReaderCapsule() {
  if (!showReaderCapsule || !isTranslated) {
    if (readerCapsuleDiv) readerCapsuleDiv.style.display = 'none';
    return;
  }
  const cap = getOrCreateReaderCapsule();
  cap.style.display = 'flex';
  const textEl = cap.querySelector('#ai-capsule-text');
  const modeBtn = cap.querySelector('#ai-capsule-mode-btn');

  if (isTranslating) {
    cap.classList.add('translating');
    textEl.textContent = `Translating... (${translatedCount})`;
  } else {
    cap.classList.remove('translating');
    textEl.textContent = `Translated: ${translatedCount}`;
  }

  modeBtn.textContent = currentMode === 'translate-only' ? 'Single' : 'Bilingual';
}

function notifyStatusChange() {
  updateReaderCapsule();
  try {
    chrome.runtime.sendMessage({
      type: 'page_translation_status',
      isTranslated,
      isTranslating,
      count: translatedCount,
      mode: currentMode,
      sourceLang: currentSource,
      targetLang: currentTarget
    }).catch(() => {});
  } catch (e) {}
}

function isInViewport(el) {
  if (!el || typeof el.getBoundingClientRect !== 'function') return false;
  const rect = el.getBoundingClientRect();
  const vh = window.innerHeight || document.documentElement.clientHeight;
  const vw = window.innerWidth || document.documentElement.clientWidth;
  return (
    rect.bottom >= -200 &&
    rect.top <= vh + 300 &&
    rect.right >= -50 &&
    rect.left <= vw + 50
  );
}

let isBatchRunning = false;
let scrollCheckTimeout = null;

function onWindowScroll() {
  if (!isTranslated || elementsToObserve.size === 0) return;
  if (scrollCheckTimeout) return;
  scrollCheckTimeout = setTimeout(() => {
    scrollCheckTimeout = null;
    let found = false;
    for (const [el, entries] of elementsToObserve.entries()) {
      if (isInViewport(el)) {
        pendingPageTranslations.add(el);
        found = true;
      }
    }
    if (found) {
      schedulePageTranslationBatch();
    }
  }, 200);
}

function schedulePageTranslationBatch() {
  if (!isTranslated) return;
  if (pageTranslateTimeout) return;
  pageTranslateTimeout = setTimeout(() => {
    pageTranslateTimeout = null;
    processPageTranslationBatch();
  }, 100);
}

async function processPageTranslationBatch() {
  if (!isTranslated) return;
  if (isBatchRunning) {
    schedulePageTranslationBatch();
    return;
  }
  if (pendingPageTranslations.size === 0) {
    if (activeBatchCount === 0) {
      isTranslating = false;
      notifyStatusChange();
    }
    return;
  }

  isBatchRunning = true;
  isTranslating = true;
  activeBatchCount++;
  notifyStatusChange();

  try {
    const elements = Array.from(pendingPageTranslations);
    pendingPageTranslations.clear();

    const entriesToTranslate = [];
    for (const el of elements) {
      if (elementsToObserve.has(el)) {
        entriesToTranslate.push(...elementsToObserve.get(el));
        elementsToObserve.delete(el);
      }
    }

    const validEntries = entriesToTranslate.filter(e => e.node.parentNode && !isTextTranslated(e.node));
    if (validEntries.length === 0) {
      activeBatchCount--;
      return;
    }

    const CHUNK = 20;

    for (let i = 0; i < validEntries.length; i += CHUNK) {
      if (!isTranslated) break;

      const chunkEntries = validEntries.slice(i, i + CHUNK);
      const chunkTexts = chunkEntries.map(e => e.text);

      let resp = null;
      try {
        resp = await chrome.runtime.sendMessage({
          type: 'translate',
          texts: chunkTexts,
          sourceLang: currentSource,
          targetLang: currentTarget
        });
      } catch (e) {
        console.warn('Translation batch error:', e);
      }

      if (!isTranslated) break;

      if (resp?.translations && !resp.error) {
        let chunkApplied = 0;
        for (const { node, text } of chunkEntries) {
          const translated = resp.translations[text];
          if (!translated || translated === text) continue;

          if (currentMode === 'translate-only') {
            if (!originalMap.has(node)) {
              originalMap.set(node, text);
            }
            node.textContent = translated;
            markTextNode(node);
          } else {
            applyBilingual(node, text, translated);
            markTextNode(node);
          }
          chunkApplied++;
        }
        translatedCount += chunkApplied;
        notifyStatusChange();
      } else {
        // Translation failed or error returned: put unapplied nodes back into elementsToObserve
        for (const item of chunkEntries) {
          if (item.node.parentNode && !isTextTranslated(item.node)) {
            const container = getBlockContainer(item.node);
            if (!elementsToObserve.has(container)) {
              elementsToObserve.set(container, []);
              if (pageTranslationObserver) pageTranslationObserver.observe(container);
            }
            elementsToObserve.get(container).push(item);
          }
        }
      }
    }

    activeBatchCount--;
  } finally {
    isBatchRunning = false;
    if (pendingPageTranslations.size > 0) {
      schedulePageTranslationBatch();
    } else if (activeBatchCount === 0) {
      isTranslating = false;
      notifyStatusChange();
    }
  }
}

function observeNewNodes(root) {
  if (!isTranslated || isExtensionUiNode(root)) return;
  const textEntries = gatherTexts(root);
  const newElements = new Map();
  for (const entry of textEntries) {
    const container = getBlockContainer(entry.node);
    if (!container) continue;
    if (!elementsToObserve.has(container) && !newElements.has(container)) {
      newElements.set(container, []);
    }
    const map = newElements.has(container) ? newElements : elementsToObserve;
    map.get(container).push(entry);
  }

  let hasViewportNew = false;
  for (const [el, entries] of newElements.entries()) {
    elementsToObserve.set(el, entries);
    if (isInViewport(el)) {
      pendingPageTranslations.add(el);
      hasViewportNew = true;
    } else if (pageTranslationObserver) {
      pageTranslationObserver.observe(el);
    }
  }

  if (hasViewportNew) {
    schedulePageTranslationBatch();
  }
}

async function translatePage(mode, sourceLang, targetLang) {
  if (isDomainExcluded()) {
    console.log('[Nano Translator] Current domain is excluded from page translation.');
    return 0;
  }
  currentMode = mode;
  currentSource = sourceLang;
  currentTarget = targetLang;
  isTranslated = true;
  isTranslating = true;
  notifyStatusChange();

  window.removeEventListener('scroll', onWindowScroll);
  window.addEventListener('scroll', onWindowScroll, { passive: true });

  if (pageTranslationObserver) pageTranslationObserver.disconnect();
  if (pageTranslationMutationObserver) pageTranslationMutationObserver.disconnect();
  pendingPageTranslations.clear();
  elementsToObserve.clear();

  pageTranslationObserver = new IntersectionObserver((entries) => {
    let triggered = false;
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const el = entry.target;
        pageTranslationObserver.unobserve(el);
        pendingPageTranslations.add(el);
        triggered = true;
      }
    });
    if (triggered) {
      schedulePageTranslationBatch();
    }
  }, { rootMargin: '400px 0px 400px 0px' });

  // Gather texts across body grouped by block container
  const textEntries = gatherTexts(document.body);
  const newElements = new Map();
  for (const entry of textEntries) {
    const container = getBlockContainer(entry.node);
    if (!container) continue;
    if (!elementsToObserve.has(container) && !newElements.has(container)) {
      newElements.set(container, []);
    }
    const map = newElements.has(container) ? newElements : elementsToObserve;
    map.get(container).push(entry);
  }

  const immediateElements = [];
  for (const [el, entries] of newElements.entries()) {
    elementsToObserve.set(el, entries);
    if (isInViewport(el)) {
      immediateElements.push(el);
    } else {
      pageTranslationObserver.observe(el);
    }
  }

  // Setup MutationObserver to catch dynamically loaded content
  pageTranslationMutationObserver = new MutationObserver((mutations) => {
    mutations.forEach(mutation => {
      if (isExtensionUiNode(mutation.target)) return;
      if (mutation.addedNodes.length > 0) {
        mutation.addedNodes.forEach(node => {
          if (isExtensionUiNode(node)) return;
          if (node.nodeType === Node.ELEMENT_NODE) {
            observeNewNodes(node);
          } else if (node.nodeType === Node.TEXT_NODE) {
            if (node.parentElement) {
              observeNewNodes(node.parentElement);
            }
          }
        });
      }
    });
  });
  pageTranslationMutationObserver.observe(document.body, { childList: true, subtree: true });

  // Immediately process current viewport text and wait for this initial batch
  if (immediateElements.length > 0) {
    for (const el of immediateElements) {
      pendingPageTranslations.add(el);
    }
    await processPageTranslationBatch();
  } else if (pendingPageTranslations.size > 0) {
    await processPageTranslationBatch();
  } else {
    isTranslating = false;
    notifyStatusChange();
  }

  return translatedCount;
}

// ── Bilingual mode ────────────────────────────────────

function applyBilingual(textNode, original, translated) {
  const parent = textNode.parentElement;
  if (!parent) return;

  const pair = document.createElement('span');
  pair.className = 'ai-pair';
  pair.dataset.original = original;

  const t = document.createElement('span');
  t.className = 'ai-trans';
  t.textContent = translated;

  const o = document.createElement('span');
  o.className = 'ai-orig';
  o.textContent = original;

  pair.appendChild(t);
  pair.appendChild(o);
  parent.replaceChild(pair, textNode);
}

// ── Restore original text ─────────────────────────────

function restorePage() {
  isTranslated = false;
  isTranslating = false;
  activeBatchCount = 0;
  isBatchRunning = false;

  window.removeEventListener('scroll', onWindowScroll);

  if (pageTranslationObserver) {
    pageTranslationObserver.disconnect();
    pageTranslationObserver = null;
  }
  if (pageTranslationMutationObserver) {
    pageTranslationMutationObserver.disconnect();
    pageTranslationMutationObserver = null;
  }
  if (pageTranslateTimeout) {
    clearTimeout(pageTranslateTimeout);
    pageTranslateTimeout = null;
  }
  pendingPageTranslations.clear();
  elementsToObserve.clear();
  translatedNodes = new WeakSet();

  // 1. Restore text nodes modified in translate-only mode
  for (const [node, original] of originalMap.entries()) {
    if (node.parentNode) {
      node.textContent = original;
    }
  }
  originalMap.clear();

  // 2. Remove bilingual spans
  document.querySelectorAll('.ai-pair').forEach(span => {
    const orig = span.dataset.original || '';
    const textNode = document.createTextNode(orig);
    span.parentNode?.replaceChild(textNode, span);
  });

  // 3. Clean up marks
  document.querySelectorAll('[' + TRANS_MARK + ']').forEach(el => {
    el.removeAttribute(TRANS_MARK);
  });

  translatedCount = 0;
  notifyStatusChange();
}

// ── Message listener ──────────────────────────────────

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'translate') {
    restorePage();
    translatePage(
      request.mode || 'bilingual',
      request.sourceLang || 'en',
      request.targetLang || 'zh'
    ).then(count => {
      sendResponse({ status: 'done', count: translatedCount });
    }).catch(err => {
      sendResponse({ status: 'error', error: err.message });
    });
    return true;
  }

  if (request.action === 'restore') {
    restorePage();
    sendResponse({ status: 'restored' });
    return true;
  }

  if (request.action === 'getStatus') {
    sendResponse({
      isTranslated,
      isTranslating,
      mode: currentMode,
      count: translatedCount,
      sourceLang: currentSource,
      targetLang: currentTarget
    });
    return true;
  }

  if (request.action === 'update_capsule_visibility') {
    showReaderCapsule = !!request.show;
    updateReaderCapsule();
    sendResponse({ ok: true });
    return true;
  }

  if (request.action === 'open_manual_translator') {
    openManualTranslatorWindow(request);
    sendResponse({ ok: true });
    return true;
  }

  if (request.action === 'get_selection_with_context') {
    const sel = window.getSelection();
    const text = sel ? sel.toString().trim() : '';
    let contextSentence = '';
    if (text && text.length <= 60 && sel.anchorNode) {
      try {
        const el = sel.anchorNode.nodeType === Node.TEXT_NODE
          ? sel.anchorNode.parentElement
          : sel.anchorNode;
        const block = el && typeof el.closest === 'function'
          ? el.closest('p, li, td, th, h1, h2, h3, h4, h5, h6, blockquote, article, section, div')
          : el;
        const rawBlock = ((block && (block.innerText || block.textContent)) || '').replace(/\s+/g, ' ').trim();
        if (rawBlock && rawBlock.length <= 1500) {
          const idx = rawBlock.indexOf(text);
          if (idx !== -1) {
            const leftSlice = rawBlock.slice(Math.max(0, idx - 140), idx);
            const rightSlice = rawBlock.slice(idx + text.length, idx + text.length + 140);
            const leftBoundary = Math.max(
              leftSlice.lastIndexOf('. '),
              leftSlice.lastIndexOf('! '),
              leftSlice.lastIndexOf('? '),
              leftSlice.lastIndexOf('。'),
              leftSlice.lastIndexOf('！'),
              leftSlice.lastIndexOf('？')
            );
            const prefix = leftBoundary >= 0 ? leftSlice.slice(leftBoundary + 1).trimStart() : leftSlice;
            const rightMatch = rightSlice.search(/[.!?。！？]/);
            const suffix = rightMatch >= 0 ? rightSlice.slice(0, rightMatch + 1) : rightSlice;
            const candidate = (prefix + text + suffix).trim();
            if (candidate.length > text.length + 4) {
              contextSentence = candidate.slice(0, 260);
            }
          }
        }
      } catch (e) {}
    }
    let detectedPageLang = (document.documentElement && document.documentElement.lang) || '';
    if (!detectedPageLang) {
      try {
        const ogLocale = document.querySelector('meta[property="og:locale"]')?.getAttribute('content') || '';
        if (ogLocale) detectedPageLang = ogLocale;
      } catch (e) {}
    }
    if (!detectedPageLang) {
      try {
        const sample = (contextSentence || (document.body && document.body.innerText) || '').slice(0, 600);
        if (/[\u3040-\u309f\u30a0-\u30ff]/.test(sample)) {
          detectedPageLang = 'ja';
        } else if (/[\uac00-\ud7af]/.test(sample)) {
          detectedPageLang = 'ko';
        }
      } catch (e) {}
    }
    sendResponse({
      text,
      contextSentence,
      pageLang: detectedPageLang
    });
    return true;
  }
});

// Notify popup that content script is ready
chrome.runtime.sendMessage({ type: 'content_ready' }).catch(() => { });

// ============================================
// Select-to-Translate & Floating Bubble Feature
// ============================================
let s2tTranslateEnabled = true;
let isExtEnabled = true;
let s2tTriggerMode = 'bubble';

chrome.storage.local.get(['s2tTranslate', 'isEnabled', 'selectToTranslate', 's2tTriggerMode'], (res) => {
  if (res.s2tTranslate !== undefined) {
    s2tTranslateEnabled = (res.s2tTranslate === 'on');
  } else if (res.selectToTranslate !== undefined) {
    s2tTranslateEnabled = (res.selectToTranslate === 'on');
  }
  if (res.isEnabled !== undefined) isExtEnabled = res.isEnabled;
  if (res.s2tTriggerMode) s2tTriggerMode = res.s2tTriggerMode;
});

chrome.storage.onChanged.addListener((changes) => {
  if (changes.s2tTranslate) {
    s2tTranslateEnabled = (changes.s2tTranslate.newValue === 'on');
  }
  if (changes.isEnabled) {
    isExtEnabled = changes.isEnabled.newValue;
  }
  if (changes.s2tTriggerMode) {
    s2tTriggerMode = changes.s2tTriggerMode.newValue || 'bubble';
  }
});

let tooltipDiv = null;
let tooltipOriginal = null;
let tooltipResult = null;
let bubbleDiv = null;
let manualWindowDiv = null;
let currentSelectedText = '';

async function showSelectionTranslation(text, pageX, pageY) {
  if (!text) return;
  if (bubbleDiv) bubbleDiv.style.display = 'none';

  const tooltip = createTooltip();
  tooltipOriginal.textContent = text;
  tooltipResult.style.display = 'block';
  tooltipResult.textContent = 'Translating...';
  tooltipDiv.querySelector('#ai-web-translator-speak-res').style.display = 'none';

  let tx = pageX + 8;
  let ty = pageY + 10;
  const maxTx = window.scrollX + document.documentElement.clientWidth - 380;
  if (tx > maxTx) tx = Math.max(window.scrollX + 10, maxTx);
  tooltip.style.left = `${tx}px`;
  tooltip.style.top = `${ty}px`;
  tooltip.style.display = 'block';

  try {
    const response = await new Promise((resolve, reject) => {
      if (!isContextValid()) {
        reject(new Error('Context invalidated'));
        return;
      }
      try {
        chrome.runtime.sendMessage({ type: 'translateText', text: text }, (res) => {
          if (chrome.runtime.lastError) {
            reject(new Error(chrome.runtime.lastError.message));
          } else {
            resolve(res);
          }
        });
      } catch (err) {
        reject(err);
      }
    });

    if (response && response.translations && response.translations[text]) {
      tooltipResult.textContent = response.translations[text];
      tooltipDiv.querySelector('#ai-web-translator-speak-res').style.display = 'block';
    } else {
      tooltipResult.textContent = 'Translation failed. Built-in AI may not be ready.';
    }
  } catch (err) {
    tooltipResult.textContent = 'Error: Could not connect to extension background.';
  }
}

function createBubble() {
  if (bubbleDiv) return bubbleDiv;
  bubbleDiv = document.createElement('div');
  bubbleDiv.id = 'ai-web-translator-bubble';
  bubbleDiv.setAttribute('data-ai-translator-ui', 'true');
  bubbleDiv.setAttribute('title', 'Translate');
  bubbleDiv.innerHTML = `
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
      <path d="m5 8 6 6"/>
      <path d="m4 14 6-6 2-3"/>
      <path d="M2 5h12"/>
      <path d="M7 2h1"/>
      <path d="m22 22-5-10-5 10"/>
      <path d="M14 18h6"/>
    </svg>
  `;
  document.body.appendChild(bubbleDiv);

  // Prevent mousedown from clearing the text selection
  bubbleDiv.addEventListener('mousedown', (e) => {
    e.preventDefault();
    e.stopPropagation();
  });

  bubbleDiv.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    showSelectionTranslation(currentSelectedText, e.pageX, e.pageY);
  });

  return bubbleDiv;
}

function createTooltip() {
  if (tooltipDiv) return tooltipDiv;
  tooltipDiv = document.createElement('div');
  tooltipDiv.id = 'ai-web-translator-tooltip';
  tooltipDiv.setAttribute('data-ai-translator-ui', 'true');
  tooltipDiv.innerHTML = `
    <div class="tooltip-header">
      <span>Nano local translator</span>
      <span class="star">✧</span>
    </div>
    <div id="ai-web-translator-original-container" class="text-container">
      <span id="ai-web-translator-speak-orig" class="speak-btn" title="Speak Original">🔊</span>
      <span id="ai-web-translator-original"></span>
    </div>
    <div id="ai-web-translator-result-container" class="text-container">
      <span id="ai-web-translator-speak-res" class="speak-btn" title="Speak Translation" style="display:none;">🔊</span>
      <span id="ai-web-translator-result"></span>
    </div>
  `;
  document.body.appendChild(tooltipDiv);
  tooltipOriginal = tooltipDiv.querySelector('#ai-web-translator-original');
  tooltipResult = tooltipDiv.querySelector('#ai-web-translator-result');
  const speakOrigBtn = tooltipDiv.querySelector('#ai-web-translator-speak-orig');
  const speakResBtn = tooltipDiv.querySelector('#ai-web-translator-speak-res');

  speakOrigBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    chrome.storage.local.get(['sourceLang'], (res) => {
      const lang = res.sourceLang || 'en';
      const text = tooltipOriginal.textContent;
      chrome.runtime.sendMessage({ type: 'speak', text: text, lang: lang }).catch(() => {});
    });
  });

  speakResBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    chrome.storage.local.get(['targetLang'], (res) => {
      const lang = res.targetLang || 'zh';
      const text = tooltipResult.textContent;
      chrome.runtime.sendMessage({ type: 'speak', text: text, lang: lang }).catch(() => {});
    });
  });

  tooltipDiv.addEventListener('mouseup', (e) => e.stopPropagation());
  tooltipDiv.addEventListener('mousedown', (e) => e.stopPropagation());
  return tooltipDiv;
}

function isContextValid() {
  if (typeof chrome === 'undefined' || !chrome.runtime || !chrome.runtime.id) {
    try {
      document.removeEventListener('mouseup', onMouseUp);
      document.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('keydown', onGlobalKeyDown, true);
    } catch (e) { }
    return false;
  }
  return true;
}

async function onMouseUp(e) {
  if (isDomainExcluded()) return;
  if (!isContextValid()) return;
  if (!isExtEnabled) return;
  if (!s2tTranslateEnabled) return;
  if (tooltipDiv && tooltipDiv.contains(e.target)) return;
  if (bubbleDiv && bubbleDiv.contains(e.target)) return;
  if (manualWindowDiv && manualWindowDiv.contains(e.target)) return;

  if (s2tTriggerMode === 'alt' && !e.altKey) return;
  if (s2tTriggerMode === 'ctrl' && !e.ctrlKey && !e.metaKey) return;

  setTimeout(() => {
    if (!isContextValid()) return;
    const selection = window.getSelection();
    const text = selection ? selection.toString().trim() : '';

    if (text.length > 0 && text.length < 3000) {
      currentSelectedText = text;

      try {
        const p = chrome.runtime.sendMessage({ type: 'stopSpeak' });
        if (p && typeof p.catch === 'function') p.catch(() => { });
      } catch (err) { }

      if (selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        const rects = range.getClientRects();
        const lastRect = rects.length > 0 ? rects[rects.length - 1] : range.getBoundingClientRect();

        let posX = window.scrollX + lastRect.right + 6;
        let posY = window.scrollY + lastRect.bottom - 20;

        const maxRight = window.scrollX + document.documentElement.clientWidth - 35;
        if (posX > maxRight) {
          posX = window.scrollX + lastRect.left - 30;
        }
        if (posX < window.scrollX + 5) posX = window.scrollX + 5;
        if (posY < window.scrollY + 5) posY = window.scrollY + 5;

        if (s2tTriggerMode === 'direct') {
          showSelectionTranslation(text, posX, posY);
        } else {
          const bubble = createBubble();
          bubble.style.left = `${posX}px`;
          bubble.style.top = `${posY}px`;
          bubble.style.display = 'flex';
        }
      }
    } else if (text.length === 0) {
      if (bubbleDiv) bubbleDiv.style.display = 'none';
      if (tooltipDiv) tooltipDiv.style.display = 'none';
      currentSelectedText = '';
      try {
        const p = chrome.runtime.sendMessage({ type: 'stopSpeak' });
        if (p && typeof p.catch === 'function') p.catch(() => { });
      } catch (err) { }
    }
  }, 10);
}

function onMouseDown(e) {
  if (!isContextValid()) return;
  if (bubbleDiv && !bubbleDiv.contains(e.target)) {
    bubbleDiv.style.display = 'none';
  }
  if (tooltipDiv && !tooltipDiv.contains(e.target)) {
    tooltipDiv.style.display = 'none';
  }
  try {
    const p = chrome.runtime.sendMessage({ type: 'stopSpeak' });
    if (p && typeof p.catch === 'function') p.catch(() => { });
  } catch (err) { }
}

function onGlobalKeyDown(e) {
  if (!isContextValid()) return;
  if (e.key !== 'Escape') return;
  let closedAny = false;
  if (bubbleDiv && bubbleDiv.style.display !== 'none') {
    bubbleDiv.style.display = 'none';
    closedAny = true;
  }
  if (tooltipDiv && tooltipDiv.style.display !== 'none') {
    tooltipDiv.style.display = 'none';
    closedAny = true;
  }
  if (closedAny) {
    try {
      const p = chrome.runtime.sendMessage({ type: 'stopSpeak' });
      if (p && typeof p.catch === 'function') p.catch(() => { });
    } catch (err) { }
  }
}

document.addEventListener('mouseup', onMouseUp);
document.addEventListener('mousedown', onMouseDown);
window.addEventListener('keydown', onGlobalKeyDown, true);

// ============================================
// Hover Translation Feature
// ============================================
let hoverTranslateEnabled = false;

function initHoverTranslation() {
  let hoverTimer = null;
  let lastHoveredElement = null;
  let lastHoveredWord = '';

  chrome.storage.local.get(['hoverTranslate'], (res) => {
    if (res.hoverTranslate !== undefined) {
      hoverTranslateEnabled = (res.hoverTranslate === 'on');
    }
  });

  chrome.storage.onChanged.addListener((changes) => {
    if (changes.hoverTranslate) {
      hoverTranslateEnabled = (changes.hoverTranslate.newValue === 'on');
    }
  });

  document.addEventListener('mousemove', (e) => {
    if (!isExtEnabled || !hoverTranslateEnabled) return;
    // Don't trigger if we're hovering inside our own tooltip or manual translator
    if (tooltipDiv && tooltipDiv.contains(e.target)) return;
    if (manualWindowDiv && manualWindowDiv.contains(e.target)) return;

    clearTimeout(hoverTimer);

    // If text is selected, hover translation is suppressed
    if (window.getSelection().toString().trim().length > 0) return;

    hoverTimer = setTimeout(() => {
      handleHover(e.clientX, e.clientY);
    }, 300); // 300ms hover delay
  });

  async function handleHover(x, y) {
    if (isDomainExcluded()) return;
    if (!isContextValid() || !isExtEnabled || !hoverTranslateEnabled) return;
    
    let range;
    if (document.caretRangeFromPoint) {
      range = document.caretRangeFromPoint(x, y);
    } else if (document.caretPositionFromPoint) {
      const pos = document.caretPositionFromPoint(x, y);
      if (pos) {
        range = document.createRange();
        range.setStart(pos.offsetNode, pos.offset);
        range.collapse(true);
      }
    }

    if (!range) return;

    const node = range.startContainer;
    if (node.nodeType !== Node.TEXT_NODE) return;
    
    // Extract word
    const text = node.textContent;
    const offset = range.startOffset;
    
    // Find word boundaries
    let start = offset;
    let end = offset;
    
    const isWordChar = (char) => /[\w\u4e00-\u9fa5\u3040-\u30ff\u3400-\u4dbf\uf900-\ufaff\uff66-\uff9f]/.test(char);

    if (!text[offset] || !isWordChar(text[offset])) return;

    while (start > 0 && isWordChar(text[start - 1])) start--;
    while (end < text.length && isWordChar(text[end])) end++;

    const word = text.slice(start, end).trim();
    if (!word || word === lastHoveredWord) return;
    
    lastHoveredWord = word;
    lastHoveredElement = node;

    // Show tooltip
    if (tooltipDiv) tooltipDiv.style.display = 'none';

    try {
      const tooltip = createTooltip();
      tooltipOriginal.textContent = word;
      tooltipResult.style.display = 'block';
      tooltipResult.textContent = 'Translating...';
      tooltipDiv.querySelector('#ai-web-translator-speak-res').style.display = 'none';
      tooltip.style.display = 'block';
      
      tooltip.style.left = `${x + window.scrollX + 15}px`;
      tooltip.style.top = `${y + window.scrollY + 20}px`;

      const res = await new Promise((resolve) => {
        chrome.storage.local.get(['sourceLang', 'targetLang'], resolve);
      });
      const sourceLang = res.sourceLang || 'en';
      const targetLang = res.targetLang || 'zh';

      const resp = await chrome.runtime.sendMessage({
        type: 'translateText',
        text: word
      });

      if (resp && resp.translations && resp.translations[word]) {
        tooltipResult.textContent = resp.translations[word];
        tooltipDiv.querySelector('#ai-web-translator-speak-res').style.display = 'block';
      } else {
        tooltipResult.textContent = 'Translation failed.';
      }
    } catch (e) {
      if (tooltipResult) tooltipResult.textContent = 'Error connecting.';
    }
  }

  document.addEventListener('scroll', () => {
    clearTimeout(hoverTimer);
    lastHoveredWord = '';
  }, true);
}

initHoverTranslation();

// ============================================
// YouTube Dual Subtitles Feature
// ============================================
let youtubeDualSubsEnabled = false;
let ytSubConfig = {
  colorMode: 'inherit',
  color: '#ffeb3b',
  opacity: '1',
  position: 'below'
};

function initYoutubeObserver() {
  if (!window.location.hostname.includes('youtube.com')) return;
  
  let observer = null;

  function fixSegmentChildrenOrder(segment) {
    if (!segment || !segment.isConnected) return;
    const br = segment.querySelector('.ai-yt-sub-br');
    const sub = segment.querySelector('.ai-yt-sub');
    if (!br || !sub) return;

    if (ytSubConfig.position === 'above') {
      if (segment.firstChild !== sub) {
        segment.insertBefore(br, segment.firstChild);
        segment.insertBefore(sub, br);
      }
    } else {
      let next = br.nextSibling;
      while (next) {
        const curr = next;
        next = next.nextSibling;
        if (curr !== sub) {
          segment.insertBefore(curr, br);
        }
      }
      if (segment.lastChild !== sub) {
        segment.appendChild(br);
        segment.appendChild(sub);
      }
    }
  }

  function cleanupAllSubs() {
    document.querySelectorAll('.ai-yt-sub-br').forEach(el => el.remove());
    document.querySelectorAll('.ai-yt-sub').forEach(el => el.remove());
  }

  function startObserving() {
    if (observer) return;
    const captionContainer = document.querySelector('.ytp-caption-window-container') || document.body;

    observer = new MutationObserver((mutations) => {
      if (!youtubeDualSubsEnabled || !isExtEnabled) {
        cleanupAllSubs();
        return;
      }

      const segmentsToProcess = new Set();
      mutations.forEach(mutation => {
        let target = mutation.target;
        if (target.nodeType === Node.ELEMENT_NODE && (target.classList.contains('ai-yt-sub') || target.classList.contains('ai-yt-sub-br'))) {
          return;
        }

        if (target.classList && target.classList.contains('ytp-caption-segment')) {
          fixSegmentChildrenOrder(target);
          segmentsToProcess.add(target);
        } else if (mutation.type === 'childList') {
          mutation.addedNodes.forEach(node => {
            if (node.nodeType === Node.ELEMENT_NODE) {
              if (node.classList.contains('ai-yt-sub') || node.classList.contains('ai-yt-sub-br')) return;
              if (node.classList.contains('ytp-caption-segment')) {
                fixSegmentChildrenOrder(node);
                segmentsToProcess.add(node);
              }
              const segments = node.querySelectorAll('.ytp-caption-segment');
              segments.forEach(s => {
                fixSegmentChildrenOrder(s);
                segmentsToProcess.add(s);
              });
            } else if (node.nodeType === Node.TEXT_NODE && node.parentElement?.classList.contains('ytp-caption-segment')) {
              fixSegmentChildrenOrder(node.parentElement);
              segmentsToProcess.add(node.parentElement);
            }
          });
        } else if (mutation.type === 'characterData') {
          const parent = target.parentElement;
          if (parent && parent.classList.contains('ytp-caption-segment')) {
            fixSegmentChildrenOrder(parent);
            segmentsToProcess.add(parent);
          }
        }
      });

      segmentsToProcess.forEach(handleNewSubtitle);
    });

    observer.observe(captionContainer, {
      childList: true,
      subtree: true,
      characterData: true
    });
  }

  function extractOriginalText(node) {
    if (!node) return '';
    let text = '';
    for (const child of node.childNodes) {
      if (child.nodeType === Node.TEXT_NODE) {
        text += child.textContent;
      } else if (child.nodeType === Node.ELEMENT_NODE && !child.classList.contains('ai-yt-sub') && !child.classList.contains('ai-yt-sub-br')) {
        text += extractOriginalText(child);
      }
    }
    return text.trim();
  }

  let translateTimeout = null;
  let pendingTranslations = new Map();
  let lastProcessedSubText = '';
  let subDebounceTimer = null;

  async function handleNewSubtitle(segment) {
    if (isDomainExcluded()) return;
    const text = extractOriginalText(segment);
    if (!text) {
      const oldBr = segment.querySelector('.ai-yt-sub-br');
      const oldSub = segment.querySelector('.ai-yt-sub');
      if (oldBr) oldBr.remove();
      if (oldSub) oldSub.remove();
      return;
    }
    
    const currentTranslated = segment.getAttribute('data-translated-text');
    if (currentTranslated === text) {
      fixSegmentChildrenOrder(segment);
      return;
    }
    
    segment.setAttribute('data-translated-text', text);

    // Prefix-matching deduplication: if words are arriving progressively in quick succession
    if (lastProcessedSubText && text.startsWith(lastProcessedSubText) && (text.length - lastProcessedSubText.length < 15)) {
      clearTimeout(subDebounceTimer);
      subDebounceTimer = setTimeout(() => {
        pendingTranslations.set(segment, text);
        if (!translateTimeout) {
          translateTimeout = setTimeout(processPendingTranslations, 120);
        }
      }, 120);
      lastProcessedSubText = text;
      return;
    }
    lastProcessedSubText = text;

    pendingTranslations.set(segment, text);
    if (!translateTimeout) {
      translateTimeout = setTimeout(processPendingTranslations, 150);
    }
  }

  async function processPendingTranslations() {
    translateTimeout = null;
    if (pendingTranslations.size === 0) return;

    const segments = Array.from(pendingTranslations.keys());
    const texts = Array.from(new Set(pendingTranslations.values()));
    pendingTranslations.clear();

    try {
      const res = await new Promise((resolve) => {
        chrome.storage.local.get(['sourceLang', 'targetLang'], resolve);
      });
      const sourceLang = res.sourceLang || 'auto';
      const targetLang = res.targetLang || 'zh';

      const resp = await chrome.runtime.sendMessage({
        type: 'translate',
        texts: texts,
        sourceLang: sourceLang,
        targetLang: targetLang
      });

      if (resp && resp.translations) {
        segments.forEach(segment => {
          const text = segment.getAttribute('data-translated-text');
          if (text && resp.translations[text]) {
            applySubtitleTranslation(segment, text, resp.translations[text]);
          }
        });
      }
    } catch (e) {
      // Ignore
    }
  }

  function applySubtitleTranslation(segment, originalText, translatedText) {
    if (!segment.isConnected) return;
    if (segment.getAttribute('data-translated-text') !== originalText) return;
    if (!translatedText || translatedText === originalText) {
      const oldBr = segment.querySelector('.ai-yt-sub-br');
      const oldSub = segment.querySelector('.ai-yt-sub');
      if (oldBr) oldBr.remove();
      if (oldSub) oldSub.remove();
      return;
    }

    let br = segment.querySelector('.ai-yt-sub-br');
    let sub = segment.querySelector('.ai-yt-sub');

    if (!sub) {
      sub = document.createElement('span');
      sub.className = 'ai-yt-sub';
    }
    if (!br) {
      br = document.createElement('br');
      br.className = 'ai-yt-sub-br';
    }

    sub.textContent = translatedText;
    if (ytSubConfig.colorMode === 'inherit') {
      sub.style.color = '';
    } else {
      sub.style.color = ytSubConfig.color;
    }
    sub.style.opacity = ytSubConfig.opacity;

    if (ytSubConfig.position === 'above') {
      segment.insertBefore(br, segment.firstChild);
      segment.insertBefore(sub, br);
    } else {
      segment.appendChild(br);
      segment.appendChild(sub);
    }

    fixSegmentChildrenOrder(segment);
  }

  chrome.storage.local.get(['youtubeDualSubs', 'ytSubColorMode', 'ytSubColor', 'ytSubOpacity', 'ytSubPosition'], (res) => {
    if (res.youtubeDualSubs !== undefined) {
      youtubeDualSubsEnabled = (res.youtubeDualSubs === 'on');
    }
    if (res.ytSubColorMode) ytSubConfig.colorMode = res.ytSubColorMode;
    if (res.ytSubColor) ytSubConfig.color = res.ytSubColor;
    if (res.ytSubOpacity) ytSubConfig.opacity = res.ytSubOpacity;
    if (res.ytSubPosition) ytSubConfig.position = res.ytSubPosition;
    
    if (youtubeDualSubsEnabled) startObserving();
  });

  chrome.storage.onChanged.addListener((changes) => {
    if (changes.youtubeDualSubs) {
      youtubeDualSubsEnabled = (changes.youtubeDualSubs.newValue === 'on');
      if (youtubeDualSubsEnabled) {
        startObserving();
      } else {
        cleanupAllSubs();
      }
    }
    const updateExistingSubs = () => {
      document.querySelectorAll('.ytp-caption-segment').forEach(segment => {
        const sub = segment.querySelector('.ai-yt-sub');
        const br = segment.querySelector('.ai-yt-sub-br');
        if (sub) {
          if (ytSubConfig.colorMode === 'inherit') {
            sub.style.color = '';
          } else {
            sub.style.color = ytSubConfig.color;
          }
          sub.style.opacity = ytSubConfig.opacity;
        }
        if (sub && br) {
          if (ytSubConfig.position === 'above') {
            segment.insertBefore(br, segment.firstChild);
            segment.insertBefore(sub, br);
          } else {
            segment.appendChild(br);
            segment.appendChild(sub);
          }
          fixSegmentChildrenOrder(segment);
        }
      });
    };

    if (changes.ytSubColorMode) {
      ytSubConfig.colorMode = changes.ytSubColorMode.newValue;
      updateExistingSubs();
    }
    if (changes.ytSubColor) {
      ytSubConfig.color = changes.ytSubColor.newValue;
      updateExistingSubs();
    }
    if (changes.ytSubOpacity) {
      ytSubConfig.opacity = changes.ytSubOpacity.newValue;
      updateExistingSubs();
    }
    if (changes.ytSubPosition) {
      ytSubConfig.position = changes.ytSubPosition.newValue;
      updateExistingSubs();
    }
  });

  startObserving();
}

initYoutubeObserver();

// ── Screenshot OCR Translation ────────────────────────

let isOcrCropping = false;

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'start_crop') {
    startOcrCropOverlay(request.image);
  } else if (request.action === 'close_all_ocr') {
    document.querySelectorAll('.ai-ocr-popup').forEach(p => p.remove());
  }
});

function startOcrCropOverlay(dataUrl) {
  if (isOcrCropping) return;
  isOcrCropping = true;

  const overlay = document.createElement('div');
  overlay.className = 'ai-crop-overlay';
  overlay.setAttribute('data-ai-translator-ui', 'true');
  Object.assign(overlay.style, {
    position: 'fixed', top: '0', left: '0', width: '100vw', height: '100vh',
    zIndex: '2147483647', cursor: 'crosshair', background: 'rgba(0,0,0,0.3)',
    userSelect: 'none'
  });
  
  const selection = document.createElement('div');
  Object.assign(selection.style, {
    position: 'fixed', border: '2px solid #1a73e8', background: 'rgba(26,115,232,0.2)',
    display: 'none', pointerEvents: 'none', boxSizing: 'border-box'
  });
  
  overlay.appendChild(selection);
  document.body.appendChild(overlay);

  let startX, startY;
  
  const onMouseDown = (e) => {
    startX = e.clientX;
    startY = e.clientY;
    selection.style.left = startX + 'px';
    selection.style.top = startY + 'px';
    selection.style.width = '0px';
    selection.style.height = '0px';
    selection.style.display = 'block';
    
    overlay.addEventListener('mousemove', onMouseMove);
    overlay.addEventListener('mouseup', onMouseUp);
  };
  
  const onMouseMove = (e) => {
    const curX = e.clientX;
    const curY = e.clientY;
    const x = Math.min(startX, curX);
    const y = Math.min(startY, curY);
    const w = Math.abs(curX - startX);
    const h = Math.abs(curY - startY);
    
    selection.style.left = x + 'px';
    selection.style.top = y + 'px';
    selection.style.width = w + 'px';
    selection.style.height = h + 'px';
  };
  
  const onMouseUp = (e) => {
    overlay.removeEventListener('mousemove', onMouseMove);
    overlay.removeEventListener('mouseup', onMouseUp);
    
    const curX = e.clientX;
    const curY = e.clientY;
    const x = Math.min(startX, curX);
    const y = Math.min(startY, curY);
    const w = Math.abs(curX - startX);
    const h = Math.abs(curY - startY);
    
    overlay.remove();
    isOcrCropping = false;
    document.removeEventListener('keydown', onKeyDown);
    
    if (w > 10 && h > 10) {
      processOcrCrop(dataUrl, x, y, w, h);
    }
  };
  
  overlay.addEventListener('mousedown', onMouseDown);
  
  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      overlay.remove();
      isOcrCropping = false;
      document.removeEventListener('keydown', onKeyDown);
    }
  };
  document.addEventListener('keydown', onKeyDown);
}

function processOcrCrop(dataUrl, x, y, w, h) {
  // Center of the cropped area
  const cx = x + w / 2;
  const cy = y + h / 2;
  // Position the popup at the top-right relative to the center
  const popupX = cx;
  const popupY = Math.max(10, cy - 150); // Shift up a bit, ensure it stays on screen

  chrome.storage.local.get(['ocrOpacity', 'ocrBilingual', 'ocrFontColor'], (data) => {
    const opacity = data.ocrOpacity || '1';
    const isBilingual = data.ocrBilingual !== 'off';
    const fontColor = data.ocrFontColor || '#ffffff';
    const popup = createOcrPopup(popupX, popupY, opacity, isBilingual, fontColor);
    popup.setContent('Loading OCR & Translation...', '');
    
    const img = new Image();
    img.onload = () => {
      const dpr = window.devicePixelRatio || 1;
      const canvas = document.createElement('canvas');
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      const ctx = canvas.getContext('2d');
      
      ctx.drawImage(img, x * dpr, y * dpr, w * dpr, h * dpr, 0, 0, w * dpr, h * dpr);
      const croppedDataUrl = canvas.toDataURL('image/png');
      
      chrome.runtime.sendMessage({ type: 'process_ocr', imageData: croppedDataUrl }, (response) => {
        if (response && response.success) {
          if (!response.text) {
            popup.setContent('No text found in selection.', '');
          } else {
            const transText = response.translation || 'Translation failed';
            popup.setContent(isBilingual ? response.text : '', transText);
            popup.setOriginalText(response.text);
          }
        } else {
          popup.setContent('OCR Error: ' + (response ? response.error : 'Unknown'), '');
        }
      });
  };
  img.src = dataUrl;
  }); // Close chrome.storage.local.get callback
}

function createOcrPopup(x, y, initialOpacity = '1', isBilingual = true, fontColor = '#ffffff') {
  const popup = document.createElement('div');
  popup.className = 'ai-ocr-popup';
  popup.setAttribute('data-ai-translator-ui', 'true');
  Object.assign(popup.style, {
    position: 'fixed',
    left: Math.min(x, window.innerWidth - 300) + 'px',
    top: Math.min(y, window.innerHeight - 200) + 'px',
    width: '300px',
    minWidth: '150px',
    minHeight: '60px',
    backgroundColor: 'rgba(75, 75, 75, 0.95)',
    borderRadius: '4px',
    boxShadow: '0 4px 12px rgba(0,0,0,0.4)',
    zIndex: '2147483647',
    display: 'flex',
    flexDirection: 'column',
    fontFamily: 'sans-serif',
    color: fontColor,
    opacity: initialOpacity,
    padding: '16px',
    textAlign: 'center',
    resize: 'both',
    overflow: 'auto',
    boxSizing: 'border-box'
  });



  const closeBtn = document.createElement('span');
  closeBtn.textContent = '✕';
  Object.assign(closeBtn.style, {
    position: 'absolute',
    top: '6px',
    right: '8px',
    cursor: 'pointer',
    fontSize: '12px',
    color: '#ccc',
    userSelect: 'none'
  });
  closeBtn.onmouseover = () => closeBtn.style.color = '#fff';
  closeBtn.onmouseout = () => closeBtn.style.color = '#ccc';
  closeBtn.onclick = () => popup.remove();
  popup.appendChild(closeBtn);

  const contentArea = document.createElement('div');
  Object.assign(contentArea.style, {
    fontSize: '14px',
    lineHeight: '1.4',
    flex: '1',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center'
  });
  
  const origDiv = document.createElement('div');
  origDiv.className = 'ai-ocr-orig';
  origDiv.style.marginBottom = '8px';
  origDiv.style.color = fontColor;
  origDiv.style.opacity = '0.7';
  origDiv.style.fontSize = '12px';
  
  const transDiv = document.createElement('div');
  transDiv.className = 'ai-ocr-trans';
  transDiv.style.fontWeight = '400';
  transDiv.style.color = fontColor;

  contentArea.appendChild(origDiv);
  contentArea.appendChild(transDiv);
  popup.appendChild(contentArea);
  document.body.appendChild(popup);
  
  let isDragging = false;
  let dragStartX, dragStartY, initialLeft, initialTop;
  popup.onmousedown = (e) => {
    if (e.target === closeBtn) return;
    
    // Prevent drag if clicking near the bottom-right corner (resize handle) or scrollbars
    const rect = popup.getBoundingClientRect();
    if (e.clientX > rect.right - 30 && e.clientY > rect.bottom - 30) {
      return; // Bottom-right corner (resize handle)
    }
    if (e.clientX > rect.right - 16 || e.clientY > rect.bottom - 16) {
      return; // Scrollbars
    }
    
    isDragging = true;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    initialLeft = parseInt(popup.style.left);
    initialTop = parseInt(popup.style.top);
    document.addEventListener('mousemove', onDrag);
    document.addEventListener('mouseup', stopDrag);
  };
  const onDrag = (e) => {
    if (!isDragging) return;
    popup.style.left = (initialLeft + e.clientX - dragStartX) + 'px';
    popup.style.top = (initialTop + e.clientY - dragStartY) + 'px';
  };
  const stopDrag = () => {
    isDragging = false;
    document.removeEventListener('mousemove', onDrag);
    document.removeEventListener('mouseup', stopDrag);
  };

  chrome.storage.local.get(['ocrAutoClose', 'ocrAutoCloseTime'], (res) => {
    if (res.ocrAutoClose === 'on') {
      const timeMs = (parseInt(res.ocrAutoCloseTime) || 10) * 1000;
      setTimeout(() => { if (document.body.contains(popup)) popup.remove(); }, timeMs);
    }
  });

  return {
    setContent: (orig, trans) => {
      origDiv.textContent = orig;
      origDiv.style.display = orig ? 'block' : 'none';
      transDiv.textContent = trans;
    },
    setOriginalText: (text) => {}
  };
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'update_ocr_opacity') {
    document.querySelectorAll('.ai-ocr-popup').forEach(p => {
      p.style.opacity = request.opacity;
    });
    if (sendResponse) sendResponse({ ok: true });
    return true;
  }
  if (request.action === 'update_ocr_font_color') {
    document.querySelectorAll('.ai-ocr-popup').forEach(p => {
      p.style.color = request.color;
      const divs = p.querySelectorAll('div > div');
      divs.forEach(d => { d.style.color = request.color; });
    });
    if (sendResponse) sendResponse({ ok: true });
    return true;
  }
});

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'ocr_progress') {
    const p = request.progress;
    if (!p) return;
    const percent = Math.round((p.progress || 0) * 100);
    let msg = '';
    if (p.status === 'downloading tesseract core') msg = `Downloading Core Engine... ${percent}%`;
    else if (p.status === 'downloading language model') msg = `Downloading OCR Model... ${percent}%`;
    else return;

    document.querySelectorAll('.ai-ocr-popup').forEach(popup => {
       const origDiv = popup.querySelector('.ai-ocr-orig');
       if (origDiv && (origDiv.textContent.includes('Loading') || origDiv.textContent.includes('Downloading'))) {
         origDiv.textContent = msg;
         origDiv.style.display = 'block';
       }
    });
  }
});

// ============================================
// Manual Input Translator Floating Window
// ============================================
const MANUAL_LANGUAGES = [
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

const MANUAL_I18N = {
  en: {
    title: 'Nano local translator',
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
    title: 'Nano local translator',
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
    title: 'Nano local translator',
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
    title: 'Nano local translator',
    autoDetect: '自動検出',
    placeholder: '翻訳するテキストを入力または貼り付け...',
    translate: '翻訳',
    translating: '翻訳中...',
    clear: 'クリア',
    copy: 'コピー',
    copied: 'コピー済み',
    close: '閉じる',
    failed: '翻訳に失敗しました。組み込みAIが準備できていない可能性があります。'
  },
  es: {
    title: 'Nano local translator',
    autoDetect: 'Detección automática',
    placeholder: 'Escriba o pegue texto para traducir...',
    translate: 'Traducir',
    translating: 'Traduciendo...',
    clear: 'Limpiar',
    copy: 'Copiar',
    copied: 'Copiado',
    close: 'Cerrar',
    failed: 'Error de traducción.'
  },
  fr: {
    title: 'Nano local translator',
    autoDetect: 'Détection automatique',
    placeholder: 'Saisissez ou collez le texte à traduire...',
    translate: 'Traduire',
    translating: 'Traduction...',
    clear: 'Effacer',
    copy: 'Copier',
    copied: 'Copié',
    close: 'Fermer',
    failed: 'Échec de la traduction.'
  },
  de: {
    title: 'Nano local translator',
    autoDetect: 'Automatische Erkennung',
    placeholder: 'Text zum Übersetzen eingeben oder einfügen...',
    translate: 'Übersetzen',
    translating: 'Wird übersetzt...',
    clear: 'Löschen',
    copy: 'Kopieren',
    copied: 'Kopiert',
    close: 'Schließen',
    failed: 'Übersetzung fehlgeschlagen.'
  },
  ru: {
    title: 'Nano local translator',
    autoDetect: 'Автоопределение',
    placeholder: 'Введите или вставьте текст для перевода...',
    translate: 'Перевести',
    translating: 'Перевод...',
    clear: 'Очистить',
    copy: 'Копировать',
    copied: 'Скопировано',
    close: 'Закрыть',
    failed: 'Ошибка перевода.'
  },
  ar: {
    title: 'Nano local translator',
    autoDetect: 'اكتشاف تلقائي',
    placeholder: 'اكتب أو الصق النص للترجمة...',
    translate: 'ترجمة',
    translating: 'جاري الترجمة...',
    clear: 'مسح',
    copy: 'نسخ',
    copied: 'تم النسخ',
    close: 'إغلاق',
    failed: 'فشلت الترجمة.'
  }
};

function isMacPlatform() {
  const platform = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
  return /mac/i.test(platform) || /macintosh|mac os x/i.test(navigator.userAgent || '');
}

function getManualDict(uiLang) {
  return MANUAL_I18N[uiLang] || MANUAL_I18N.en;
}

let manualDebounceTimer = null;
let manualTranslateSeq = 0;

function createManualTranslatorWindow() {
  if (manualWindowDiv) return manualWindowDiv;

  const isMac = isMacPlatform();
  manualWindowDiv = document.createElement('div');
  manualWindowDiv.id = 'ai-manual-translator-window';
  manualWindowDiv.setAttribute('data-ai-translator-ui', 'true');
  if (isMac) {
    manualWindowDiv.classList.add('is-mac');
  }

  manualWindowDiv.innerHTML = `
    <div class="manual-header" id="ai-manual-header">
      <div class="manual-title">
        <span id="ai-manual-title-text">Nano local translator</span>
        <span style="font-size:10px;opacity:0.65;">✧</span>
      </div>
      <button type="button" class="manual-close-btn" id="ai-manual-close-btn" title="Close">✕</button>
    </div>
    <div class="manual-lang-row">
      <select class="manual-lang-select" id="ai-manual-source"></select>
      <button type="button" class="manual-swap-btn" id="ai-manual-swap" title="Swap">⇄</button>
      <select class="manual-lang-select" id="ai-manual-target"></select>
    </div>
    <textarea class="manual-textarea" id="ai-manual-input" rows="3"></textarea>
    <div class="manual-actions-row">
      <div class="manual-tool-group">
        <button type="button" class="manual-icon-btn" id="ai-manual-speak-orig" title="Speak">🔊</button>
        <button type="button" class="manual-icon-btn" id="ai-manual-clear">Clear</button>
      </div>
      <button type="button" class="manual-translate-submit" id="ai-manual-translate-btn">Translate</button>
    </div>
    <div class="manual-result-box" id="ai-manual-result-box">
      <div class="manual-result-tools">
        <button type="button" class="manual-icon-btn" id="ai-manual-speak-res" title="Speak">🔊</button>
        <button type="button" class="manual-icon-btn" id="ai-manual-copy-btn">Copy</button>
      </div>
      <div class="manual-result-text" id="ai-manual-result"></div>
    </div>
  `;

  document.body.appendChild(manualWindowDiv);

  const header = manualWindowDiv.querySelector('#ai-manual-header');
  const closeBtn = manualWindowDiv.querySelector('#ai-manual-close-btn');
  const sourceSelect = manualWindowDiv.querySelector('#ai-manual-source');
  const targetSelect = manualWindowDiv.querySelector('#ai-manual-target');
  const swapBtn = manualWindowDiv.querySelector('#ai-manual-swap');
  const inputEl = manualWindowDiv.querySelector('#ai-manual-input');
  const clearBtn = manualWindowDiv.querySelector('#ai-manual-clear');
  const speakOrigBtn = manualWindowDiv.querySelector('#ai-manual-speak-orig');
  const translateSubmitBtn = manualWindowDiv.querySelector('#ai-manual-translate-btn');
  const resultBox = manualWindowDiv.querySelector('#ai-manual-result-box');
  const resultTextEl = manualWindowDiv.querySelector('#ai-manual-result');
  const speakResBtn = manualWindowDiv.querySelector('#ai-manual-speak-res');
  const copyBtn = manualWindowDiv.querySelector('#ai-manual-copy-btn');

  // Populate language dropdowns
  const autoOpt = new Option('Auto Detect', 'auto');
  sourceSelect.appendChild(autoOpt);
  for (const [code, name] of MANUAL_LANGUAGES) {
    sourceSelect.appendChild(new Option(name, code));
    targetSelect.appendChild(new Option(name, code));
  }

  let currentUiLang = 'en';
  const applyManualLabels = (uiLang) => {
    currentUiLang = uiLang || 'en';
    const d = getManualDict(currentUiLang);
    autoOpt.textContent = d.autoDetect;
    inputEl.placeholder = d.placeholder;
    translateSubmitBtn.textContent = d.translate;
    clearBtn.textContent = d.clear;
    copyBtn.textContent = d.copy;
    closeBtn.title = d.close;
  };

  async function runManualTranslate() {
    const text = inputEl.value.trim();
    if (!text) {
      manualTranslateSeq++;
      resultBox.style.display = 'none';
      resultTextEl.textContent = '';
      return;
    }
    const seq = ++manualTranslateSeq;
    const d = getManualDict(currentUiLang);
    translateSubmitBtn.disabled = true;
    translateSubmitBtn.textContent = d.translating;
    resultBox.style.display = 'flex';
    resultTextEl.textContent = d.translating;
    speakResBtn.style.display = 'none';

    try {
      if (!isContextValid()) throw new Error('Context invalidated');
      const resp = await chrome.runtime.sendMessage({
        type: 'translate',
        texts: [text],
        sourceLang: sourceSelect.value || 'auto',
        targetLang: targetSelect.value || 'zh'
      });
      if (seq !== manualTranslateSeq) return;
      if (resp && resp.translations && resp.translations[text] !== undefined && !resp.error) {
        resultTextEl.textContent = resp.translations[text];
        speakResBtn.style.display = 'inline-block';
      } else {
        resultTextEl.textContent = (resp && resp.error) ? resp.error : d.failed;
      }
    } catch (err) {
      if (seq !== manualTranslateSeq) return;
      resultTextEl.textContent = d.failed;
    } finally {
      if (seq === manualTranslateSeq) {
        translateSubmitBtn.disabled = false;
        translateSubmitBtn.textContent = getManualDict(currentUiLang).translate;
      }
    }
  }

  function closeManualWindow() {
    clearTimeout(manualDebounceTimer);
    manualTranslateSeq++;
    manualWindowDiv.style.display = 'none';
    try {
      const p = chrome.runtime.sendMessage({ type: 'stopSpeak' });
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } catch (e) {}
  }

  closeBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    closeManualWindow();
  });

  swapBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (sourceSelect.value === 'auto') return;
    const prevSrc = sourceSelect.value;
    sourceSelect.value = targetSelect.value;
    targetSelect.value = prevSrc;
    if (inputEl.value.trim()) runManualTranslate();
  });

  sourceSelect.addEventListener('change', () => {
    if (inputEl.value.trim()) runManualTranslate();
  });
  targetSelect.addEventListener('change', () => {
    if (inputEl.value.trim()) runManualTranslate();
  });

  clearBtn.addEventListener('click', () => {
    clearTimeout(manualDebounceTimer);
    manualTranslateSeq++;
    inputEl.value = '';
    resultBox.style.display = 'none';
    resultTextEl.textContent = '';
    inputEl.focus();
  });

  speakOrigBtn.addEventListener('click', () => {
    const text = inputEl.value.trim();
    if (!text) return;
    const lang = sourceSelect.value === 'auto' ? 'en' : sourceSelect.value;
    chrome.runtime.sendMessage({ type: 'speak', text, lang }).catch(() => {});
  });

  speakResBtn.addEventListener('click', () => {
    const text = resultTextEl.textContent.trim();
    if (!text) return;
    const lang = targetSelect.value || 'zh';
    chrome.runtime.sendMessage({ type: 'speak', text, lang }).catch(() => {});
  });

  copyBtn.addEventListener('click', async () => {
    const text = resultTextEl.textContent;
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      const d = getManualDict(currentUiLang);
      copyBtn.textContent = '✓ ' + d.copied;
      setTimeout(() => {
        copyBtn.textContent = getManualDict(currentUiLang).copy;
      }, 1200);
    } catch (e) {}
  });

  translateSubmitBtn.addEventListener('click', () => {
    clearTimeout(manualDebounceTimer);
    runManualTranslate();
  });

  inputEl.addEventListener('input', () => {
    clearTimeout(manualDebounceTimer);
    if (!inputEl.value.trim()) {
      manualTranslateSeq++;
      resultBox.style.display = 'none';
      resultTextEl.textContent = '';
      return;
    }
    manualDebounceTimer = setTimeout(runManualTranslate, 600);
  });

  inputEl.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      clearTimeout(manualDebounceTimer);
      runManualTranslate();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      closeManualWindow();
    }
  });

  // Isolate events from host page shortcuts and select-to-translate listeners
  ['mousedown', 'mouseup', 'keydown', 'keyup', 'keypress'].forEach((evtName) => {
    manualWindowDiv.addEventListener(evtName, (e) => {
      e.stopPropagation();
      if (evtName === 'keydown' && e.key === 'Escape') {
        closeManualWindow();
      }
    });
  });

  // Global Esc to close manual window even when focus is outside
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && manualWindowDiv && manualWindowDiv.style.display === 'flex') {
      e.preventDefault();
      closeManualWindow();
    }
  }, true);

  // Draggable header (using window capture mouseup + buttons check to prevent sticking)
  let dragging = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let origLeft = 0;
  let origTop = 0;

  const stopDragging = () => {
    if (!dragging) return;
    dragging = false;
  };

  header.addEventListener('mousedown', (e) => {
    if (e.button !== 0 || e.target.closest('button, select')) return;
    dragging = true;
    const rect = manualWindowDiv.getBoundingClientRect();
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    origLeft = rect.left;
    origTop = rect.top;
    e.preventDefault();
  });

  window.addEventListener('mousemove', (e) => {
    if (!dragging) return;
    if ((e.buttons & 1) === 0) {
      stopDragging();
      return;
    }
    const nextLeft = Math.max(8, Math.min(window.innerWidth - 80, origLeft + e.clientX - dragStartX));
    const nextTop = Math.max(8, Math.min(window.innerHeight - 50, origTop + e.clientY - dragStartY));
    manualWindowDiv.style.left = `${nextLeft}px`;
    manualWindowDiv.style.top = `${nextTop}px`;
  }, true);

  window.addEventListener('mouseup', stopDragging, true);
  window.addEventListener('blur', stopDragging);

  manualWindowDiv._syncSettings = (opts = {}) => {
    if (opts.uiLang) applyManualLabels(opts.uiLang);
    if (opts.sourceLang && sourceSelect.querySelector(`option[value="${opts.sourceLang}"]`)) {
      sourceSelect.value = opts.sourceLang;
    }
    if (opts.targetLang && targetSelect.querySelector(`option[value="${opts.targetLang}"]`)) {
      targetSelect.value = opts.targetLang;
    }
  };

  // Live-sync language & UI settings when user changes main settings
  chrome.storage.onChanged.addListener((changes) => {
    const updates = {};
    if (changes.uiLang) updates.uiLang = changes.uiLang.newValue;
    if (changes.sourceLang) updates.sourceLang = changes.sourceLang.newValue;
    if (changes.targetLang) updates.targetLang = changes.targetLang.newValue;
    if (Object.keys(updates).length > 0) {
      manualWindowDiv._syncSettings(updates);
      if ((updates.sourceLang || updates.targetLang) && manualWindowDiv.style.display === 'flex' && inputEl.value.trim()) {
        clearTimeout(manualDebounceTimer);
        runManualTranslate();
      }
    }
  });

  return manualWindowDiv;
}

function getDefaultManualTargetLang() {
  const browserLang = navigator.language || 'en';
  if (browserLang.startsWith('zh')) {
    return (browserLang.toLowerCase() === 'zh-tw' || browserLang.toLowerCase() === 'zh-hk') ? 'zh-Hant' : 'zh';
  }
  const shortCode = browserLang.split('-')[0];
  const match = MANUAL_LANGUAGES.find(l => l[0] === shortCode);
  return match ? shortCode : 'zh';
}

function openManualTranslatorWindow(opts = {}) {
  const win = createManualTranslatorWindow();
  chrome.storage.local.get(['sourceLang', 'targetLang', 'uiLang'], (res) => {
    const defaultUiLang = (navigator.language || 'en').startsWith('zh') ? 'zh' : 'en';
    win._syncSettings({
      uiLang: opts.uiLang || res.uiLang || defaultUiLang,
      sourceLang: opts.sourceLang || res.sourceLang || 'en',
      targetLang: opts.targetLang || res.targetLang || getDefaultManualTargetLang()
    });
  });

  if (win.style.display !== 'flex') {
    const winWidth = Math.min(380, window.innerWidth - 24);
    const left = Math.max(12, Math.round((window.innerWidth - winWidth) / 2));
    const top = Math.max(20, Math.min(80, Math.round(window.innerHeight * 0.12)));
    win.style.left = `${left}px`;
    win.style.top = `${top}px`;
    win.style.display = 'flex';
  }

  const inputEl = win.querySelector('#ai-manual-input');
  if (inputEl) {
    setTimeout(() => inputEl.focus(), 30);
  }
}
