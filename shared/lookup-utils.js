// Shared utilities for Quick Lookup (imported by background.js service worker and popup pages)
(function (root) {
  const TARGET_LANG_NAMES = {
    'ar': 'Arabic',
    'bg': 'Bulgarian',
    'bn': 'Bengali',
    'cs': 'Czech',
    'da': 'Danish',
    'de': 'German',
    'el': 'Greek',
    'en': 'English',
    'es': 'Spanish',
    'fi': 'Finnish',
    'fr': 'French',
    'he': 'Hebrew',
    'hi': 'Hindi',
    'hr': 'Croatian',
    'hu': 'Hungarian',
    'id': 'Indonesian',
    'it': 'Italian',
    'iw': 'Hebrew',
    'ja': 'Japanese',
    'kn': 'Kannada',
    'ko': 'Korean',
    'lt': 'Lithuanian',
    'mr': 'Marathi',
    'nl': 'Dutch',
    'no': 'Norwegian',
    'pl': 'Polish',
    'pt': 'Portuguese',
    'ro': 'Romanian',
    'ru': 'Russian',
    'sk': 'Slovak',
    'sl': 'Slovenian',
    'sv': 'Swedish',
    'ta': 'Tamil',
    'te': 'Telugu',
    'th': 'Thai',
    'tr': 'Turkish',
    'uk': 'Ukrainian',
    'vi': 'Vietnamese',
    'zh': 'Simplified Chinese',
    'zh-CN': 'Simplified Chinese',
    'zh-Hans': 'Simplified Chinese',
    'zh-TW': 'Traditional Chinese',
    'zh-Hant': 'Traditional Chinese'
  };

  function getTargetLangName(code) {
    if (!code) return 'English';
    if (TARGET_LANG_NAMES[code]) return TARGET_LANG_NAMES[code];
    const base = String(code).split('-')[0].toLowerCase();
    return TARGET_LANG_NAMES[base] || code;
  }

  function detectHeuristicSourceLang(text, fallbackLang = 'en', contextSentence = '') {
    const t = (text || '').trim();
    if (!t) return fallbackLang || 'en';
    const ctx = (contextSentence || '').trim();
    const hint = (fallbackLang || '').split('-')[0].toLowerCase();

    // Unambiguous scripts in the selected text itself
    if (/[\u3040-\u309f\u30a0-\u30ff]/.test(t)) return 'ja';
    if (/[\uac00-\ud7af\u1100-\u11ff]/.test(t)) return 'ko';
    if (/[\u0400-\u04ff]/.test(t)) return 'ru';
    if (/[\u0600-\u06ff]/.test(t)) return 'ar';
    if (/[\u0e00-\u0e7f]/.test(t)) return 'th';
    if (/[\u0370-\u03ff]/.test(t)) return 'el';
    if (/[\u0900-\u097f]/.test(t)) return 'hi';

    // Han ideographs without Kana/Hangul (e.g. "目安", "計画") are ambiguous between zh and ja:
    // resolve via context sentence Kana first, then page/user hint, before defaulting to zh.
    if (/[\u4e00-\u9fff]/.test(t)) {
      if (ctx && /[\u3040-\u309f\u30a0-\u30ff]/.test(ctx)) return 'ja';
      if (ctx && /[\uac00-\ud7af\u1100-\u11ff]/.test(ctx)) return 'ko';
      if (hint === 'ja' || hint === 'ko' || hint === 'zh') return hint;
      return 'zh';
    }

    if (hint && hint !== 'auto' && hint !== 'und') {
      return hint;
    }
    return 'en';
  }

  function countWordSegments(text, lang) {
    const trimmed = (text || '').trim();
    if (!trimmed) return 0;
    if (typeof Intl !== 'undefined' && Intl.Segmenter) {
      try {
        const segmenter = new Intl.Segmenter(lang || 'en', { granularity: 'word' });
        let count = 0;
        for (const seg of segmenter.segment(trimmed)) {
          if (seg.isWordLike) count++;
        }
        return count;
      } catch (e) {}
    }
    return trimmed.split(/\s+/).filter(Boolean).length;
  }

  function classifyLookupMode(text, sourceLang) {
    const trimmed = (text || '').trim();
    if (!trimmed) return 'word';
    if (/\r|\n/.test(trimmed)) return 'sentence';

    const wordCount = countWordSegments(trimmed, sourceLang);
    const hasInnerPunct = /[.!?。！？;；:：]/.test(trimmed.slice(0, -1));
    if (hasInnerPunct || trimmed.length > 48) return 'sentence';

    // CJK languages tokenize densely; <= 4 segments & <= 12 chars is usually a single term/idiom
    if (sourceLang === 'ja' || sourceLang === 'zh' || sourceLang === 'ko') {
      return (wordCount <= 4 && trimmed.length <= 12) ? 'word' : 'sentence';
    }
    return (wordCount <= 3 && trimmed.length <= 42) ? 'word' : 'sentence';
  }

  function getReadingInstruction(sourceLang) {
    const base = (sourceLang || 'en').split('-')[0].toLowerCase();
    switch (base) {
      case 'en':
        return 'Provide standard American English (US) IPA pronunciation enclosed in slashes (e.g. /ˈstʌdi/).';
      case 'ja':
        return 'Provide reading strictly in Japanese Kana (Hiragana for native/kanji readings, Katakana for loanwords; no romaji).';
      case 'zh':
        return 'Provide Mandarin Pinyin with tone marks (e.g. xué xí).';
      case 'ko':
        return 'Provide Revised Romanization or phonetic Hangul reading (e.g. han-geul).';
      default:
        return 'Provide IPA or standard phonetic transcription if helpful, otherwise output "-".';
    }
  }

  function getTargetLanguageGuard(targetLang, sourceLang) {
    const targetLangName = getTargetLangName(targetLang);
    const tBase = (targetLang || 'en').split('-')[0].toLowerCase();
    const sBase = (sourceLang || 'en').split('-')[0].toLowerCase();
    if (sBase === 'ja' && tBase !== 'ja') {
      return `CRITICAL RULE: Write all definitions, meanings, and summaries strictly in ${targetLangName}. NEVER answer in Japanese and NEVER use Hiragana or Katakana in explanations.`;
    }
    if (sBase !== tBase) {
      return `CRITICAL RULE: Write all definitions, meanings, and summaries strictly in ${targetLangName}. Do NOT reply in the source language (${sBase}).`;
    }
    return `Write every section strictly in ${targetLangName}.`;
  }

  function appendDictAidLines(lines, dictAid, targetLangName) {
    if (!dictAid || !dictAid.found) return;
    const parts = [];
    if (dictAid.reading) parts.push(`Verified Reading: ${dictAid.reading}`);
    if (dictAid.pos) parts.push(`POS: ${dictAid.pos}`);
    if (Array.isArray(dictAid.glosses) && dictAid.glosses.length > 0) {
      parts.push(`Reference Glosses: ${dictAid.glosses.join('; ')}`);
    }
    if (parts.length > 0) {
      lines.push(`Verified dictionary reference (treat as ground truth; copy Verified Reading verbatim into [READING], and translate/adapt Reference Glosses into ${targetLangName}):`);
      lines.push(parts.join(' | '));
    }
  }

  function buildQuickLookupSpec({ text, contextSentence = '', sourceLang = 'en', targetLang = 'en', mode = 'word', lengthPreset = 'standard', dictAid = null }) {
    const targetLangName = getTargetLangName(targetLang);
    const normSource = (sourceLang || 'en').split('-')[0].toLowerCase();
    const isConcise = lengthPreset === 'concise';
    const langGuard = getTargetLanguageGuard(targetLang, normSource);

    if (mode === 'word') {
      const readingRule = getReadingInstruction(normSource);

      if (isConcise) {
        // Concise preset: strictly 3 tags only — no [OTHER] and no [EXAMPLE]
        const systemPrompt = [
          'You are a concise dictionary assistant.',
          `Target explanation language: ${targetLangName}.`,
          langGuard,
          'Output strictly these 3 lines ONLY and stop immediately after [MEANING]:',
          `[READING] <${readingRule}>`,
          `[POS] <part of speech in ${targetLangName}>`,
          `[MEANING] <1 brief sentence meaning in ${targetLangName}, max 18 words>`
        ].join('\n');

        const lines = [
          `Word language: ${normSource}`,
          `Word: "${text.trim()}"`
        ];
        if (contextSentence && contextSentence.trim() && contextSentence.trim() !== text.trim()) {
          lines.push(`Context: "${contextSentence.trim().slice(0, 180)}"`);
        }
        appendDictAidLines(lines, dictAid, targetLangName);
        lines.push(`Write [POS] and [MEANING] strictly in ${targetLangName}.`);

        return {
          mode: 'word',
          lengthPreset: 'concise',
          systemPrompt,
          userPrompt: lines.join('\n'),
          maxTokens: 110,
          maxChars: 420
        };
      }

      // Standard preset: includes [OTHER] and single-sentence [EXAMPLE] with NO translation
      const systemPrompt = [
        'You are a precise dictionary assistant.',
        `Target explanation language: ${targetLangName}.`,
        langGuard,
        'Output strictly these 5 bracket tags in exact order with NO intro or outro:',
        `[READING] <${readingRule}>`,
        `[POS] <part of speech in ${targetLangName}>`,
        `[MEANING] <1-2 concise sentences in ${targetLangName}, max 36 words>`,
        `[OTHER] <up to 3 other common senses in ${targetLangName} separated by "; ", or None>`,
        `[EXAMPLE] <1 short natural sentence in ${normSource} ONLY; do NOT write any translation or "—">`
      ].join('\n');

      const lines = [
        `Word language: ${normSource}`,
        `Word: "${text.trim()}"`
      ];
      if (contextSentence && contextSentence.trim() && contextSentence.trim() !== text.trim()) {
        lines.push(`Context: "${contextSentence.trim().slice(0, 200)}"`);
      }
      appendDictAidLines(lines, dictAid, targetLangName);
      lines.push(`Write [POS], [MEANING], and [OTHER] strictly in ${targetLangName}. Write [EXAMPLE] in ${normSource} only without translation.`);

      return {
        mode: 'word',
        lengthPreset: 'standard',
        systemPrompt,
        userPrompt: lines.join('\n'),
        maxTokens: 220,
        maxChars: 900
      };
    }

    // Sentence / paragraph breakdown mode
    if (isConcise) {
      // Concise preset: strictly 2 tags only — no [TERMS]
      const systemPrompt = [
        'You are a concise text breakdown assistant.',
        `Target explanation language: ${targetLangName}.`,
        langGuard,
        'Output strictly these 2 sections ONLY and stop immediately after [BREAKDOWN]:',
        `[SUMMARY] <1 concise sentence summary in ${targetLangName}, max 24 words>`,
        '[BREAKDOWN]',
        `- <strictly 2 concise bullets in ${targetLangName}, max 16 words each>`
      ].join('\n');

      const userPrompt = [
        `Source (${normSource}):`,
        `"""\n${text.trim().slice(0, 1800)}\n"""`,
        `Write [SUMMARY] and 2 [BREAKDOWN] bullets strictly in ${targetLangName}.`
      ].join('\n');

      return {
        mode: 'sentence',
        lengthPreset: 'concise',
        systemPrompt,
        userPrompt,
        maxTokens: 160,
        maxChars: 620
      };
    }

    const systemPrompt = [
      'You are a structured reading analysis assistant.',
      `Target explanation language: ${targetLangName}.`,
      langGuard,
      'Output strictly these 3 bracket tags in exact order:',
      `[SUMMARY] <1-2 concise sentences in ${targetLangName}, max 40 words>`,
      '[BREAKDOWN]',
      `- <2-4 concise bullets in ${targetLangName}, max 20 words each>`,
      `[TERMS] <up to 3 key terms formatted as "term: brief meaning in ${targetLangName}" separated by "; ", or None>`
    ].join('\n');

    const userPrompt = [
      `Source (${normSource}):`,
      `"""\n${text.trim().slice(0, 2000)}\n"""`,
      `Write [SUMMARY], [BREAKDOWN], and [TERMS] strictly in ${targetLangName}.`
    ].join('\n');

    return {
      mode: 'sentence',
      lengthPreset: 'standard',
      systemPrompt,
      userPrompt,
      maxTokens: 320,
      maxChars: 1300
    };
  }

  function stripExampleTranslation(exampleText) {
    let s = (exampleText || '').trim();
    if (!s) return '';
    if (s.includes('—')) {
      s = s.split('—')[0].trim();
    } else if (/\s+[-–]\s+/.test(s)) {
      s = s.split(/\s+[-–]\s+/)[0].trim();
    }
    return s;
  }

  function parseStructuredLookup(rawText, mode) {
    const raw = (rawText || '').trim();
    if (!raw) {
      return { structured: false, sections: {}, raw: '' };
    }

    // Normalize minor model drift like "**[READING]**" or "READING:"
    const normalized = raw
      .replace(/\*{1,2}\[(READING|POS|MEANING|OTHER|EXAMPLE|SUMMARY|BREAKDOWN|TERMS)\]\*{1,2}/gi, '[$1]')
      .replace(/^\s*(READING|POS|MEANING|OTHER|EXAMPLE|SUMMARY|BREAKDOWN|TERMS)\s*:\s*/gim, '[$1] ');

    const tagRegex = /\[(READING|POS|MEANING|OTHER|EXAMPLE|SUMMARY|BREAKDOWN|TERMS)\]/gi;
    const matches = [];
    let m;
    while ((m = tagRegex.exec(normalized)) !== null) {
      matches.push({ tag: m[1].toUpperCase(), index: m.index, end: m.index + m[0].length });
    }

    if (matches.length === 0) {
      return { structured: false, sections: {}, raw };
    }

    const sections = {};
    for (let i = 0; i < matches.length; i++) {
      const cur = matches[i];
      const nextStart = i + 1 < matches.length ? matches[i + 1].index : normalized.length;
      let body = normalized.slice(cur.end, nextStart).trim().replace(/^[:：\-\s]+(?=\S)/, (p) => (cur.tag === 'BREAKDOWN' ? p : ''));
      if (cur.tag === 'EXAMPLE') {
        body = stripExampleTranslation(body);
      }
      sections[cur.tag] = body;
    }

    const hasExpected = mode === 'word'
      ? (sections.MEANING !== undefined || sections.READING !== undefined || sections.POS !== undefined)
      : (sections.SUMMARY !== undefined || sections.BREAKDOWN !== undefined || sections.TERMS !== undefined);

    return {
      structured: hasExpected,
      sections,
      raw
    };
  }

  function enforceVerifiedReading(rawText, verifiedReading) {
    const cleanReading = (verifiedReading || '').trim();
    const raw = (rawText || '').trim();
    if (!cleanReading || !raw) return rawText;

    if (/(\*{0,2}\[READING\]\*{0,2}|^\s*READING\s*:)/im.test(raw)) {
      return raw.replace(
        /^(\s*(?:\*{0,2}\[READING\]\*{0,2}|READING\s*:))[^\r\n]*/im,
        `[READING] ${cleanReading}`
      );
    }
    return `[READING] ${cleanReading}\n${raw}`;
  }

  const exported = {
    TARGET_LANG_NAMES,
    getTargetLangName,
    detectHeuristicSourceLang,
    countWordSegments,
    classifyLookupMode,
    getReadingInstruction,
    stripExampleTranslation,
    enforceVerifiedReading,
    buildQuickLookupSpec,
    parseStructuredLookup
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  } else {
    root.QuickLookupUtils = exported;
  }
})(typeof self !== 'undefined' ? self : globalThis);
