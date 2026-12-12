// Shared Dictionary Store & Lookup Aid (IndexedDB offline packs + no-key public online APIs)
// Imported by background.js (via importScripts) and optionally by popup pages.
(function (root) {
  const DB_NAME = 'NanoQuickLookupDictDB';
  const DB_VERSION = 1;
  const STORES = {
    en_ipa: 'en_ipa',
    ja_jmdict: 'ja_jmdict',
    meta: 'meta'
  };

  const EN_IPA_URL = 'https://cdn.jsdelivr.net/gh/open-dict-data/ipa-dict@master/data/en_US.txt';
  const JMDICT_LATEST_API = 'https://api.github.com/repos/scriptin/jmdict-simplified/releases/latest';
  const JMDICT_FALLBACK_URL = 'https://github.com/scriptin/jmdict-simplified/releases/download/3.6.2%2B20261208010459/jmdict-eng-common-3.6.2%2B20261208010459.json.tgz';

  const onlineCache = new Map();
  const MAX_ONLINE_CACHE = 300;
  let dbPromise = null;

  function openDictDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('IndexedDB unavailable'));
        return;
      }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(STORES.en_ipa)) {
          db.createObjectStore(STORES.en_ipa, { keyPath: 'word' });
        }
        if (!db.objectStoreNames.contains(STORES.ja_jmdict)) {
          db.createObjectStore(STORES.ja_jmdict, { keyPath: 'word' });
        }
        if (!db.objectStoreNames.contains(STORES.meta)) {
          db.createObjectStore(STORES.meta, { keyPath: 'key' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => {
        dbPromise = null;
        reject(req.error || new Error('Failed to open dictionary DB'));
      };
    });
    return dbPromise;
  }

  function idbRequest(req) {
    return new Promise((resolve, reject) => {
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('IndexedDB request failed'));
    });
  }

  function idbTxComplete(tx) {
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('IndexedDB transaction failed'));
      tx.onabort = () => reject(tx.error || new Error('IndexedDB transaction aborted'));
    });
  }

  async function getOfflineDictMeta() {
    try {
      const db = await openDictDB();
      const tx = db.transaction(STORES.meta, 'readonly');
      const store = tx.objectStore(STORES.meta);
      const [enMeta, jaMeta] = await Promise.all([
        idbRequest(store.get('en_ipa')),
        idbRequest(store.get('ja_jmdict'))
      ]);
      return {
        en_ipa: enMeta || null,
        ja_jmdict: jaMeta || null
      };
    } catch (e) {
      return { en_ipa: null, ja_jmdict: null };
    }
  }

  async function clearOfflineDictPack(packId) {
    const db = await openDictDB();
    const targets = packId === 'all' ? ['en_ipa', 'ja_jmdict'] : [packId];
    const tx = db.transaction([STORES.en_ipa, STORES.ja_jmdict, STORES.meta], 'readwrite');
    for (const id of targets) {
      if (id === 'en_ipa' || id === 'ja_jmdict') {
        tx.objectStore(id).clear();
        tx.objectStore(STORES.meta).delete(id);
      }
    }
    await idbTxComplete(tx);
  }

  async function batchPutRecords(db, storeName, records, chunkSize = 5000, onProgress = null) {
    await idbTxComplete((() => {
      const clearTx = db.transaction(storeName, 'readwrite');
      clearTx.objectStore(storeName).clear();
      return clearTx;
    })());

    const total = records.length;
    for (let i = 0; i < total; i += chunkSize) {
      const slice = records.slice(i, i + chunkSize);
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      for (const item of slice) {
        store.put(item);
      }
      await idbTxComplete(tx);
      if (onProgress) {
        onProgress(Math.min(1, (i + slice.length) / Math.max(1, total)));
      }
    }
  }

  async function fetchArrayBufferWithProgress(url, onProgress) {
    const resp = await fetch(url);
    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status} fetching dictionary dataset`);
    }
    const totalBytes = Number(resp.headers.get('content-length') || 0);
    if (!resp.body) {
      const buf = await resp.arrayBuffer();
      if (onProgress) onProgress(1, buf.byteLength);
      return buf;
    }

    const reader = resp.body.getReader();
    const chunks = [];
    let loaded = 0;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (value) {
        chunks.push(value);
        loaded += value.byteLength;
        if (onProgress && totalBytes > 0) {
          onProgress(Math.min(1, loaded / totalBytes), loaded);
        }
      }
    }
    const merged = new Uint8Array(loaded);
    let offset = 0;
    for (const c of chunks) {
      merged.set(c, offset);
      offset += c.byteLength;
    }
    if (onProgress) onProgress(1, loaded);
    return merged.buffer;
  }

  function extractSingleFileFromTar(tarBytes) {
    if (!(tarBytes instanceof Uint8Array) || tarBytes.length < 512) {
      throw new Error('Invalid TAR archive');
    }
    // Parse standard POSIX/ustar 512-byte header: bytes 124..136 hold ASCII octal file size
    let offset = 0;
    while (offset + 512 <= tarBytes.length) {
      const header = tarBytes.subarray(offset, offset + 512);
      const isEmpty = header.every((b) => b === 0);
      if (isEmpty) break;

      const typeFlag = header[156];
      let sizeStr = '';
      for (let i = 124; i < 136; i++) {
        if (header[i] === 0) break;
        sizeStr += String.fromCharCode(header[i]);
      }
      const fileSize = parseInt(sizeStr.trim(), 8) || 0;
      const dataStart = offset + 512;
      const dataEnd = dataStart + fileSize;
      // Normal regular file ('0' or 0)
      if ((typeFlag === 48 || typeFlag === 0) && fileSize > 0 && dataEnd <= tarBytes.length) {
        return tarBytes.subarray(dataStart, dataEnd);
      }
      const blocks = Math.ceil(fileSize / 512);
      offset = dataStart + blocks * 512;
    }
    throw new Error('JSON payload not found in JMdict archive');
  }

  function parseEnIpaText(rawText) {
    const lines = rawText.split(/\r?\n/);
    const map = new Map();
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (!line) continue;
      const tabIdx = line.indexOf('\t');
      if (tabIdx <= 0) continue;
      const word = line.slice(0, tabIdx).trim().toLowerCase();
      let ipaRaw = line.slice(tabIdx + 1).trim();
      if (!word || !ipaRaw) continue;
      if (ipaRaw.includes(',')) {
        ipaRaw = ipaRaw.split(',')[0].trim();
      }
      if (!map.has(word)) {
        map.set(word, { word, ipa: ipaRaw });
      }
    }
    return Array.from(map.values());
  }

  function extractJmdictRecords(jmdictJson) {
    const words = Array.isArray(jmdictJson?.words) ? jmdictJson.words : [];
    const tagsMap = jmdictJson?.tags || {};
    const recordMap = new Map();

    const formatPos = (posArr) => {
      if (!Array.isArray(posArr) || posArr.length === 0) return '';
      return posArr.slice(0, 2).map((code) => {
        const full = tagsMap[code];
        if (!full) return code;
        return String(full).split('(')[0].trim();
      }).join(', ');
    };

    for (let i = 0; i < words.length; i++) {
      const entry = words[i];
      const kanjis = Array.isArray(entry.kanji) ? entry.kanji : [];
      const kanas = Array.isArray(entry.kana) ? entry.kana : [];
      const senses = Array.isArray(entry.sense) ? entry.sense : [];
      if (kanas.length === 0 || senses.length === 0) continue;

      const glosses = [];
      for (let sIdx = 0; sIdx < Math.min(2, senses.length); sIdx++) {
        const gList = Array.isArray(senses[sIdx]?.gloss) ? senses[sIdx].gloss : [];
        for (const g of gList) {
          if (g && g.text && glosses.length < 4 && !glosses.includes(g.text)) {
            glosses.push(g.text);
          }
        }
      }
      if (glosses.length === 0) continue;
      const pos = formatPos(senses[0]?.partOfSpeech);

      const pickReadingForKanji = (kanjiText) => {
        const matches = kanas.filter((k) => {
          if (!k.appliesToKanji || k.appliesToKanji.includes('*')) return true;
          return k.appliesToKanji.includes(kanjiText);
        });
        const common = matches.find((k) => k.common);
        return (common || matches[0] || kanas[0])?.text || '';
      };

      for (const kj of kanjis) {
        if (!kj?.text || recordMap.has(kj.text)) continue;
        const reading = pickReadingForKanji(kj.text);
        if (reading) {
          recordMap.set(kj.text, { word: kj.text, reading, pos, glosses });
        }
      }

      const primaryKana = (kanas.find((k) => k.common) || kanas[0])?.text;
      if (primaryKana && !recordMap.has(primaryKana)) {
        recordMap.set(primaryKana, { word: primaryKana, reading: primaryKana, pos, glosses });
      }
    }

    return Array.from(recordMap.values());
  }

  async function resolveLatestJmdictTgzUrl() {
    try {
      const resp = await fetch(JMDICT_LATEST_API);
      if (resp.ok) {
        const rel = await resp.json();
        const asset = Array.isArray(rel?.assets)
          ? rel.assets.find((a) => /^jmdict-eng-common-.*\.json\.tgz$/.test(a.name))
          : null;
        if (asset?.browser_download_url) {
          return { url: asset.browser_download_url, version: rel.tag_name || 'latest' };
        }
      }
    } catch (e) {}
    return { url: JMDICT_FALLBACK_URL, version: '3.6.2' };
  }

  async function downloadOfflineDictPack(packId, onProgress = null) {
    const db = await openDictDB();
    const notify = (pct, stage) => {
      if (onProgress) onProgress({ packId, percent: Math.round(pct), stage });
    };

    if (packId === 'en_ipa') {
      notify(2, 'downloading');
      const buf = await fetchArrayBufferWithProgress(EN_IPA_URL, (ratio) => {
        notify(5 + ratio * 55, 'downloading');
      });
      notify(62, 'indexing');
      const text = new TextDecoder('utf-8').decode(buf);
      const records = parseEnIpaText(text);
      await batchPutRecords(db, STORES.en_ipa, records, 6000, (ratio) => {
        notify(65 + ratio * 33, 'indexing');
      });
      const meta = {
        key: 'en_ipa',
        count: records.length,
        bytes: buf.byteLength,
        updatedAt: Date.now(),
        version: 'ipa-dict-en_US'
      };
      await idbTxComplete((() => {
        const tx = db.transaction(STORES.meta, 'readwrite');
        tx.objectStore(STORES.meta).put(meta);
        return tx;
      })());
      notify(100, 'done');
      return meta;
    }

    if (packId === 'ja_jmdict') {
      notify(2, 'resolving');
      const { url, version } = await resolveLatestJmdictTgzUrl();
      notify(5, 'downloading');
      const gzBuf = await fetchArrayBufferWithProgress(url, (ratio) => {
        notify(5 + ratio * 50, 'downloading');
      });
      notify(58, 'extracting');
      if (typeof DecompressionStream === 'undefined') {
        throw new Error('Browser does not support DecompressionStream');
      }
      const ds = new Response(new Blob([gzBuf]).stream().pipeThrough(new DecompressionStream('gzip')));
      const tarBuf = await ds.arrayBuffer();
      const jsonBytes = extractSingleFileFromTar(new Uint8Array(tarBuf));
      const parsed = JSON.parse(new TextDecoder('utf-8').decode(jsonBytes));
      notify(68, 'indexing');
      const records = extractJmdictRecords(parsed);
      await batchPutRecords(db, STORES.ja_jmdict, records, 4000, (ratio) => {
        notify(70 + ratio * 28, 'indexing');
      });
      const meta = {
        key: 'ja_jmdict',
        count: records.length,
        bytes: gzBuf.byteLength,
        updatedAt: Date.now(),
        version: parsed.dictDate || version
      };
      await idbTxComplete((() => {
        const tx = db.transaction(STORES.meta, 'readwrite');
        tx.objectStore(STORES.meta).put(meta);
        return tx;
      })());
      notify(100, 'done');
      return meta;
    }

    throw new Error(`Unknown dictionary pack: ${packId}`);
  }

  function cleanLookupWord(rawWord) {
    return (rawWord || '')
      .trim()
      .replace(/^[\s"'“”‘’()[\]{}「」『』【】.,!?;:。、！？；：]+|[\s"'“”‘’()[\]{}「」『』【】.,!?;:。、！？；：]+$/g, '');
  }

  async function lookupWordOffline(word, sourceLang) {
    const baseLang = (sourceLang || 'en').split('-')[0].toLowerCase();
    const clean = cleanLookupWord(word);
    if (!clean || clean.length > 64) return { found: false };

    try {
      const db = await openDictDB();

      if (baseLang === 'en') {
        const lower = clean.toLowerCase();
        const tx = db.transaction(STORES.en_ipa, 'readonly');
        const store = tx.objectStore(STORES.en_ipa);
        let rec = await idbRequest(store.get(lower));
        if (!rec && lower.includes('’')) {
          rec = await idbRequest(store.get(lower.replace(/’/g, "'")));
        }
        if (rec && rec.ipa) {
          return {
            found: true,
            source: 'offline-ipa',
            matchedWord: rec.word,
            reading: rec.ipa,
            pos: '',
            glosses: []
          };
        }
        return { found: false };
      }

      if (baseLang === 'ja') {
        const tx = db.transaction(STORES.ja_jmdict, 'readonly');
        const store = tx.objectStore(STORES.ja_jmdict);
        const candidates = [clean];
        // Common minimal surface normalizations (e.g. 強化する -> 強化)
        for (const suffix of ['する', 'した', 'して', 'します', 'できる', 'な', '的']) {
          if (clean.endsWith(suffix) && clean.length - suffix.length >= 2) {
            candidates.push(clean.slice(0, -suffix.length));
          }
        }
        for (const candidate of candidates) {
          const rec = await idbRequest(store.get(candidate));
          if (rec && rec.reading) {
            return {
              found: true,
              source: 'offline-jmdict',
              matchedWord: rec.word,
              reading: candidate === clean ? rec.reading : '',
              pos: rec.pos || '',
              glosses: Array.isArray(rec.glosses) ? rec.glosses : []
            };
          }
        }
        return { found: false };
      }
    } catch (e) {}

    return { found: false };
  }

  function saveOnlineCache(key, value) {
    if (onlineCache.size >= MAX_ONLINE_CACHE) {
      const firstKey = onlineCache.keys().next().value;
      if (firstKey !== undefined) onlineCache.delete(firstKey);
    }
    onlineCache.set(key, value);
  }

  function extractUsPreferredIpa(entry) {
    const phonetics = Array.isArray(entry?.phonetics) ? entry.phonetics : [];
    const withText = phonetics.filter((p) => p && typeof p.text === 'string' && p.text.trim());

    // Priority 1: explicitly marked US audio/source (e.g. "-us.mp3")
    const usMatch = withText.find((p) => {
      const audio = String(p.audio || '').toLowerCase();
      const src = String(p.sourceUrl || '').toLowerCase();
      return /-us\.|\/us[_-]|\bus\b/.test(audio) || /\bus\b/.test(src);
    });
    if (usMatch) return usMatch.text.trim();

    // Priority 2: any slash-delimited phonetic entry, else entry.phonetic
    const anySlash = withText.find((p) => p.text.includes('/'));
    if (anySlash) return anySlash.text.trim();
    if (withText[0]) return withText[0].text.trim();
    if (typeof entry?.phonetic === 'string' && entry.phonetic.trim()) {
      return entry.phonetic.trim();
    }
    return '';
  }

  async function fetchWithTimeout(url, timeoutMs = 2400) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetch(url, { signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  }

  async function lookupWordOnline(word, sourceLang, timeoutMs = 2400) {
    const baseLang = (sourceLang || 'en').split('-')[0].toLowerCase();
    const clean = cleanLookupWord(word);
    if (!clean || clean.length > 64) return { found: false };

    const cacheKey = `${baseLang}:${clean.toLowerCase()}`;
    if (onlineCache.has(cacheKey)) {
      return onlineCache.get(cacheKey);
    }

    try {
      if (baseLang === 'en') {
        const lower = clean.toLowerCase();
        try {
          const resp = await fetchWithTimeout(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(lower)}`, timeoutMs);
          if (resp.ok) {
            const entries = await resp.json();
            const entry = Array.isArray(entries) ? entries[0] : null;
            if (entry) {
              const reading = extractUsPreferredIpa(entry);
              const meanings = Array.isArray(entry.meanings) ? entry.meanings : [];
              const pos = meanings[0]?.partOfSpeech || '';
              const glosses = [];
              for (const m of meanings.slice(0, 2)) {
                for (const d of (m.definitions || []).slice(0, 2)) {
                  if (d?.definition && glosses.length < 3) {
                    glosses.push(d.definition);
                  }
                }
              }
              if (reading || glosses.length > 0) {
                const res = {
                  found: true,
                  source: 'dictapi-us',
                  matchedWord: entry.word || lower,
                  reading,
                  pos,
                  glosses
                };
                saveOnlineCache(cacheKey, res);
                return res;
              }
            }
          }
        } catch (e) {}

        // Datamuse fallback for inflections / missing dictionaryapi entries (IPA)
        try {
          const dmResp = await fetchWithTimeout(`https://api.datamuse.com/words?sp=${encodeURIComponent(lower)}&md=r&ipa=1&max=1`, timeoutMs);
          if (dmResp.ok) {
            const items = await dmResp.json();
            const first = Array.isArray(items) ? items[0] : null;
            if (first && first.word?.toLowerCase() === lower && Array.isArray(first.tags)) {
              const ipaTag = first.tags.find((t) => typeof t === 'string' && t.startsWith('ipa_pron:'));
              if (ipaTag) {
                const rawIpa = ipaTag.slice('ipa_pron:'.length).trim();
                const formatted = rawIpa.startsWith('/') ? rawIpa : `/${rawIpa}/`;
                const res = {
                  found: true,
                  source: 'datamuse-us',
                  matchedWord: first.word,
                  reading: formatted,
                  pos: '',
                  glosses: []
                };
                saveOnlineCache(cacheKey, res);
                return res;
              }
            }
          }
        } catch (e) {}
      }

      if (baseLang === 'ja') {
        const resp = await fetchWithTimeout(`https://jisho.org/api/v1/search/words?keyword=${encodeURIComponent(clean)}`, timeoutMs);
        if (resp.ok) {
          const json = await resp.json();
          const list = Array.isArray(json?.data) ? json.data : [];
          if (list.length > 0) {
            const exactItem = list.find((item) =>
              Array.isArray(item.japanese) && item.japanese.some((j) => j.word === clean || j.reading === clean)
            );
            const item = exactItem || list[0];
            const japList = Array.isArray(item?.japanese) ? item.japanese : [];
            const matchedJap = japList.find((j) => j.word === clean || j.reading === clean) || japList[0];
            const reading = matchedJap?.reading || matchedJap?.word || '';
            const sense0 = item?.senses?.[0];
            const pos = Array.isArray(sense0?.parts_of_speech) ? sense0.parts_of_speech.slice(0, 2).join(', ') : '';
            const glosses = Array.isArray(sense0?.english_definitions) ? sense0.english_definitions.slice(0, 4) : [];

            // Only trust exact word match reading (unless the input itself is kana or matches exactly)
            const isExactWord = matchedJap?.word === clean || matchedJap?.reading === clean;
            if ((reading && isExactWord) || glosses.length > 0) {
              const res = {
                found: true,
                source: 'jisho',
                matchedWord: matchedJap?.word || clean,
                reading: isExactWord ? reading : '',
                pos,
                glosses
              };
              saveOnlineCache(cacheKey, res);
              return res;
            }
          }
        }
      }
    } catch (e) {}

    return { found: false };
  }

  /**
   * Resolves dictionary grounding info combining offline IndexedDB and optional online public APIs.
   * Priority:
   * - If offline has BOTH reading & glosses (e.g. Japanese JMdict), it resolves in <3ms locally.
   * - If online is enabled and either reading OR glosses is missing (e.g. English IPA offline lacks glosses, or word missing from common offline list), online fills gaps (US IPA prioritized).
   */
  async function resolveWordDictionaryAid({ word, sourceLang, allowOnline = false }) {
    const offline = await lookupWordOffline(word, sourceLang);
    const hasCompleteOffline = Boolean(offline.found && offline.reading && Array.isArray(offline.glosses) && offline.glosses.length > 0);
    if (!allowOnline || hasCompleteOffline) {
      return offline.found ? offline : null;
    }

    const online = await lookupWordOnline(word, sourceLang);
    if (!offline.found && !online.found) return null;
    if (!offline.found) return online;
    if (!online.found) return offline;

    return {
      found: true,
      source: offline.reading ? `${offline.source}+${online.source}` : online.source,
      matchedWord: online.matchedWord || offline.matchedWord,
      reading: online.reading || offline.reading, // Prefer verified US online IPA if available, or offline
      pos: offline.pos || online.pos || '',
      glosses: (offline.glosses?.length ? offline.glosses : online.glosses) || []
    };
  }

  root.QuickLookupDictStore = {
    getOfflineDictMeta,
    clearOfflineDictPack,
    downloadOfflineDictPack,
    lookupWordOffline,
    lookupWordOnline,
    resolveWordDictionaryAid,
    parseEnIpaText,
    extractJmdictRecords,
    extractUsPreferredIpa
  };
})(typeof globalThis !== 'undefined' ? globalThis : self);
