// Background Service Worker — 调用 Chrome Translator API & Gemini Nano Quick Lookup
importScripts('shared/lookup-utils.js', 'shared/dict-store.js');

let activeOfflineDictDownload = null;

// Clean up any legacy persistent cache in storage
chrome.storage.local.remove(['persistentTranslationCache', 'useCache']).catch(() => {});

// In-memory-only session LRU cache (never persisted to disk)
const sessionCache = new Map();
const SESSION_CACHE_MAX = 1000;

function makeSessionCacheKey({ engine, model, customPrompt, sourceLang, targetLang, text }) {
  const modelSig = engine === 'custom' ? (model || 'qwen2.5:7b') : 'chrome';
  const promptSig = engine === 'custom' ? (customPrompt || '') : '';
  return `${engine}\0${modelSig}\0${promptSig}\0${normalizeLangTag(sourceLang)}\0${normalizeLangTag(targetLang)}\0${text}`;
}

function sessionCacheGet(key) {
  if (!sessionCache.has(key)) return undefined;
  const val = sessionCache.get(key);
  sessionCache.delete(key);
  sessionCache.set(key, val);
  return val;
}

function sessionCacheSet(key, val) {
  if (sessionCache.has(key)) {
    sessionCache.delete(key);
  } else if (sessionCache.size >= SESSION_CACHE_MAX) {
    const oldestKey = sessionCache.keys().next().value;
    sessionCache.delete(oldestKey);
  }
  sessionCache.set(key, val);
}

chrome.storage.onChanged.addListener((changes) => {
  if (changes.useMemoryCache && changes.useMemoryCache.newValue === false) {
    sessionCache.clear();
  }
});

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === 'translate') {
    handleTranslate(request)
      .then(res => sendResponse(res))
      .catch(err => {
        console.error('handleTranslate error:', err);
        sendResponse({ translations: {}, error: err.message || String(err) });
      });
    return true;
  }
  if (request.type === 'clearMemoryCache') {
    sessionCache.clear();
    sendResponse({ ok: true });
    return true;
  }
  if (request.type === 'invalidateQuickLookup') {
    if (activeLookupAbort) {
      try { activeLookupAbort.abort(); } catch (e) {}
      activeLookupAbort = null;
    }
    sendResponse({ ok: true });
    return true;
  }
  if (request.type === 'warmUpNano') {
    handleWarmUpNano()
      .then(res => sendResponse(res))
      .catch(err => sendResponse({ ok: false, error: err?.message || String(err) }));
    return true;
  }
  if (request.type === 'readQuickLookupClipboard') {
    readClipboardViaOffscreen()
      .then(res => sendResponse(res))
      .catch(err => sendResponse({ ok: false, text: '', error: err?.message || String(err) }));
    return true;
  }
  if (request.type === 'getOfflineDictStatus') {
    QuickLookupDictStore.getOfflineDictMeta()
      .then(meta => sendResponse({ ok: true, meta, activeDownload: activeOfflineDictDownload }))
      .catch(err => sendResponse({ ok: false, error: err?.message || String(err) }));
    return true;
  }
  if (request.type === 'downloadOfflineDict') {
    const packId = request.packId;
    if (activeOfflineDictDownload) {
      sendResponse({ ok: false, error: 'Another dictionary download is already in progress.' });
      return true;
    }
    activeOfflineDictDownload = { packId, percent: 0, stage: 'starting' };
    QuickLookupDictStore.downloadOfflineDictPack(packId, (progress) => {
      activeOfflineDictDownload = { packId, percent: progress.percent || 0, stage: progress.stage || 'downloading' };
      chrome.runtime.sendMessage({
        type: 'offlineDictProgress',
        packId,
        percent: activeOfflineDictDownload.percent,
        stage: activeOfflineDictDownload.stage
      }).catch(() => {});
    })
      .then((meta) => {
        activeOfflineDictDownload = null;
        chrome.runtime.sendMessage({
          type: 'offlineDictProgress',
          packId,
          percent: 100,
          stage: 'done',
          meta
        }).catch(() => {});
        sendResponse({ ok: true, meta });
      })
      .catch((err) => {
        activeOfflineDictDownload = null;
        chrome.runtime.sendMessage({
          type: 'offlineDictProgress',
          packId,
          stage: 'error',
          error: err?.message || String(err)
        }).catch(() => {});
        sendResponse({ ok: false, error: err?.message || String(err) });
      });
    return true;
  }
  if (request.type === 'clearOfflineDict') {
    QuickLookupDictStore.clearOfflineDictPack(request.packId || 'all')
      .then(() => sendResponse({ ok: true }))
      .catch(err => sendResponse({ ok: false, error: err?.message || String(err) }));
    return true;
  }
  if (request.type === 'checkApi') {
    handleCheckApi()
      .then(res => sendResponse(res))
      .catch(err => {
        console.error('checkApi error:', err);
        sendResponse({ available: false, error: err.message || String(err) });
      });
    return true;
  }
  if (request.type === 'testCustomLLM') {
    handleTestCustomLLM(request)
      .then(res => sendResponse(res))
      .catch(err => {
        console.error('testCustomLLM error:', err);
        sendResponse({ ok: false, error: err.message || String(err) });
      });
    return true;
  }
  if (request.type === 'translateText') {
    handleTranslateText(request.text)
      .then(res => sendResponse(res))
      .catch(err => {
        console.error('translateText error:', err);
        sendResponse({ translations: {}, error: err.message || String(err) });
      });
    return true;
  }
  if (request.type === 'speak') {
    handleSpeak(request, sender)
      .then(res => sendResponse(res))
      .catch(err => {
        console.error('speak error:', err);
        sendResponse({ ok: false, error: err.message || String(err) });
      });
    return true;
  }
  if (request.type === 'stopSpeak') {
    try {
      chrome.tts.stop();
      chrome.runtime.sendMessage({ action: 'stop_audio' }).catch(() => {});
      sendResponse({ ok: true });
    } catch (e) {
      sendResponse({ ok: false, error: e.message });
    }
    return true;
  }
  if (request.type === 'process_ocr') {
    handleOcrRequest(request)
      .then(res => sendResponse(res))
      .catch(err => {
        console.error('process_ocr error:', err);
        sendResponse({ success: false, error: err.message || String(err) });
      });
    return true;
  }
  if (request.action === 'ocr_progress') {
    chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
      if (tabs && tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, request).catch(() => {});
      }
    });
    return false;
  }
  if (request.action === 'test_capture') {
    debugLog('Manual test_capture triggered from popup');
    (async () => {
      try {
        const data = await chrome.storage.local.get(['isEnabled', 'ocrTranslate']);
        if (data.isEnabled === false || data.ocrTranslate !== 'on') {
          debugLog('Aborted: feature disabled');
          return;
        }
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (tab) {
          const dataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, { format: 'png' });
          chrome.tabs.sendMessage(tab.id, { action: 'start_crop', image: dataUrl }).catch(() => {});
          debugLog('Test capture successful');
        } else {
          debugLog('No active tab found for test capture.');
        }
      } catch (e) {
        debugLog('Test capture error: ' + e.message);
      }
    })();
    return false;
  }
});

let creatingOffscreen;
let offscreenIdleTimer = null;
let offscreenHasClipboardReason = false;

function resetOffscreenIdleTimer() {
  if (offscreenIdleTimer) clearTimeout(offscreenIdleTimer);
  offscreenIdleTimer = setTimeout(async () => {
    try {
      if (await chrome.offscreen.hasDocument()) {
        await chrome.offscreen.closeDocument();
      }
      offscreenHasClipboardReason = false;
    } catch (e) {}
  }, 60000); // 60s idle timeout
}

async function setupOffscreenDocument({ needClipboard = false } = {}) {
  resetOffscreenIdleTimer();
  const path = 'offscreen.html';
  const hasDoc = await chrome.offscreen.hasDocument();
  if (hasDoc) {
    if (!needClipboard || offscreenHasClipboardReason) return;
    await chrome.offscreen.closeDocument();
    offscreenHasClipboardReason = false;
  }

  const reasons = [chrome.offscreen.Reason.WORKERS, chrome.offscreen.Reason.AUDIO_PLAYBACK];
  if (needClipboard && chrome.offscreen.Reason.CLIPBOARD) {
    reasons.push(chrome.offscreen.Reason.CLIPBOARD);
  }

  if (creatingOffscreen) {
    await creatingOffscreen;
  } else {
    creatingOffscreen = chrome.offscreen.createDocument({
      url: path,
      reasons,
      justification: needClipboard
        ? 'Run Tesseract OCR worker, play TTS audio, and read optional clipboard fallback'
        : 'Run Tesseract OCR worker and play TTS audio'
    });
    await creatingOffscreen;
    offscreenHasClipboardReason = needClipboard;
    creatingOffscreen = null;
  }
}

async function readClipboardViaOffscreen() {
  const hasPerm = await chrome.permissions.contains({ permissions: ['clipboardRead'] });
  if (!hasPerm) {
    return { ok: false, granted: false, text: '' };
  }
  await setupOffscreenDocument({ needClipboard: true });
  resetOffscreenIdleTimer();
  const resp = await chrome.runtime.sendMessage({ action: 'read_clipboard' });
  resetOffscreenIdleTimer();
  return {
    ok: Boolean(resp?.ok),
    granted: true,
    text: String(resp?.text || '').trim().slice(0, 2000),
    error: resp?.error
  };
}

async function handleOcrRequest(request) {
  try {
    const data = await chrome.storage.local.get(['sourceLang', 'targetLang']);
    const lang = data.sourceLang || 'en';
    
    await setupOffscreenDocument();
    resetOffscreenIdleTimer();
    const response = await chrome.runtime.sendMessage({
      action: 'do_ocr',
      imageData: request.imageData,
      lang: lang
    });
    resetOffscreenIdleTimer();
    
    if (!response || !response.success) {
      throw new Error(response ? response.error : 'Unknown OCR error');
    }
    
    const text = response.text;
    if (!text) return { success: true, text: '', translation: '' };
    
    // Translate text
    const res = await handleTranslate({
      texts: [text],
      sourceLang: lang,
      targetLang: data.targetLang || 'zh'
    });
    
    return { success: true, text: text, translation: res.translations[text] };
  } catch (error) {
    console.error("OCR process error:", error);
    return { success: false, error: error.toString() };
  }
}

async function debugLog(msg) {
  try {
    const data = await chrome.storage.local.get(['debugLogs']);
    const logs = data.debugLogs || [];
    logs.push(new Date().toLocaleTimeString() + ': ' + msg);
    if (logs.length > 50) logs.shift();
    await chrome.storage.local.set({ debugLogs: logs });
  } catch (e) {}
}

chrome.commands.onCommand.addListener(async (command) => {
  if (command === 'translate-page') {
    const data = await chrome.storage.local.get(['isEnabled', 'sourceLang', 'targetLang', 'mode']);
    if (data.isEnabled === false) return;
    
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab) {
      try {
        const status = await chrome.tabs.sendMessage(tab.id, { action: 'getStatus' });
        if (status && status.isTranslated) {
          chrome.tabs.sendMessage(tab.id, { action: 'restore' });
        } else {
          chrome.tabs.sendMessage(tab.id, {
            action: 'translate',
            mode: data.mode || 'bilingual',
            sourceLang: data.sourceLang || 'en',
            targetLang: data.targetLang || 'zh'
          });
        }
      } catch (e) {
        chrome.tabs.sendMessage(tab.id, {
          action: 'translate',
          mode: data.mode || 'bilingual',
          sourceLang: data.sourceLang || 'en',
          targetLang: data.targetLang || 'zh'
        }).catch(() => {});
      }
    }
  } else if (command === 'capture-translate') {
    debugLog('Command capture-translate triggered');
    const data = await chrome.storage.local.get(['isEnabled', 'ocrTranslate']);
    debugLog('Settings: isEnabled=' + data.isEnabled + ', ocrTranslate=' + data.ocrTranslate);
    if (data.isEnabled === false || data.ocrTranslate !== 'on') {
      debugLog('Aborted: feature is disabled in settings.');
      return;
    }
    
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab) {
      debugLog('Active tab found: ' + tab.url);
      try {
        debugLog('Attempting captureVisibleTab...');
        const dataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, { format: 'png' });
        debugLog('Capture success, length: ' + (dataUrl ? dataUrl.length : 0));
        chrome.tabs.sendMessage(tab.id, {
          action: 'start_crop',
          image: dataUrl
        }).catch(() => {});
        debugLog('Sent start_crop to content script');
      } catch (e) {
        console.error("Failed to capture screen:", e);
        debugLog('Capture/Send Error: ' + e.message);
      }
    } else {
      debugLog('No active tab found.');
    }
  } else if (command === 'quick-lookup') {
    await handleQuickLookupCommand();
  }
});

// ── Built-in Translation API Adapter ──────────────────
function getBuiltinTranslationApi() {
  const root = typeof globalThis !== 'undefined' ? globalThis : self;
  if (typeof root.Translator !== 'undefined' && root.Translator.create) {
    return {
      type: 'Translator',
      create: (opts) => root.Translator.create(opts),
      check: (opts) => root.Translator.availability ? root.Translator.availability(opts) : Promise.resolve('readily')
    };
  }
  if (typeof root.translation !== 'undefined' && root.translation.createTranslator) {
    return {
      type: 'translation',
      create: (opts) => root.translation.createTranslator(opts),
      check: (opts) => root.translation.canTranslate ? root.translation.canTranslate(opts) : Promise.resolve('readily')
    };
  }
  if (typeof root.ai !== 'undefined' && root.ai.translator && root.ai.translator.create) {
    return {
      type: 'ai.translator',
      create: (opts) => root.ai.translator.create(opts),
      check: (opts) => root.ai.translator.capabilities ? root.ai.translator.capabilities() : Promise.resolve({ available: 'readily' })
    };
  }
  return null;
}

function getBuiltinDetectorApi() {
  const root = typeof globalThis !== 'undefined' ? globalThis : self;
  if (typeof root.LanguageDetector !== 'undefined' && root.LanguageDetector.create) {
    return {
      type: 'LanguageDetector',
      create: (opts) => root.LanguageDetector.create(opts)
    };
  }
  if (typeof root.translation !== 'undefined' && root.translation.createDetector) {
    return {
      type: 'translation',
      create: (opts) => root.translation.createDetector(opts)
    };
  }
  if (typeof root.ai !== 'undefined' && root.ai.languageDetector && root.ai.languageDetector.create) {
    return {
      type: 'ai.languageDetector',
      create: (opts) => root.ai.languageDetector.create(opts)
    };
  }
  return null;
}

const translatorPool = new Map();

function clearTranslatorPool() {
  for (const [key, instance] of translatorPool.entries()) {
    try {
      if (instance && typeof instance.destroy === 'function') {
        instance.destroy();
      }
    } catch (e) {}
  }
  translatorPool.clear();
}

const creatingPromises = new Map();
let detectorInstance = null;
let builtinTranslationQueue = Promise.resolve();

function runBuiltinTranslationTask(taskFn) {
  const next = builtinTranslationQueue.then(taskFn, taskFn);
  builtinTranslationQueue = next.catch(() => {});
  return next;
}

async function getOrCreateDetector() {
  if (detectorInstance) return detectorInstance;
  const detectorApi = getBuiltinDetectorApi();
  if (!detectorApi) return null;
  try {
    detectorInstance = await detectorApi.create();
    return detectorInstance;
  } catch (e) {
    return null;
  }
}

function normalizeLangTag(lang) {
  if (!lang || typeof lang !== 'string') return 'en';
  const l = lang.trim().toLowerCase();
  if (!l || l === 'auto' || l === 'und' || l === 'unknown') return 'en';
  if (l === 'zh' || l === 'zh-cn' || l === 'zh-hans') return 'zh';
  if (l === 'zh-tw' || l === 'zh-hk' || l === 'zh-hant') return 'zh-Hant';
  if (l === 'iw') return 'he';
  if (l === 'in') return 'id';
  if (l === 'jw') return 'jv';
  const main = l.split('-')[0];
  return main || 'en';
}

async function getOrCreateBuiltinTranslator(sourceLang, targetLang) {
  const normSource = normalizeLangTag(sourceLang);
  const normTarget = normalizeLangTag(targetLang);
  const poolKey = `${normSource}->${normTarget}`;

  if (translatorPool.has(poolKey)) {
    return translatorPool.get(poolKey);
  }

  if (creatingPromises.has(poolKey)) {
    return await creatingPromises.get(poolKey);
  }

  const p = (async () => {
    const api = getBuiltinTranslationApi();
    if (!api) {
      throw new Error('Chrome Built-in Translator API not available in this browser');
    }

    const monitorOpt = {
      sourceLanguage: normSource,
      targetLanguage: normTarget,
      monitor(m) {
        if (!m || typeof m.addEventListener !== 'function') return;
        m.addEventListener('downloadprogress', (e) => {
          const total = e.total || 0;
          const loaded = e.loaded || 0;
          const percent = total > 0 ? Math.round((loaded / total) * 100) : 0;
          chrome.runtime.sendMessage({
            type: 'model_download_progress',
            loaded,
            total,
            percent,
            sourceLang: normSource,
            targetLang: normTarget
          }).catch(() => {});
        });
      }
    };

    let instance = null;
    try {
      instance = await api.create(monitorOpt);
    } catch (err) {
      const altSource = normSource === 'zh' ? 'zh-Hans' : normSource;
      const altTarget = normTarget === 'zh' ? 'zh-Hans' : normTarget;
      if (altSource !== normSource || altTarget !== normTarget) {
        instance = await api.create({
          ...monitorOpt,
          sourceLanguage: altSource,
          targetLanguage: altTarget
        });
      } else {
        throw err;
      }
    }

    if (instance) {
      translatorPool.set(poolKey, instance);
    }
    return instance;
  })();

  creatingPromises.set(poolKey, p);
  try {
    return await p;
  } finally {
    creatingPromises.delete(poolKey);
  }
}

async function handleCheckApi() {
  const data = await chrome.storage.local.get(['translationEngine']);
  if (data.translationEngine === 'custom') {
    return { available: true, engine: 'custom' };
  }
  const api = getBuiltinTranslationApi();
  return { available: !!api, engine: 'chrome' };
}

async function handleTranslate(request) {
  const texts = Array.isArray(request?.texts) ? request.texts : [];
  const sourceLang = request?.sourceLang || 'auto';
  const targetLang = request?.targetLang || 'zh';

  const results = {};
  if (texts.length === 0) {
    return { translations: results };
  }

  const data = await chrome.storage.local.get([
    'useMemoryCache',
    'translationEngine',
    'customApiUrl',
    'customApiKey',
    'customModel',
    'customConcurrency',
    'customChunkSize',
    'customPrompt'
  ]);
  const useMemoryCache = data.useMemoryCache !== false; // true by default
  const engine = data.translationEngine || 'chrome';

  let actualSourceLang = sourceLang;
  if (sourceLang === 'auto' && texts.length > 0) {
    const sampleCandidates = texts.filter(t => /[a-zA-Z\u00C0-\u024F\u4e00-\u9fa5\u3040-\u30ff]{3,}/.test(t));
    const sampleText = (sampleCandidates[0] || texts[0] || '').slice(0, 300);

    let detected = null;
    if (sampleText.trim().length >= 2) {
      const detector = await getOrCreateDetector();
      if (detector) {
        try {
          const detectResults = await detector.detect(sampleText);
          if (detectResults && detectResults.length > 0) {
            const langCode = detectResults[0].detectedLanguage.split('-')[0].toLowerCase();
            if (langCode && langCode !== 'und' && langCode !== 'unknown') {
              detected = langCode;
            }
          }
        } catch (e) {
          console.warn('Detector failed:', e);
        }
      }

      if (!detected) {
        detected = await new Promise(resolve => {
          if (chrome.i18n && chrome.i18n.detectLanguage) {
            try {
              chrome.i18n.detectLanguage(sampleText, (res) => {
                if (chrome.runtime?.lastError) {
                  resolve('en');
                  return;
                }
                if (res && res.languages && res.languages.length > 0) {
                  const lang = res.languages[0].language.split('-')[0].toLowerCase();
                  if (lang && lang !== 'und') {
                    resolve(lang);
                    return;
                  }
                }
                resolve('en');
              });
            } catch (e) {
              resolve('en');
            }
          } else {
            resolve('en');
          }
        });
      }
    }
    actualSourceLang = detected || 'en';
    if (!actualSourceLang || actualSourceLang === 'und' || actualSourceLang === 'auto') {
      actualSourceLang = 'en';
    }
  }

  // If actual source language equals target language, verify if texts contain other language characters
  if (normalizeLangTag(actualSourceLang) === normalizeLangTag(targetLang)) {
    const hasOtherLangChars = texts.some(t => /[a-zA-Z]{3,}/.test(t));
    if (!hasOtherLangChars) {
      for (const text of texts) {
        results[text] = text;
      }
      return { translations: results };
    }
    // Correct erroneous same-language detection
    actualSourceLang = targetLang === 'en' ? 'zh' : 'en';
  }

  const cacheParams = {
    engine,
    model: data.customModel || 'qwen2.5:7b',
    customPrompt: data.customPrompt || '',
    sourceLang: actualSourceLang,
    targetLang
  };

  const batch = [];
  if (useMemoryCache) {
    for (const text of texts) {
      const cached = sessionCacheGet(makeSessionCacheKey({ ...cacheParams, text }));
      if (cached !== undefined) {
        results[text] = cached;
      } else {
        batch.push(text);
      }
    }
  } else {
    batch.push(...texts);
  }

  if (batch.length === 0) {
    return { translations: results };
  }

  // Engine 2: Custom OpenAI Compatible
  if (engine === 'custom') {
    const customConfig = {
      apiUrl: data.customApiUrl || 'http://localhost:11434/v1',
      apiKey: data.customApiKey || '',
      model: data.customModel || 'qwen2.5:7b',
      concurrency: data.customConcurrency || 3,
      chunkSize: data.customChunkSize || 10,
      customPrompt: data.customPrompt || ''
    };

    try {
      const customTranslations = await translateWithOpenAICompatible({
        batch,
        sourceLang: actualSourceLang,
        targetLang,
        config: customConfig
      });

      for (const text of batch) {
        const translated = customTranslations[text] || text;
        if (useMemoryCache && translated && translated !== text) {
          sessionCacheSet(makeSessionCacheKey({ ...cacheParams, text }), translated);
        }
        results[text] = translated;
      }
    } catch (err) {
      console.error('Custom LLM translation failed:', err);
      for (const text of batch) results[text] = text;
      return { translations: results, error: err.message || String(err) };
    }

    return { translations: results };
  }

  // Engine 1: Chrome Built-in AI (Gemini Nano) serialized via queue
  const builtinApi = getBuiltinTranslationApi();
  if (!builtinApi) {
    for (const text of batch) results[text] = text;
    return { translations: results, error: 'Translator API not available in this browser context' };
  }

  return await runBuiltinTranslationTask(async () => {
    let translator = null;
    let intermediateTranslator = null;
    const normSource = normalizeLangTag(actualSourceLang);
    const normTarget = normalizeLangTag(targetLang);
    const poolKey = `${normSource}->${normTarget}`;

    try {
      translator = await getOrCreateBuiltinTranslator(normSource, normTarget);
    } catch (err) {
      // Direct cross-language pair not supported on-device (e.g. ja -> zh, de -> zh)
      if (normSource !== 'en' && normTarget !== 'en') {
        // Attempt two-stage pivot translation: (source -> en) and then (en -> target)
        try {
          intermediateTranslator = await getOrCreateBuiltinTranslator(normSource, 'en');
          translator = await getOrCreateBuiltinTranslator('en', normTarget);
        } catch (pivotErr) {
          // If source -> en is also not available, fallback directly to en -> target
          try {
            translator = await getOrCreateBuiltinTranslator('en', normTarget);
          } catch (e2) {
            translatorPool.delete(poolKey);
            for (const text of batch) results[text] = text;
            return { translations: results, error: e2.message || String(e2) };
          }
        }
      } else {
        console.warn('Built-in translator unavailable for', poolKey, err?.message || err);
        translatorPool.delete(poolKey);
        for (const text of batch) results[text] = text;
        return { translations: results, error: err.message || String(err) };
      }
    }

    for (const text of batch) {
      try {
        let textToTranslate = text;
        if (intermediateTranslator) {
          const mid = await intermediateTranslator.translate(text);
          if (mid && mid.trim()) {
            textToTranslate = mid;
          }
        }
        const translated = await translator.translate(textToTranslate);
        if (useMemoryCache && translated && translated !== text) {
          sessionCacheSet(makeSessionCacheKey({ ...cacheParams, text }), translated);
        }
        results[text] = translated || text;
      } catch (e) {
        console.warn('Single text translation error:', e);
        results[text] = text;
        if (e.name === 'InvalidStateError' || e.message?.includes('destroyed')) {
          translatorPool.delete(poolKey);
        }
      }
    }

    return { translations: results };
  });
}

// ── OpenAI-Compatible Custom Translation ──────────────
async function translateWithOpenAICompatible({ batch, sourceLang, targetLang, config }) {
  const {
    apiUrl = 'http://localhost:11434/v1',
    apiKey = '',
    model = 'qwen2.5:7b',
    concurrency = 3,
    chunkSize = 10,
    customPrompt = ''
  } = config;

  const cleanBase = apiUrl.trim().replace(/\/+$/, '');
  const endpoint = cleanBase.endsWith('/chat/completions') ? cleanBase : `${cleanBase}/chat/completions`;

  const parsedConcurrency = Math.max(1, Math.min(10, parseInt(concurrency, 10) || 3));
  const parsedChunkSize = Math.max(1, Math.min(30, parseInt(chunkSize, 10) || 10));

  const chunks = [];
  for (let i = 0; i < batch.length; i += parsedChunkSize) {
    chunks.push(batch.slice(i, i + parsedChunkSize));
  }

  const results = {};

  const defaultPrompt = `You are an expert translator. Translate each string in the input JSON array from "${sourceLang}" to "${targetLang}". Return ONLY a valid JSON array of translated strings in the exact same order and length. Do NOT include markdown code blocks, explanations, greetings, or notes. Example output: ["translation 1", "translation 2"]`;
  const sysPrompt = customPrompt && customPrompt.trim() ? customPrompt.trim() : defaultPrompt;

  async function translateSingleChunk(chunk) {
    const headers = { 'Content-Type': 'application/json' };
    if (apiKey && apiKey.trim()) {
      headers['Authorization'] = `Bearer ${apiKey.trim()}`;
    }

    const payload = {
      model: model.trim() || 'qwen2.5:7b',
      messages: [
        { role: 'system', content: sysPrompt },
        { role: 'user', content: JSON.stringify(chunk) }
      ],
      temperature: 0.1
    };

    try {
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload)
      });

      if (!resp.ok) {
        const errText = await resp.text().catch(() => '');
        throw new Error(`HTTP ${resp.status}: ${errText.slice(0, 120)}`);
      }

      const resData = await resp.json();
      const content = resData.choices?.[0]?.message?.content?.trim() || '';

      let cleaned = content;
      if (cleaned.startsWith('```')) {
        cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
      }

      let parsed = null;
      try {
        parsed = JSON.parse(cleaned);
      } catch (e) {
        const arrMatch = cleaned.match(/\[[\s\S]*\]/);
        if (arrMatch) {
          try { parsed = JSON.parse(arrMatch[0]); } catch (e2) {}
        }
      }

      if (Array.isArray(parsed) && parsed.length === chunk.length) {
        chunk.forEach((orig, idx) => {
          results[orig] = String(parsed[idx]);
        });
      } else {
        if (chunk.length === 1 && content) {
          results[chunk[0]] = content.replace(/^["']|["']$/g, '').trim();
        } else {
          const lines = cleaned.split('\n')
            .map(l => l.replace(/^[-*•\d+.\)]\s*/, '').replace(/^["']|["']$/g, '').trim())
            .filter(Boolean);
          if (lines.length === chunk.length) {
            chunk.forEach((orig, idx) => { results[orig] = lines[idx]; });
          } else {
            console.warn('Custom LLM chunk format parse fallback to original:', content);
            chunk.forEach(orig => { results[orig] = orig; });
          }
        }
      }
    } catch (err) {
      console.error('Custom LLM translation failed for chunk:', err);
      chunk.forEach(orig => { results[orig] = orig; });
    }
  }

  const pool = new Set();
  for (const chunk of chunks) {
    const task = translateSingleChunk(chunk);
    pool.add(task);
    task.finally(() => pool.delete(task));
    if (pool.size >= parsedConcurrency) {
      await Promise.race(pool);
    }
  }
  await Promise.all(pool);

  return results;
}

// ── Test Custom LLM Connection ────────────────────────
async function handleTestCustomLLM(request) {
  const { apiUrl, apiKey, model } = request;
  const cleanBase = (apiUrl || 'http://localhost:11434/v1').trim().replace(/\/+$/, '');
  const endpoint = cleanBase.endsWith('/chat/completions') ? cleanBase : `${cleanBase}/chat/completions`;

  const headers = { 'Content-Type': 'application/json' };
  if (apiKey && apiKey.trim()) {
    headers['Authorization'] = `Bearer ${apiKey.trim()}`;
  }

  const payload = {
    model: (model || 'qwen2.5:7b').trim(),
    messages: [
      { role: 'system', content: 'You are a translator. Translate the text to English. Output only the translation.' },
      { role: 'user', content: '你好，世界！' }
    ],
    temperature: 0.1
  };

  const startTime = Date.now();
  try {
    const resp = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload)
    });
    const latency = Date.now() - startTime;
    if (!resp.ok) {
      const errText = await resp.text().catch(() => '');
      return { ok: false, error: `HTTP ${resp.status}: ${errText.slice(0, 150)}` };
    }
    const data = await resp.json();
    const reply = data.choices?.[0]?.message?.content?.trim() || '';
    return { ok: true, translation: reply, latency };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

async function handleTranslateText(text) {
  if (!text || typeof text !== 'string') return { translations: {} };
  try {
    const data = await chrome.storage.local.get(['isEnabled', 'sourceLang', 'targetLang']);
    if (data.isEnabled === false) return { translations: {} };
    const res = await handleTranslate({
      texts: [text],
      sourceLang: data.sourceLang || 'en',
      targetLang: data.targetLang || 'zh'
    });
    
    const translatedText = res?.translations?.[text] || text;
    if (translatedText && translatedText !== text) {
      try {
        const statData = await chrome.storage.local.get(['totalTranslates']);
        const count = (statData.totalTranslates || 0) + 1;
        await chrome.storage.local.set({ totalTranslates: count });
      } catch (e) {}
    }
    
    return { translations: { [text]: translatedText } };
  } catch (err) {
    console.error('handleTranslateText error:', err);
    return { translations: { [text]: text }, error: err.message || String(err) };
  }
}

async function handleSpeak({ text, lang }) {
  try {
    const trimmed = (text || '').trim();
    if (!trimmed) return { ok: false, error: 'Empty text' };

    chrome.tts.stop();
    chrome.runtime.sendMessage({ action: 'stop_audio' }).catch(() => {});

    const data = await chrome.storage.local.get(['ttsVoice', 'ttsRate', 'ttsPitch', 'ttsVolume']);
    const rate = data.ttsRate !== undefined ? data.ttsRate : 1.0;
    const pitch = data.ttsPitch !== undefined ? data.ttsPitch : 1.0;
    const volume = data.ttsVolume !== undefined ? data.ttsVolume : 1.0;
    const ttsLang = lang === 'zh-Hant' ? 'zh-TW' : (lang || '');

    const speakViaChromeTts = () => {
      const options = { rate, pitch, volume };
      if (ttsLang) options.lang = ttsLang;
      if (data.ttsVoice) options.voiceName = data.ttsVoice;
      chrome.tts.speak(trimmed, options);
    };

    if (data.ttsVoice || trimmed.length > 180) {
      speakViaChromeTts();
      return { ok: true };
    }

    // Try Google Translate TTS via offscreen first; silently fall back to chrome.tts on network/length/codec failure
    await setupOffscreenDocument();
    const url = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(trimmed)}&tl=${encodeURIComponent(ttsLang || 'en')}&client=tw-ob`;
    const playRes = await chrome.runtime.sendMessage({
      action: 'play_audio',
      url,
      volume,
      rate
    }).catch(() => null);

    if (!playRes?.ok && playRes?.name !== 'AbortError') {
      speakViaChromeTts();
    }

    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message || String(err) };
  }
}

// ============================================
// Quick Lookup (Gemini Nano + Custom LLM)
// ============================================
let quickLookupWindowId = null;
let activeQuickLookupPort = null;
let activeLookupAbort = null;
let pendingQuickLookupPayload = null;

chrome.windows.onRemoved.addListener((windowId) => {
  if (windowId === quickLookupWindowId) {
    quickLookupWindowId = null;
  }
});

async function savePendingQuickLookup(payload) {
  pendingQuickLookupPayload = payload;
  if (chrome.storage.session) {
    try {
      await chrome.storage.session.set({ pendingQuickLookup: payload });
    } catch (e) {}
  }
}

async function consumePendingQuickLookup() {
  let payload = pendingQuickLookupPayload;
  pendingQuickLookupPayload = null;
  if (!payload && chrome.storage.session) {
    try {
      const data = await chrome.storage.session.get(['pendingQuickLookup']);
      payload = data?.pendingQuickLookup || null;
      await chrome.storage.session.remove(['pendingQuickLookup']);
    } catch (e) {}
  } else if (chrome.storage.session) {
    chrome.storage.session.remove(['pendingQuickLookup']).catch(() => {});
  }
  return payload;
}

async function handleQuickLookupCommand() {
  const settings = await chrome.storage.local.get([
    'isEnabled',
    'quickLookupFeatureEnabled',
    'quickLookupActive',
    'quickLookupClipboard'
  ]);
  if (settings.isEnabled === false || settings.quickLookupFeatureEnabled !== true || settings.quickLookupActive === false) {
    return;
  }

  let text = '';
  let contextSentence = '';
  let pageLang = '';
  let sourceType = 'empty';

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab && tab.id) {
      try {
        const selResp = await chrome.tabs.sendMessage(tab.id, { action: 'get_selection_with_context' });
        if (selResp && selResp.text) {
          text = String(selResp.text).trim();
          contextSentence = String(selResp.contextSentence || '').trim();
          pageLang = String(selResp.pageLang || '').trim();
          sourceType = 'selection';
        }
      } catch (e) {
        // Expected on Chrome PDF viewer, chrome:// pages, or unscripted tabs
      }
    }
  } catch (e) {}

  if (!text && settings.quickLookupClipboard) {
    try {
      const clip = await readClipboardViaOffscreen();
      if (clip?.granted && clip.text) {
        text = clip.text;
        sourceType = 'clipboard';
      }
    } catch (e) {}
  }

  const payload = {
    text,
    contextSentence,
    pageLang,
    sourceType,
    clipboardEnabled: Boolean(settings.quickLookupClipboard),
    createdAt: Date.now()
  };

  if (quickLookupWindowId !== null) {
    try {
      await chrome.windows.get(quickLookupWindowId);
      await chrome.windows.update(quickLookupWindowId, { focused: true });
      if (activeQuickLookupPort) {
        activeQuickLookupPort.postMessage({ type: 'incoming_query', payload });
        return;
      }
    } catch (e) {
      quickLookupWindowId = null;
    }
  }

  await savePendingQuickLookup(payload);

  const createOpts = {
    url: chrome.runtime.getURL('popup/lookup.html'),
    type: 'popup',
    width: 420,
    height: 550,
    focused: true
  };
  try {
    const curWin = await chrome.windows.getLastFocused();
    if (curWin && typeof curWin.left === 'number' && typeof curWin.width === 'number') {
      createOpts.left = Math.max(0, Math.round(curWin.left + curWin.width - createOpts.width - 24));
      createOpts.top = Math.max(0, Math.round((curWin.top || 0) + 72));
    }
  } catch (e) {}

  const win = await chrome.windows.create(createOpts);
  quickLookupWindowId = win?.id ?? null;
}

async function handleWarmUpNano() {
  if (typeof globalThis.LanguageModel === 'undefined') {
    return { ok: false, error: 'LanguageModel API unavailable' };
  }
  const avail = await checkNanoAvailabilityInSW();
  if (avail !== 'available') {
    return { ok: false, error: `Model status is ${avail}` };
  }
  const session = await globalThis.LanguageModel.create({
    expectedInputs: [{ type: 'text', languages: ['en'] }],
    expectedOutputs: [{ type: 'text', languages: ['en'] }]
  });
  session?.destroy?.();
  return { ok: true };
}

async function checkNanoAvailabilityInSW() {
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

async function createFreshNanoSession({ systemPrompt, temperature, topK, targetLang = 'en' }) {
  if (typeof globalThis.LanguageModel === 'undefined') {
    throw new Error('Chrome Built-in LanguageModel API is not available on this browser.');
  }

  const avail = await checkNanoAvailabilityInSW();
  if (avail !== 'available') {
    if (avail === 'downloadable' || avail === 'downloading') {
      throw new Error('Gemini Nano is not downloaded yet. Please open Settings -> Quick Lookup to download it (~1.5–2+ GB).');
    }
    throw new Error('Gemini Nano is unavailable on this browser/device.');
  }

  const targetBase = normalizeLangTag(targetLang);
  const outLang = (targetBase === 'en' || targetBase === 'es' || targetBase === 'ja') ? targetBase : 'en';

  return await globalThis.LanguageModel.create({
    expectedInputs: [{ type: 'text', languages: ['en'] }],
    expectedOutputs: [{ type: 'text', languages: [outLang] }],
    initialPrompts: [{ role: 'system', content: systemPrompt }],
    temperature,
    topK
  });
}

async function detectLookupSourceLang(text, hintLang = '', contextSentence = '') {
  const heuristic = QuickLookupUtils.detectHeuristicSourceLang(text, hintLang, contextSentence);
  const t = (text || '').trim();
  const hasPureHanOnly = /[\u4e00-\u9fff]/.test(t) && !/[\u3040-\u309f\u30a0-\u30ff\uac00-\ud7af]/.test(t);

  // If unambiguous Kana / Hangul / Cyrillic / Arabic, trust immediately
  if (heuristic === 'ja' || heuristic === 'ko' || heuristic === 'ru' || heuristic === 'ar') {
    return heuristic;
  }
  if (heuristic === 'zh' && !hasPureHanOnly) {
    return 'zh';
  }
  // For pure Kanji (e.g. "推薦", "目安"), surrounding context Kana ALWAYS beats page/settings hint
  if (hasPureHanOnly) {
    if (contextSentence && /[\u3040-\u309f\u30a0-\u30ff]/.test(contextSentence)) {
      return 'ja';
    }
    if (contextSentence && /[\uac00-\ud7af]/.test(contextSentence)) {
      return 'ko';
    }
    const normHint = (hintLang || '').split('-')[0].toLowerCase();
    if (normHint === 'ja' || normHint === 'ko' || normHint === 'zh') {
      return normHint;
    }
    return heuristic;
  }

  if (t.length >= 8) {
    try {
      const detector = await getOrCreateDetector();
      if (detector) {
        const res = await detector.detect(t.slice(0, 300));
        if (res && res.length > 0 && res[0].confidence > 0.35) {
          const code = res[0].detectedLanguage.split('-')[0].toLowerCase();
          if (code && code !== 'und' && code !== 'unknown') return code;
        }
      }
    } catch (e) {}
  }

  return heuristic || 'en';
}

function safePortPost(port, msg) {
  try {
    port.postMessage(msg);
    return true;
  } catch (e) {
    return false;
  }
}

async function executeQuickLookup({ requestId = 0, text, contextSentence = '', pageLang = '', forceMode = null, forceSourceLang = null, forceTargetLang = null, port }) {
  if (activeLookupAbort) {
    try { activeLookupAbort.abort(); } catch (e) {}
    activeLookupAbort = null;
  }

  const trimmed = (text || '').trim();
  if (!trimmed) {
    safePortPost(port, { type: 'error', requestId, message: 'No text provided.' });
    return;
  }

  const abortController = new AbortController();
  activeLookupAbort = abortController;
  const signal = abortController.signal;

  const settings = await chrome.storage.local.get([
    'sourceLang',
    'targetLang',
    'quickLookupTargetLang',
    'quickLookupEngine',
    'quickLookupLength',
    'quickLookupOnlineDict',
    'nanoTemperature',
    'nanoTopK',
    'customApiUrl',
    'customApiKey',
    'customModel'
  ]);

  const mainTargetLang = settings.targetLang || 'en';
  const storedCustomTarget = settings.quickLookupTargetLang && settings.quickLookupTargetLang !== 'follow_main'
    ? settings.quickLookupTargetLang
    : '';
  const targetLang = (forceTargetLang && forceTargetLang !== 'follow_main')
    ? forceTargetLang
    : (storedCustomTarget || mainTargetLang);
  const engine = settings.quickLookupEngine === 'custom' ? 'custom' : 'nano';
  const lengthPreset = settings.quickLookupLength === 'concise' ? 'concise' : 'standard';
  const temperature = typeof settings.nanoTemperature === 'number' ? settings.nanoTemperature : 0.3;
  const topK = typeof settings.nanoTopK === 'number' ? settings.nanoTopK : 3;

  const hintLang = pageLang || (settings.sourceLang && settings.sourceLang !== 'auto' ? settings.sourceLang : '');
  const sourceLang = (forceSourceLang && forceSourceLang !== 'auto')
    ? forceSourceLang
    : await detectLookupSourceLang(trimmed, hintLang, contextSentence);
  const mode = (forceMode === 'word' || forceMode === 'sentence')
    ? forceMode
    : QuickLookupUtils.classifyLookupMode(trimmed, sourceLang);

  let dictAid = null;
  if (mode === 'word') {
    dictAid = await QuickLookupDictStore.resolveWordDictionaryAid({
      word: trimmed,
      sourceLang,
      allowOnline: settings.quickLookupOnlineDict === true
    });
  }

  const spec = QuickLookupUtils.buildQuickLookupSpec({
    text: trimmed,
    contextSentence,
    sourceLang,
    targetLang,
    mode,
    lengthPreset,
    dictAid
  });

  safePortPost(port, {
    type: 'meta',
    requestId,
    payload: {
      text: trimmed,
      contextSentence,
      sourceLang,
      targetLang,
      targetLangName: QuickLookupUtils.getTargetLangName(targetLang),
      mode,
      engine,
      lengthPreset,
      dictSource: dictAid?.source || '',
      verifiedReading: dictAid?.reading || '',
      modelLabel: engine === 'custom' ? (settings.customModel || 'Custom LLM') : 'Gemini Nano'
    }
  });

  if (engine === 'custom') {
    await streamQuickLookupWithCustomLLM({ requestId, spec, settings, temperature, dictAid, port, signal });
  } else {
    await streamQuickLookupWithNano({ requestId, spec, sourceLang, targetLang, temperature, topK, dictAid, port, signal });
  }
}

async function detectExplanationLanguage(sample) {
  const s = (sample || '').trim();
  if (!s) return null;
  if (/[\u3040-\u309f\u30a0-\u30ff]{2,}/.test(s)) return 'ja';
  if (/[\uac00-\ud7af]{2,}/.test(s)) return 'ko';
  if (/[\u4e00-\u9fff]{2,}/.test(s)) return 'zh';
  if (/[\u0400-\u04ff]{3,}/.test(s)) return 'ru';
  if (/[\u0600-\u06ff]{3,}/.test(s)) return 'ar';

  try {
    const detector = await getOrCreateDetector();
    if (detector && s.length >= 4) {
      const res = await detector.detect(s.slice(0, 300));
      if (res && res.length > 0 && res[0].confidence > 0.35) {
        const code = normalizeLangTag(res[0].detectedLanguage);
        if (code && code !== 'und' && code !== 'unknown') return code;
      }
    }
  } catch (e) {}
  return null;
}

async function repairLookupLanguageDriftIfNeeded({ fullText, mode, lengthPreset, targetLang }) {
  const parsed = QuickLookupUtils.parseStructuredLookup(fullText, mode);
  if (!parsed.structured) return { finalText: fullText, needsTranslation: null };

  const s = parsed.sections;
  const sampleText = mode === 'word'
    ? [s.MEANING, s.OTHER, s.POS].filter(Boolean).join(' ')
    : [s.SUMMARY, s.BREAKDOWN].filter(Boolean).join(' ');

  const detectedOutLang = await detectExplanationLanguage(sampleText);
  const targetBase = normalizeLangTag(targetLang);
  const needsTranslate = Boolean(detectedOutLang && detectedOutLang !== targetBase);

  let posOut = s.POS || '';
  let meaningOut = s.MEANING || '';
  let otherOut = s.OTHER || '';
  let summaryOut = s.SUMMARY || '';
  let breakdownOut = s.BREAKDOWN || '';
  let termsOut = s.TERMS || '';
  let unresolvedDrift = null;

  if (needsTranslate) {
    let translatedOk = false;
    try {
      const api = getBuiltinTranslationApi();
      if (api) {
        const avail = await api.check({ sourceLanguage: detectedOutLang, targetLanguage: targetLang }).catch(() => 'unavailable');
        if (avail === 'available' || avail === 'readily') {
          const translator = await api.create({ sourceLanguage: detectedOutLang, targetLanguage: targetLang });
          if (translator && typeof translator.translate === 'function') {
            const translateSafe = async (val) => {
              if (!val || /^(none|-)$/i.test(val.trim())) return val;
              try {
                return (await translator.translate(val)).trim() || val;
              } catch (e) {
                return val;
              }
            };
            if (mode === 'word') {
              posOut = await translateSafe(posOut);
              meaningOut = await translateSafe(meaningOut);
              if (otherOut) otherOut = await translateSafe(otherOut);
            } else {
              summaryOut = await translateSafe(summaryOut);
              if (breakdownOut) breakdownOut = await translateSafe(breakdownOut);
              if (termsOut) termsOut = await translateSafe(termsOut);
            }
            translator.destroy?.();
            translatedOk = true;
          }
        }
      }
    } catch (e) {}

    if (!translatedOk) {
      unresolvedDrift = { from: detectedOutLang, to: targetLang };
    }
  }

  let rebuilt = fullText;
  if (mode === 'word') {
    const outLines = [];
    if (s.READING) outLines.push(`[READING] ${s.READING}`);
    if (posOut) outLines.push(`[POS] ${posOut}`);
    if (meaningOut) outLines.push(`[MEANING] ${meaningOut}`);
    if (lengthPreset !== 'concise') {
      if (otherOut) outLines.push(`[OTHER] ${otherOut}`);
      if (s.EXAMPLE) outLines.push(`[EXAMPLE] ${QuickLookupUtils.stripExampleTranslation(s.EXAMPLE)}`);
    }
    rebuilt = outLines.join('\n');
  } else {
    const outLines = [];
    if (summaryOut) outLines.push(`[SUMMARY] ${summaryOut}`);
    if (breakdownOut) outLines.push(`[BREAKDOWN]\n${breakdownOut}`);
    if (lengthPreset !== 'concise' && termsOut) {
      outLines.push(`[TERMS] ${termsOut}`);
    }
    rebuilt = outLines.join('\n');
  }

  return { finalText: rebuilt, needsTranslation: unresolvedDrift };
}

async function streamQuickLookupWithNano({ requestId = 0, spec, sourceLang, targetLang, temperature, topK, dictAid = null, port, signal }) {
  let querySession = null;
  try {
    // Fresh isolated session per query so prior context never leaks
    querySession = await createFreshNanoSession({
      systemPrompt: spec.systemPrompt,
      temperature,
      topK,
      targetLang
    });

    if (signal.aborted) return;

    const patchStreamReading = (raw) => (
      dictAid?.reading && /\r?\n/.test(raw)
        ? QuickLookupUtils.enforceVerifiedReading(raw, dictAid.reading)
        : raw
    );

    let fullText = '';
    const stream = querySession.promptStreaming(spec.userPrompt, { signal });
    for await (const chunk of stream) {
      if (signal.aborted) break;
      fullText += chunk;
      if (fullText.length > spec.maxChars) {
        fullText = fullText.slice(0, spec.maxChars);
        safePortPost(port, { type: 'chunk', requestId, fullText: patchStreamReading(fullText) });
        break;
      }
      safePortPost(port, { type: 'chunk', requestId, fullText: patchStreamReading(fullText) });
    }

    if (!signal.aborted) {
      let { finalText, needsTranslation } = await repairLookupLanguageDriftIfNeeded({
        fullText,
        mode: spec.mode,
        lengthPreset: spec.lengthPreset,
        targetLang
      });
      if (dictAid?.reading && spec.mode === 'word') {
        finalText = QuickLookupUtils.enforceVerifiedReading(finalText, dictAid.reading);
      }
      safePortPost(port, { type: 'done', requestId, fullText: finalText, needsTranslation });
    }
  } catch (err) {
    if (err?.name === 'AbortError' || signal.aborted) {
      safePortPost(port, { type: 'aborted', requestId });
      return;
    }
    safePortPost(port, { type: 'error', requestId, message: err?.message || String(err) });
  } finally {
    try { querySession?.destroy?.(); } catch (e) {}
    if (activeLookupAbort && activeLookupAbort.signal === signal) {
      activeLookupAbort = null;
    }
  }
}

async function streamQuickLookupWithCustomLLM({ requestId = 0, spec, settings, temperature, dictAid = null, port, signal }) {
  const finalizeCustomText = (raw) => (
    dictAid?.reading && spec.mode === 'word'
      ? QuickLookupUtils.enforceVerifiedReading(raw, dictAid.reading)
      : raw
  );
  const patchStreamReading = (raw) => (
    dictAid?.reading && spec.mode === 'word' && /\r?\n/.test(raw)
      ? QuickLookupUtils.enforceVerifiedReading(raw, dictAid.reading)
      : raw
  );
  const cleanBase = (settings.customApiUrl || 'http://localhost:11434/v1').trim().replace(/\/+$/, '');
  const endpoint = cleanBase.endsWith('/chat/completions') ? cleanBase : `${cleanBase}/chat/completions`;
  const headers = { 'Content-Type': 'application/json' };
  if (settings.customApiKey && settings.customApiKey.trim()) {
    headers['Authorization'] = `Bearer ${settings.customApiKey.trim()}`;
  }

  const payload = {
    model: (settings.customModel || 'qwen2.5:7b').trim(),
    messages: [
      { role: 'system', content: spec.systemPrompt },
      { role: 'user', content: spec.userPrompt }
    ],
    temperature: Math.min(2, Math.max(0, temperature)),
    max_tokens: spec.maxTokens,
    stream: true
  };

  try {
    const resp = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      signal
    });

    if (!resp.ok) {
      const errText = await resp.text().catch(() => '');
      throw new Error(`HTTP ${resp.status}: ${errText.slice(0, 180)}`);
    }

    const contentType = resp.headers.get('content-type') || '';
    if (!contentType.includes('text/event-stream') || !resp.body) {
      const data = await resp.json();
      const fullText = finalizeCustomText((data.choices?.[0]?.message?.content || '').trim().slice(0, spec.maxChars));
      safePortPost(port, { type: 'done', requestId, fullText });
      return;
    }

    const reader = resp.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let fullText = '';

    while (true) {
      if (signal.aborted) break;
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line || !line.startsWith('data:')) continue;
        const dataStr = line.slice(5).trim();
        if (dataStr === '[DONE]') continue;
        try {
          const json = JSON.parse(dataStr);
          const delta = json.choices?.[0]?.delta?.content;
          if (typeof delta === 'string' && delta.length > 0) {
            fullText += delta;
            if (fullText.length >= spec.maxChars) {
              fullText = finalizeCustomText(fullText.slice(0, spec.maxChars));
              safePortPost(port, { type: 'chunk', requestId, fullText });
              reader.cancel().catch(() => {});
              safePortPost(port, { type: 'done', requestId, fullText });
              return;
            }
            safePortPost(port, { type: 'chunk', requestId, fullText: patchStreamReading(fullText) });
          }
        } catch (e) {}
      }
    }

    if (!signal.aborted) {
      safePortPost(port, { type: 'done', requestId, fullText: finalizeCustomText(fullText) });
    }
  } catch (err) {
    if (err?.name === 'AbortError' || signal.aborted) {
      safePortPost(port, { type: 'aborted', requestId });
      return;
    }
    safePortPost(port, { type: 'error', requestId, message: err?.message || String(err) });
  } finally {
    if (activeLookupAbort && activeLookupAbort.signal === signal) {
      activeLookupAbort = null;
    }
  }
}

chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== 'quick-lookup-port') return;
  activeQuickLookupPort = port;

  port.onMessage.addListener(async (msg) => {
    if (!msg) return;
    if (msg.type === 'lookup_ready') {
      const pending = await consumePendingQuickLookup();
      if (pending) {
        safePortPost(port, { type: 'incoming_query', payload: pending });
      }
      return;
    }
    if (msg.type === 'run_lookup') {
      await executeQuickLookup({
        requestId: msg.requestId || 0,
        text: msg.text,
        contextSentence: msg.contextSentence,
        pageLang: msg.pageLang,
        forceMode: msg.forceMode,
        forceSourceLang: msg.forceSourceLang,
        forceTargetLang: msg.forceTargetLang,
        port
      });
      return;
    }
    if (msg.type === 'abort_lookup') {
      if (activeLookupAbort) {
        try { activeLookupAbort.abort(); } catch (e) {}
        activeLookupAbort = null;
      }
    }
  });

  port.onDisconnect.addListener(() => {
    if (activeQuickLookupPort === port) {
      activeQuickLookupPort = null;
    }
    if (activeLookupAbort) {
      try { activeLookupAbort.abort(); } catch (e) {}
      activeLookupAbort = null;
    }
  });
});
