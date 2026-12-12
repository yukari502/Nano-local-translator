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
  
  const stopCurrentAudio = () => {
    if (window.currentAudio) {
      try { window.currentAudio.pause(); } catch (_) {}
      window.currentAudio = null;
    }
    if (window.currentAudioBlobUrl) {
      try { URL.revokeObjectURL(window.currentAudioBlobUrl); } catch (_) {}
      window.currentAudioBlobUrl = null;
    }
  };

  if (request.action === "play_audio") {
    (async () => {
      try {
        stopCurrentAudio();

        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 3000);
        let blobUrl = '';
        try {
          const resp = await fetch(request.url, { signal: controller.signal });
          if (!resp.ok) {
            sendResponse({ ok: false, name: 'HttpError', error: `HTTP ${resp.status}` });
            return;
          }
          const ctype = (resp.headers.get('content-type') || '').toLowerCase();
          if (ctype && !ctype.includes('audio') && !ctype.includes('octet-stream')) {
            sendResponse({ ok: false, name: 'InvalidContentType', error: ctype });
            return;
          }
          const blob = await resp.blob();
          if (!blob || blob.size === 0) {
            sendResponse({ ok: false, name: 'EmptyAudio', error: 'Empty audio payload' });
            return;
          }
          blobUrl = URL.createObjectURL(blob);
        } finally {
          clearTimeout(timer);
        }

        const audio = new Audio(blobUrl);
        window.currentAudio = audio;
        window.currentAudioBlobUrl = blobUrl;
        audio.onended = () => {
          if (window.currentAudio === audio) {
            stopCurrentAudio();
          }
        };
        if (typeof request.volume === 'number') {
          audio.volume = Math.max(0, Math.min(1, request.volume));
        }
        if (typeof request.rate === 'number' && request.rate > 0) {
          audio.playbackRate = Math.max(0.5, Math.min(3, request.rate));
        }
        await audio.play();
        sendResponse({ ok: true });
      } catch (e) {
        stopCurrentAudio();
        sendResponse({ ok: false, name: e?.name || 'Error', error: e?.message || String(e) });
      }
    })();
    return true;
  }
  
  if (request.action === "stop_audio") {
    stopCurrentAudio();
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
