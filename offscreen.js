let workerPath = chrome.runtime.getURL("lib/tesseract/worker.min.js");
let corePath = chrome.runtime.getURL("lib/tesseract/tesseract-core.wasm.js");
let langPath = chrome.runtime.getURL("lib/tesseract/");

let tesseractWorker = null;

let currentWorkerLang = null;

async function initTesseract(sourceLang) {
  // Map standard language codes to tesseract codes
  const langMap = {
    'ja': 'jpn',
    'zh': 'chi_sim',
    'ko': 'kor',
    'fr': 'fra',
    'de': 'deu',
    'es': 'spa',
    'ru': 'rus',
    'en': 'eng'
  };
  const tessLang = langMap[sourceLang] || 'eng';

  if (typeof Tesseract === 'undefined' || !Tesseract.createWorker) {
    throw new Error('OCR library not installed. Please run "node scripts/download_ocr_libs.js" to download OCR dependencies.');
  }

  // If we already have a worker for this language, reuse it
  if (tesseractWorker && currentWorkerLang === tessLang) {
    return tesseractWorker;
  }
  
  // Terminate old worker if language changed
  if (tesseractWorker) {
    await tesseractWorker.terminate();
    tesseractWorker = null;
  }
  
  const options = {
    workerPath: workerPath,
    corePath: corePath,
    langPath: 'https://tessdata.projectnaptha.com/4.0.0', // High quality models
    gzip: true,
    workerBlobURL: false,
    logger: m => {
      if (m.status === 'downloading language model' || m.status === 'downloading tesseract core') {
        chrome.runtime.sendMessage({ action: 'ocr_progress', progress: m });
      }
    }
  };
  
  tesseractWorker = await Tesseract.createWorker(tessLang, 1, options);
  currentWorkerLang = tessLang;
  
  return tesseractWorker;
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "do_ocr") {
    (async () => {
      try {
        const worker = await initTesseract(request.lang);
        const { data: { text } } = await worker.recognize(request.imageData);
        sendResponse({ success: true, text: text.trim() });
      } catch (err) {
        console.error("OCR Error:", err);
        sendResponse({ success: false, error: err.message });
      }
    })();
    return true; // Keep message channel open for async response
  }
  
  if (request.action === "play_audio") {
    (async () => {
      try {
        if (window.currentAudio) {
          window.currentAudio.pause();
          window.currentAudio.removeAttribute('src');
          window.currentAudio.load();
          window.currentAudio = null;
        }
        const audio = new Audio(request.url);
        if (typeof request.volume === 'number') {
          audio.volume = Math.max(0, Math.min(1, request.volume));
        }
        if (typeof request.rate === 'number' && request.rate > 0) {
          audio.playbackRate = Math.max(0.5, Math.min(3, request.rate));
        }
        window.currentAudio = audio;
        await audio.play();
        sendResponse({ ok: true });
      } catch (e) {
        if (window.currentAudio) {
          try { window.currentAudio.pause(); } catch (_) {}
          window.currentAudio = null;
        }
        sendResponse({ ok: false, name: e?.name || 'Error', error: e?.message || String(e) });
      }
    })();
    return true;
  }
  
  if (request.action === "stop_audio") {
    if (window.currentAudio) {
      window.currentAudio.pause();
      window.currentAudio = null;
    }
    sendResponse({ ok: true });
    return true;
  }

  if (request.action === "read_clipboard") {
    (async () => {
      try {
        let text = '';
        const target = document.getElementById('clipboardPasteTarget');
        if (target) {
          target.value = '';
          target.focus();
          document.execCommand('paste');
          text = target.value || '';
          target.value = '';
        }
        if (!text && navigator.clipboard && navigator.clipboard.readText) {
          text = await navigator.clipboard.readText();
        }
        sendResponse({ ok: true, text: String(text || '').trim() });
      } catch (err) {
        sendResponse({ ok: false, text: '', error: err?.message || String(err) });
      }
    })();
    return true;
  }
});
