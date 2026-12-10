/* ==========================================================================
   VOCAB PRACTICE STUDIO (BƯỚC 02: GÕ LẠI TỪ & ĐIỀN KHUYẾT VÀO CÂU)
   Self-contained module for Miss Nguyet's VSTEP Writing Practice (B1 & B2)
   ========================================================================== */

(function () {
  'use strict';

  const STORAGE_PREFIX = 'vstep_vocab_practice_v1_';

  const IRREGULAR_FORMS = {
    be: ['be', 'am', 'is', 'are', 'was', 'were', 'been', 'being'],
    have: ['have', 'has', 'had', 'having'],
    do: ['do', 'does', 'did', 'done', 'doing'],
    go: ['go', 'goes', 'went', 'gone', 'going'],
    eat: ['eat', 'eats', 'ate', 'eaten', 'eating'],
    overeat: ['overeat', 'overeats', 'overate', 'overeaten', 'overeating'],
    drink: ['drink', 'drinks', 'drank', 'drunk', 'drinking'],
    take: ['take', 'takes', 'took', 'taken', 'taking'],
    make: ['make', 'makes', 'made', 'making'],
    find: ['find', 'finds', 'found', 'finding'],
    feel: ['feel', 'feels', 'felt', 'feeling'],
    become: ['become', 'becomes', 'became', 'becoming'],
    rise: ['rise', 'rises', 'rose', 'risen', 'rising'],
    grow: ['grow', 'grows', 'grew', 'grown', 'growing'],
    fall: ['fall', 'falls', 'fell', 'fallen', 'falling'],
    lead: ['lead', 'leads', 'led', 'leading'],
    build: ['build', 'builds', 'built', 'building'],
    spend: ['spend', 'spends', 'spent', 'spending'],
    keep: ['keep', 'keeps', 'kept', 'keeping'],
    choose: ['choose', 'chooses', 'chose', 'chosen', 'choosing'],
    give: ['give', 'gives', 'gave', 'given', 'giving'],
    get: ['get', 'gets', 'got', 'gotten', 'getting'],
    drive: ['drive', 'drives', 'drove', 'driven', 'driving'],
    bring: ['bring', 'brings', 'brought', 'bringing'],
    buy: ['buy', 'buys', 'bought', 'buying'],
    teach: ['teach', 'teaches', 'taught', 'teaching'],
    think: ['think', 'thinks', 'thought', 'thinking'],
    seek: ['seek', 'seeks', 'sought', 'seeking'],
    know: ['know', 'knows', 'knew', 'known', 'knowing'],
    see: ['see', 'sees', 'saw', 'seen', 'seeing'],
    write: ['write', 'writes', 'wrote', 'written', 'writing'],
    speak: ['speak', 'speaks', 'spoke', 'spoken', 'speaking'],
    break: ['break', 'breaks', 'broke', 'broken', 'breaking'],
    leave: ['leave', 'leaves', 'left', 'leaving'],
    lose: ['lose', 'loses', 'lost', 'losing'],
    meet: ['meet', 'meets', 'met', 'meeting'],
    pay: ['pay', 'pays', 'paid', 'paying'],
    read: ['read', 'reads', 'reading'],
    run: ['run', 'runs', 'ran', 'running'],
    set: ['set', 'sets', 'setting'],
    sit: ['sit', 'sits', 'sat', 'sitting'],
    sleep: ['sleep', 'sleeps', 'slept', 'sleeping'],
    stand: ['stand', 'stands', 'stood', 'standing'],
    understand: ['understand', 'understands', 'understood', 'understanding'],
    cut: ['cut', 'cuts', 'cutting'],
    put: ['put', 'puts', 'putting'],
    hold: ['hold', 'holds', 'held', 'holding']
  };

  const SPELLING_EQUIV = [
    ['prioritize', 'prioritise'],
    ['stabilize', 'stabilise'],
    ['organize', 'organise'],
    ['modernize', 'modernise'],
    ['recognize', 'recognise'],
    ['realize', 'realise'],
    ['minimize', 'minimise'],
    ['maximize', 'maximise'],
    ['emphasize', 'emphasise'],
    ['analyze', 'analyse'],
    ['criticize', 'criticise'],
    ['socialize', 'socialise'],
    ['utilize', 'utilise'],
    ['stigmatize', 'stigmatise'],
    ['pressurize', 'pressurise'],
    ['program', 'programme'],
    ['programs', 'programmes'],
    ['behavior', 'behaviour'],
    ['behavioral', 'behavioural'],
    ['center', 'centre'],
    ['labor', 'labour'],
    ['color', 'colour'],
    ['favor', 'favour'],
    ['neighbor', 'neighbour'],
    ['fiber', 'fibre'],
    ['traveling', 'travelling'],
    ['traveled', 'travelled'],
    ['counseling', 'counselling'],
    ['modeling', 'modelling'],
    ['benefited', 'benefitted'],
    ['fulfillment', 'fulfilment']
  ];

  // Runtime state (reset when switching topic)
  let state = {
    topicKey: '',
    siteLevel: 'B2',
    mode: 'study', // 'study' | 'typing' | 'cloze'
    typeFilter: 'all', // 'all' | 'single' | 'collocation'
    typingView: 'focus', // 'focus' | 'list'
    onlyWrong: false,
    showWordBank: false,
    focusIndex: 0,
    focusHintLevel: 0,
    focusFlashActive: false,
    focusFlashTimer: null,
    focusFeedback: null, // { ok, typed, expected, note }
    listInputs: {},
    listStatus: {}, // id -> 'correct' | 'wrong'
    clozeInputs: {},
    clozeStatus: {}, // id -> 'correct' | 'wrong' | 'base_only'
    clozeHintLevel: {}, // id -> number
    activeClozeId: null,
    allItems: [],
    clozeItems: [],
    savedProgress: {
      typingMastered: {}, // id -> true
      typingWrong: {},    // id -> true
      clozeMastered: {},  // id -> true
      clozeWrong: {}      // id -> true
    }
  };

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function normalizeText(str) {
    let s = String(str || '')
      .toLowerCase()
      .replace(/[’‘`]/g, "'")
      .replace(/[“”]/g, '"')
      .replace(/[–—]/g, '-')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/^[.,;:!?\s]+|[.,;:!?\s]+$/g, '');
    // Normalize US/UK equivalents to canonical form for fair checking
    SPELLING_EQUIV.forEach(([us, uk]) => {
      const re = new RegExp('\\b' + uk + '\\b', 'g');
      s = s.replace(re, us);
    });
    return s;
  }

  function stripParensAndExtractNote(raw) {
    const str = String(raw || '').trim();
    const notes = [];
    const cleaned = str.replace(/\(([^)]+)\)/g, (_, inner) => {
      notes.push(inner.trim());
      return '';
    }).replace(/\s+/g, ' ').trim();
    return { cleaned: cleaned || str, note: notes.join('; ') };
  }

  /**
   * Expand slash-separated variants cleanly:
   * - "follow / adopt a balanced diet" -> ["follow a balanced diet", "adopt a balanced diet"]
   * - "gain weight easily / rapidly" -> ["gain weight easily", "gain weight rapidly"]
   * - "unstable income / financial hardship" -> ["unstable income", "financial hardship"]
   * - "unhealthy / unbalanced diet" -> ["unhealthy diet", "unbalanced diet"]
   */
  function expandTargetVariants(raw) {
    const { cleaned, note } = stripParensAndExtractNote(raw);
    const variants = new Set();

    function addVar(v) {
      const t = String(v || '').replace(/\s+/g, ' ').trim();
      if (t) variants.add(t);
    }

    if (cleaned.includes('/')) {
      const parts = cleaned.split('/').map(p => p.trim()).filter(Boolean);
      if (parts.length === 2) {
        const leftWords = parts[0].split(/\s+/);
        const rightWords = parts[1].split(/\s+/);

        if (leftWords.length === 1 && rightWords.length > 1) {
          // e.g. "follow / adopt a balanced diet" or "unhealthy / unbalanced diet"
          const rest = rightWords.slice(1).join(' ');
          addVar(leftWords[0] + ' ' + rest);
          addVar(parts[1]);
        } else if (rightWords.length === 1 && leftWords.length > 1) {
          // e.g. "gain weight easily / rapidly" or "fewer family responsibilities / obligations"
          const prefix = leftWords.slice(0, -1).join(' ');
          addVar(parts[0]);
          addVar(prefix + ' ' + rightWords[0]);
        } else {
          // e.g. "unstable income / financial hardship"
          addVar(parts[0]);
          addVar(parts[1]);
        }
      } else {
        parts.forEach(addVar);
      }
      addVar(cleaned);
    } else {
      addVar(cleaned);
    }

    if (raw.trim() !== cleaned) {
      addVar(raw.trim());
    }

    const list = Array.from(variants);
    return {
      primary: list[0] || cleaned,
      variants: list,
      note
    };
  }

  function buildWordInflectionPattern(word) {
    const w = word.toLowerCase();
    if (IRREGULAR_FORMS[w]) {
      return '(?:' + IRREGULAR_FORMS[w].map(escapeRegex).join('|') + ')';
    }
    const forms = new Set([w]);
    forms.add(w + 's');
    forms.add(w + 'es');
    forms.add(w + 'ed');
    forms.add(w + 'ing');
    if (w.endsWith('e') && w.length > 2) {
      const stem = w.slice(0, -1);
      forms.add(stem + 'ed');
      forms.add(stem + 'ing');
      forms.add(stem + 'es');
    }
    if (w.endsWith('y') && w.length > 2 && !/[aeiou]y$/.test(w)) {
      const stem = w.slice(0, -1);
      forms.add(stem + 'ies');
      forms.add(stem + 'ied');
      forms.add(stem + 'ying');
    }
    if (/[^aeiou][aeiou][bdfgklmnprtvz]$/.test(w) && w.length >= 3) {
      const last = w[w.length - 1];
      forms.add(w + last + 'ed');
      forms.add(w + last + 'ing');
    }
    // UK/US equivalent forms
    SPELLING_EQUIV.forEach(([us, uk]) => {
      if (w === us) forms.add(uk);
      if (w === uk) forms.add(us);
    });
    return '(?:' + Array.from(forms).sort((a, b) => b.length - a.length).map(escapeRegex).join('|') + ')';
  }

  function matchPhraseInSentence(sentence, variant) {
    if (!sentence || !variant) return null;
    const cleanVar = variant.trim();
    if (!cleanVar) return null;

    // 1. Exact case-insensitive boundary match first
    try {
      const exactRe = new RegExp('(?<![A-Za-z])' + escapeRegex(cleanVar) + '(?![A-Za-z])', 'i');
      const m = sentence.match(exactRe);
      if (m) return { index: m.index, text: m[0] };
    } catch (e) {
      // Fallback for older browsers without lookbehind
      const exactRe = new RegExp('\\b' + escapeRegex(cleanVar) + '\\b', 'i');
      const m = sentence.match(exactRe);
      if (m) return { index: m.index, text: m[0] };
    }

    // 2. Inflection & placeholder tolerant match
    const tokens = cleanVar.split(/\s+/);
    const regexTokens = tokens.map((tok, idx) => {
      const low = tok.toLowerCase();
      if (low === '...' || low === '…') {
        return '[A-Za-z0-9\\s,\'-]{1,36}';
      }
      if (low === "one's" || low === "one’s") {
        return "(?:my|your|his|her|its|our|their|[A-Za-z]+'s)";
      }
      if (low === 'somebody' || low === 'sb' || low === 'someone') {
        return '[A-Za-z]+(?:\\s+[A-Za-z]+)?';
      }
      if (low === 'something' || low === 'sth') {
        return '[A-Za-z]+(?:\\s+[A-Za-z]+)?';
      }
      // Allow inflection on single word, first word (verb), or last word (noun)
      if (/^[a-zA-Z]+$/.test(tok) && (tokens.length === 1 || idx === 0 || idx === tokens.length - 1)) {
        return buildWordInflectionPattern(tok);
      }
      return escapeRegex(tok);
    });

    try {
      const flexPattern = regexTokens.join('\\s+');
      const flexRe = new RegExp('\\b' + flexPattern + '\\b', 'i');
      const m = sentence.match(flexRe);
      if (m) return { index: m.index, text: m[0] };
    } catch (e) {}

    return null;
  }

  function extractClozeItem(item) {
    const sent = (item.example_en || '').trim();
    if (!sent || sent.length < 18) return null;

    // Try variants sorted longest-first
    const sortedVars = [...item.variants].sort((a, b) => b.length - a.length);
    for (let i = 0; i < sortedVars.length; i++) {
      const v = sortedVars[i];
      if (!v || v.includes('...')) continue;
      const match = matchPhraseInSentence(sent, v);
      if (match && match.text) {
        // Avoid blanking almost the entire sentence
        if (match.text.length > sent.length * 0.7) continue;
        const before = sent.slice(0, match.index);
        const after = sent.slice(match.index + match.text.length);
        const needsInflectionNote = normalizeText(match.text) !== normalizeText(item.primary);
        return {
          id: item.id,
          kind: item.kind,
          pos: item.pos,
          ipa: item.ipa,
          vi: item.vi,
          baseDisplay: item.primary,
          variants: item.variants,
          note: item.note,
          sentence: sent,
          example_vi: item.example_vi || '',
          before,
          after,
          answer: match.text,
          needsInflectionNote
        };
      }
    }
    return null;
  }

  function getStudentStorageKey(catId, topicId, siteLevel) {
    const student = (sessionStorage.getItem('current_user_name') || 'guest').trim().toLowerCase().replace(/\s+/g, '_');
    return `${STORAGE_PREFIX}${student}_${catId}_${topicId}_${siteLevel}`;
  }

  function loadProgress(key) {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          typingMastered: parsed.typingMastered || {},
          typingWrong: parsed.typingWrong || {},
          clozeMastered: parsed.clozeMastered || {},
          clozeWrong: parsed.clozeWrong || {}
        };
      }
    } catch (e) {}
    return { typingMastered: {}, typingWrong: {}, clozeMastered: {}, clozeWrong: {} };
  }

  function saveProgress() {
    if (!state.topicKey) return;
    try {
      localStorage.setItem(state.topicKey, JSON.stringify(state.savedProgress));
    } catch (e) {}
  }

  function collectTopicItems(topic, siteLevel) {
    const items = [];
    const seen = new Set();
    if (!topic || !topic.details) return items;

    const vData = topic.details.vocab_step;
    const filterByLevel = (item) => {
      if (!item) return false;
      const lvl = (item.level || '').toUpperCase().trim();
      if (!lvl) return true;
      if (siteLevel === 'B1') return lvl.includes('B1') || lvl === 'ALL';
      return lvl.includes('B2') || lvl === 'ALL';
    };

    const pushItem = (rawEn, vi, kind, pos, ipa, exEn, exVi, idxSeed) => {
      if (!rawEn || !vi) return;
      const parsed = expandTargetVariants(rawEn);
      const normKey = kind + ':' + normalizeText(parsed.primary);
      if (seen.has(normKey)) return;
      seen.add(normKey);
      items.push({
        id: `${kind}_${idxSeed}_${normalizeText(parsed.primary).replace(/[^a-z0-9]+/g, '_').slice(0, 28)}`,
        rawEn: String(rawEn).trim(),
        primary: parsed.primary,
        variants: parsed.variants,
        note: parsed.note,
        vi: String(vi).trim(),
        kind, // 'single' | 'collocation'
        pos: pos || '',
        ipa: ipa || '',
        example_en: (exEn || '').trim(),
        example_vi: (exVi || '').trim()
      });
    };

    if (vData && (vData.single_words || vData.collocation_groups || vData.collocations)) {
      const rawSingle = vData.single_words || [];
      let rawGroups = vData.collocation_groups || [];
      if (rawGroups.length === 0 && Array.isArray(vData.collocations) && vData.collocations.length > 0) {
        rawGroups = [{ items: vData.collocations }];
      }

      const hasLevelSingle = rawSingle.some(filterByLevel);
      let hasLevelCol = false;
      rawGroups.forEach(g => {
        if ((g.items || g.collocations || g.cards || []).some(filterByLevel)) hasLevelCol = true;
      });
      const effectiveSingleFilter = hasLevelSingle ? filterByLevel : () => true;
      const effectiveColsFilter = hasLevelCol ? filterByLevel : () => true;

      rawSingle.filter(effectiveSingleFilter).forEach((w, idx) => {
        pushItem(w.word || w.en, w.vi || w.meaning, 'single', w.pos, w.ipa, w.example_en || w.example, w.example_vi, idx);
      });

      let cIdx = 0;
      rawGroups.forEach(g => {
        (g.items || g.collocations || g.cards || []).filter(effectiveColsFilter).forEach(c => {
          pushItem(c.en || c.phrase, c.vi, 'collocation', c.type, '', c.example_en || c.example, c.example_vi, cIdx++);
        });
      });
    } else if (vData && Array.isArray(vData.categories)) {
      let idx = 0;
      vData.categories.forEach(cat => {
        (cat.words || []).forEach(w => {
          const en = w.en || w.word || '';
          const kind = en.trim().includes(' ') ? 'collocation' : 'single';
          pushItem(en, w.vi, kind, w.pos, w.ipa, w.example_en || w.example, w.example_vi, idx++);
        });
      });
    } else if (Array.isArray(topic.details.vocab)) {
      topic.details.vocab.forEach((v, idx) => {
        const en = v.en || '';
        const kind = en.trim().includes(' ') ? 'collocation' : 'single';
        pushItem(en, v.vi, kind, '', '', '', '', idx);
      });
    }

    return items;
  }

  function getFilteredItems(list, modeKind) {
    let arr = list.filter(it => {
      if (state.typeFilter === 'single') return it.kind === 'single';
      if (state.typeFilter === 'collocation') return it.kind === 'collocation';
      return true;
    });
    if (state.onlyWrong) {
      const wrongMap = modeKind === 'typing' ? state.savedProgress.typingWrong : state.savedProgress.clozeWrong;
      const masteredMap = modeKind === 'typing' ? state.savedProgress.typingMastered : state.savedProgress.clozeMastered;
      const onlyW = arr.filter(it => wrongMap[it.id] && !masteredMap[it.id]);
      if (onlyW.length > 0) arr = onlyW;
    }
    return arr;
  }

  function buildMaskedHint(answer, revealCount) {
    const words = answer.split(/\s+/);
    return words.map(w => {
      if (w.length <= 2) return w[0] + '_'.repeat(Math.max(0, w.length - 1));
      const show = Math.min(w.length - 1, Math.max(1, revealCount));
      let out = '';
      for (let i = 0; i < w.length; i++) {
        if (!/[A-Za-z]/.test(w[i])) {
          out += w[i];
        } else if (i < show) {
          out += w[i];
        } else {
          out += '_';
        }
      }
      return out;
    }).join('   ');
  }

  function checkTypingAnswer(typed, item) {
    const normTyped = normalizeText(typed);
    if (!normTyped) return false;
    return item.variants.some(v => normalizeText(v) === normTyped);
  }

  function checkClozeAnswer(typed, cItem) {
    const normTyped = normalizeText(typed);
    if (!normTyped) return 'empty';
    if (normTyped === normalizeText(cItem.answer)) return 'correct';
    // Check if matches any other variant if uninflected
    if (!cItem.needsInflectionNote && cItem.variants.some(v => normalizeText(v) === normTyped)) {
      return 'correct';
    }
    // Check if student wrote base form when sentence requires conjugated/plural form
    if (cItem.variants.some(v => normalizeText(v) === normTyped)) {
      return 'base_only';
    }
    return 'wrong';
  }

  function speakText(text) {
    if (!text || typeof window === 'undefined' || !window.speechSynthesis) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'en-US';
      utter.rate = 0.92;
      window.speechSynthesis.speak(utter);
    } catch (e) {}
  }

  function blockPasteHandler(e) {
    e.preventDefault();
    if (typeof showToast === 'function') {
      showToast('⌨️ Hãy tự gõ tay để ghi nhớ mặt chữ thật lâu nhé!', 'warning');
    }
    return false;
  }

  function getProgressStats(modeKind) {
    const list = modeKind === 'typing' ? state.allItems : state.clozeItems;
    const masteredMap = modeKind === 'typing' ? state.savedProgress.typingMastered : state.savedProgress.clozeMastered;
    const total = list.length;
    let done = 0;
    list.forEach(it => { if (masteredMap[it.id]) done++; });
    return { done, total, pct: total > 0 ? Math.round((done / total) * 100) : 0 };
  }

  function updateModeBarBadges() {
    const bar = document.getElementById('vp-mode-switcher');
    if (!bar) return;
    const tStats = getProgressStats('typing');
    const cStats = getProgressStats('cloze');

    bar.innerHTML = `
      <button type="button" class="vp-mode-tab ${state.mode === 'study' ? 'is-active' : ''}" onclick="window.VocabPractice.setMode('study')">
        <span>📚 Bảng từ vựng</span>
        <span class="vp-mode-badge">${state.allItems.length} mục</span>
      </button>
      <button type="button" class="vp-mode-tab ${state.mode === 'typing' ? 'is-active' : ''}" onclick="window.VocabPractice.setMode('typing')">
        <span>⌨️ Gõ lại từ để nhớ</span>
        <span class="vp-mode-badge ${tStats.total > 0 && tStats.done === tStats.total ? 'is-done' : ''}">${tStats.done}/${tStats.total}</span>
      </button>
      <button type="button" class="vp-mode-tab ${state.mode === 'cloze' ? 'is-active' : ''}" onclick="window.VocabPractice.setMode('cloze')">
        <span>🧩 Điền khuyết vào câu</span>
        <span class="vp-mode-badge ${cStats.total > 0 && cStats.done === cStats.total ? 'is-done' : ''}">${cStats.done}/${cStats.total}</span>
      </button>
    `;
  }

  function renderToolbar(modeKind, filteredList) {
    const allList = modeKind === 'typing' ? state.allItems : state.clozeItems;
    const singleCnt = allList.filter(i => i.kind === 'single').length;
    const colCnt = allList.filter(i => i.kind === 'collocation').length;
    const masteredMap = modeKind === 'typing' ? state.savedProgress.typingMastered : state.savedProgress.clozeMastered;
    const wrongMap = modeKind === 'typing' ? state.savedProgress.typingWrong : state.savedProgress.clozeWrong;

    const doneInFilter = filteredList.filter(i => masteredMap[i.id]).length;
    const totalInFilter = filteredList.length;
    const pct = totalInFilter > 0 ? Math.round((doneInFilter / totalInFilter) * 100) : 0;
    const wrongCount = allList.filter(i => wrongMap[i.id] && !masteredMap[i.id]).length;

    const modeExtraRight = modeKind === 'typing'
      ? `
        <div class="vp-filter-group">
          <button type="button" class="vp-pill ${state.typingView === 'focus' ? 'is-active' : ''}" onclick="window.VocabPractice.setTypingView('focus')">🎯 Từng thẻ</button>
          <button type="button" class="vp-pill ${state.typingView === 'list' ? 'is-active' : ''}" onclick="window.VocabPractice.setTypingView('list')">📋 Danh sách</button>
        </div>
      `
      : `
        <div class="vp-filter-group">
          <button type="button" class="vp-pill ${state.showWordBank ? 'is-toggle-on' : ''}" onclick="window.VocabPractice.toggleWordBank()">
            📦 ${state.showWordBank ? 'Ẩn khung từ gợi ý' : 'Bật khung từ gợi ý'}
          </button>
        </div>
      `;

    return `
      <div class="vp-toolbar">
        <div class="vp-toolbar-row">
          <div class="vp-filter-group">
            <button type="button" class="vp-pill ${state.typeFilter === 'all' ? 'is-active' : ''}" onclick="window.VocabPractice.setTypeFilter('all')">🌟 Tất cả (${allList.length})</button>
            ${singleCnt > 0 ? `<button type="button" class="vp-pill ${state.typeFilter === 'single' ? 'is-active' : ''}" onclick="window.VocabPractice.setTypeFilter('single')">🔤 Từ đơn (${singleCnt})</button>` : ''}
            ${colCnt > 0 ? `<button type="button" class="vp-pill ${state.typeFilter === 'collocation' ? 'is-active' : ''}" onclick="window.VocabPractice.setTypeFilter('collocation')">🔗 Collocations (${colCnt})</button>` : ''}
          </div>
          ${modeExtraRight}
        </div>
        <div class="vp-toolbar-row">
          <div class="vp-progress-wrap">
            <div class="vp-progress-bar-bg">
              <div class="vp-progress-bar-fill" style="width: ${pct}%"></div>
            </div>
            <span class="vp-progress-label">${doneInFilter}/${totalInFilter} đã nhớ (${pct}%)</span>
          </div>
          <div class="vp-filter-group">
            ${wrongCount > 0 ? `
              <button type="button" class="vp-pill ${state.onlyWrong ? 'is-active' : 'is-warn'}" onclick="window.VocabPractice.toggleOnlyWrong()">
                🔁 ${state.onlyWrong ? 'Đang ôn câu sai' : `Chỉ ôn câu sai (${wrongCount})`}
              </button>
            ` : ''}
            <button type="button" class="vp-pill" onclick="window.VocabPractice.resetMode('${modeKind}')">🔄 Làm lại</button>
          </div>
        </div>
      </div>
    `;
  }

  function renderTypingMode(stage) {
    const items = getFilteredItems(state.allItems, 'typing');
    if (items.length === 0) {
      stage.innerHTML = `<div class="empty-state" style="padding: 2.5rem; text-align: center;">Chưa có từ vựng nào cho bộ lọc này.</div>`;
      return;
    }

    const toolbarHtml = renderToolbar('typing', items);
    const masteredMap = state.savedProgress.typingMastered;
    const allDone = items.every(i => masteredMap[i.id]);

    const celebrationHtml = allDone ? `
      <div class="vp-celebration">
        <h3>🎉 Xuất sắc! Bạn đã gõ đúng toàn bộ ${items.length}/${items.length} từ/cụm từ!</h3>
        <p>Giờ hãy chuyển sang tab <strong>🧩 Điền khuyết vào câu</strong> để kiểm tra xem bạn đã dùng đúng từ trong ngữ cảnh chưa nhé.</p>
        <div style="display:flex; justify-content:center; gap:0.65rem; flex-wrap:wrap;">
          <button type="button" class="vp-btn vp-btn-success" onclick="window.VocabPractice.setMode('cloze')">🧩 Chuyển sang Điền khuyết vào câu →</button>
          <button type="button" class="vp-btn" onclick="window.VocabPractice.resetMode('typing')">🔄 Luyện gõ lại từ đầu</button>
        </div>
      </div>
    ` : '';

    if (state.typingView === 'list') {
      const cardsHtml = items.map((item, idx) => {
        const isMastered = !!masteredMap[item.id];
        const status = state.listStatus[item.id] || (isMastered ? 'correct' : '');
        const val = state.listInputs[item.id] !== undefined ? state.listInputs[item.id] : (isMastered ? item.primary : '');
        return `
          <div class="vp-list-item ${status === 'correct' ? 'is-correct' : (status === 'wrong' ? 'is-wrong' : '')}" id="vp-li-${item.id}">
            <div class="vp-list-top">
              <div class="vp-card-badges">
                <span class="vp-tag vp-tag-index">#${idx + 1}</span>
                <span class="vp-tag ${item.kind === 'single' ? 'vp-tag-single' : 'vp-tag-col'}">${item.kind === 'single' ? 'Từ đơn' : 'Collocation'}</span>
                ${item.pos ? `<span class="vp-tag vp-tag-pos">${escapeHtml(item.pos)}</span>` : ''}
              </div>
              <button type="button" class="vp-btn vp-btn-sm" onclick="window.VocabPractice.speak('${escapeHtml(item.primary).replace(/'/g, "\\'")}')" title="Nghe phát âm">🔊</button>
            </div>
            <div class="vp-list-vi">👉 ${escapeHtml(item.vi)} ${item.ipa ? `<span style="font-weight:400; font-size:0.82rem; color:var(--text-muted);">${escapeHtml(item.ipa)}</span>` : ''}</div>
            <div class="vp-list-input-wrap">
              <input type="text"
                class="vp-list-input"
                id="vp-list-inp-${item.id}"
                placeholder="Gõ từ/cụm tiếng Anh..."
                autocomplete="off" spellcheck="false"
                value="${escapeHtml(val)}"
                onpaste="return window.VocabPractice.blockPaste(event)"
                ondrop="return window.VocabPractice.blockPaste(event)"
                oninput="window.VocabPractice.onListInput('${item.id}', this.value)"
                onkeydown="if(event.key==='Enter'){ event.preventDefault(); window.VocabPractice.checkListOne('${item.id}'); }">
              <button type="button" class="vp-btn vp-btn-primary vp-btn-sm" onclick="window.VocabPractice.checkListOne('${item.id}')">✓</button>
            </div>
            <div class="vp-list-msg">
              ${status === 'correct'
                ? `<span style="color:#059669; font-weight:700;">✅ Chính xác: ${escapeHtml(item.rawEn)}</span>`
                : (status === 'wrong'
                  ? `<span style="color:#e11d48; font-weight:600;">❌ Chưa khớp. Gợi ý: <code style="letter-spacing:0.08em;">${escapeHtml(buildMaskedHint(item.primary, 2))}</code> — <a href="#" onclick="event.preventDefault(); window.VocabPractice.revealListOne('${item.id}')" style="color:var(--accent-primary); text-decoration:underline;">Xem đáp án</a></span>`
                  : `<span style="color:var(--text-muted);">Gõ rồi nhấn Enter hoặc nút ✓ để kiểm tra</span>`)}
            </div>
          </div>
        `;
      }).join('');

      stage.innerHTML = `
        ${toolbarHtml}
        ${celebrationHtml}
        <div class="vp-list-grid">${cardsHtml}</div>
        <div class="vp-summary-bar">
          <div style="font-size:0.9rem; color:var(--text-secondary);">💡 Mẹo: Tự gõ lại từng từ không nhìn bảng giúp não ghi nhớ chính tả nhanh gấp 3 lần.</div>
          <button type="button" class="vp-btn vp-btn-primary" onclick="window.VocabPractice.checkAllList()">✅ Kiểm tra toàn bộ danh sách</button>
        </div>
      `;
      return;
    }

    // Focus Card View
    if (state.focusIndex >= items.length) state.focusIndex = 0;
    if (state.focusIndex < 0) state.focusIndex = items.length - 1;
    const item = items[state.focusIndex];
    const isMastered = !!masteredMap[item.id];
    const fb = state.focusFeedback;
    const cardStateClass = fb ? (fb.ok ? 'is-correct' : 'is-wrong') : (isMastered ? 'is-correct' : '');

    stage.innerHTML = `
      ${toolbarHtml}
      ${celebrationHtml}
      <div class="vp-focus-card ${cardStateClass}">
        <div class="vp-card-meta-bar">
          <div class="vp-card-badges">
            <span class="vp-tag vp-tag-index">Thẻ ${state.focusIndex + 1} / ${items.length}</span>
            <span class="vp-tag ${item.kind === 'single' ? 'vp-tag-single' : 'vp-tag-col'}">${item.kind === 'single' ? '🔤 Từ đơn' : '🔗 Collocation'}</span>
            ${item.pos ? `<span class="vp-tag vp-tag-pos">${escapeHtml(item.pos)}</span>` : ''}
            ${isMastered ? `<span class="vp-tag vp-tag-mastered">✓ Đã thuộc</span>` : ''}
          </div>
          <div class="vp-filter-group">
            <button type="button" class="vp-btn vp-btn-sm" onclick="window.VocabPractice.speak('${escapeHtml(item.primary).replace(/'/g, "\\'")}')">🔊 Nghe phát âm</button>
            <button type="button" class="vp-btn vp-btn-sm" onclick="window.VocabPractice.flashAnswer()">👁️ Xem mẫu 3s</button>
          </div>
        </div>

        <div class="vp-prompt-box">
          <div class="vp-prompt-kicker">Gõ lại từ / cụm từ tiếng Anh tương ứng với nghĩa sau</div>
          <div class="vp-prompt-vi">${escapeHtml(item.vi)}</div>
          <div class="vp-prompt-sub">
            ${item.ipa ? `<span>Phiên âm: <strong>${escapeHtml(item.ipa)}</strong></span>` : ''}
            ${item.note ? `<span>Ghi chú: <em>(${escapeHtml(item.note)})</em></span>` : ''}
            <span>Số từ: <strong>${item.primary.split(/\s+/).length} từ</strong></span>
          </div>
          ${state.focusFlashActive ? `<div class="vp-flash-reveal">👀 ${escapeHtml(item.rawEn)}</div>` : ''}
          ${state.focusHintLevel > 0 ? `<div class="vp-hint-mask">💡 ${escapeHtml(buildMaskedHint(item.primary, state.focusHintLevel))}</div>` : ''}
        </div>

        <div class="vp-input-row">
          <input type="text"
            id="vp-focus-input"
            class="vp-text-input ${fb ? (fb.ok ? 'is-correct' : 'is-wrong') : ''}"
            placeholder="Nhập từ / cụm từ tiếng Anh rồi nhấn Enter..."
            autocomplete="off" spellcheck="false"
            value="${fb && fb.ok ? escapeHtml(fb.typed) : ''}"
            onpaste="return window.VocabPractice.blockPaste(event)"
            ondrop="return window.VocabPractice.blockPaste(event)"
            onkeydown="if(event.key==='Enter'){ event.preventDefault(); window.VocabPractice.handleFocusEnter(); }">
          <button type="button" class="vp-btn vp-btn-primary" onclick="window.VocabPractice.checkFocus()">
            ${fb && fb.ok ? 'Câu tiếp theo →' : 'Kiểm tra ↵'}
          </button>
        </div>

        <div class="vp-action-helpers">
          <div class="vp-filter-group">
            <button type="button" class="vp-btn vp-btn-sm" onclick="window.VocabPractice.moreFocusHint()">💡 Gợi ý thêm chữ</button>
            <button type="button" class="vp-btn vp-btn-sm" onclick="window.VocabPractice.revealFocusAnswer()">📖 Xem đáp án</button>
          </div>
          <span style="font-size:0.8rem; color:var(--text-muted);">⌨️ Nhấn <strong>Enter</strong> để kiểm tra / chuyển thẻ nhanh</span>
        </div>

        ${fb ? `
          <div class="vp-feedback-box ${fb.ok ? 'is-correct' : 'is-wrong'}">
            <div class="vp-feedback-title">
              ${fb.ok ? '✅ Chính xác tuyệt đối!' : '❌ Chưa chính xác — hãy gõ lại đúng chính tả để nhớ nhé!'}
            </div>
            <div>
              ${fb.ok
                ? `<strong>${escapeHtml(item.rawEn)}</strong> ${item.ipa ? `<span>(${escapeHtml(item.ipa)})</span>` : ''} — ${escapeHtml(item.vi)}`
                : `Bạn gõ: <strong style="color:#e11d48;">${escapeHtml(fb.typed || '(trống)')}</strong> · Đáp án chuẩn: <strong style="color:#059669;">${escapeHtml(item.rawEn)}</strong>`}
            </div>
            ${item.example_en ? `
              <div class="vp-feedback-example">
                <div><strong>VD:</strong> ${escapeHtml(item.example_en)}</div>
                ${item.example_vi ? `<div><em>(${escapeHtml(item.example_vi)})</em></div>` : ''}
              </div>
            ` : ''}
          </div>
        ` : ''}
      </div>

      <div class="vp-card-nav">
        <button type="button" class="vp-btn" onclick="window.VocabPractice.stepFocus(-1)">← Thẻ trước</button>
        <div style="font-size:0.86rem; color:var(--text-secondary); font-weight:600;">
          ${state.focusIndex + 1} / ${items.length}
        </div>
        <button type="button" class="vp-btn vp-btn-primary" onclick="window.VocabPractice.stepFocus(1)">Thẻ tiếp theo →</button>
      </div>
    `;

    setTimeout(() => {
      const inp = document.getElementById('vp-focus-input');
      if (inp && !(fb && fb.ok)) inp.focus();
    }, 30);
  }

  function renderClozeMode(stage) {
    const items = getFilteredItems(state.clozeItems, 'cloze');
    if (items.length === 0) {
      stage.innerHTML = `
        <div class="empty-state" style="padding: 2.5rem; text-align: center;">
          <p style="margin-bottom:0.75rem;">Chủ đề này chưa có đủ câu ví dụ song ngữ cho bộ lọc điền khuyết hiện tại.</p>
          <button type="button" class="vp-btn vp-btn-primary" onclick="window.VocabPractice.setMode('typing')">⌨️ Chuyển sang Gõ lại từ để nhớ</button>
        </div>
      `;
      return;
    }

    const toolbarHtml = renderToolbar('cloze', items);
    const masteredMap = state.savedProgress.clozeMastered;
    const doneCnt = items.filter(i => masteredMap[i.id]).length;
    const allDone = doneCnt === items.length;

    const celebrationHtml = allDone ? `
      <div class="vp-celebration">
        <h3>🏆 Tuyệt vời! Bạn đã điền đúng 100% (${items.length}/${items.length} câu)!</h3>
        <p>Bạn đã nắm chắc cả mặt chữ lẫn ngữ cảnh sử dụng từ vựng của chủ đề này. Sẵn sàng sang Bước 3 rồi!</p>
        <div style="display:flex; justify-content:center; gap:0.65rem; flex-wrap:wrap;">
          <button type="button" class="vp-btn vp-btn-success" onclick="if(typeof switchStep==='function') switchStep('trans')">🚀 Sang Bước 03: Tập diễn đạt ý tưởng →</button>
          <button type="button" class="vp-btn" onclick="window.VocabPractice.resetMode('cloze')">🔄 Làm lại bài điền khuyết</button>
        </div>
      </div>
    ` : '';

    // Optional Word Bank (shuffled deterministically per topic)
    let wordBankHtml = '';
    if (state.showWordBank) {
      const bank = [...items].sort((a, b) => a.answer.localeCompare(b.answer));
      wordBankHtml = `
        <div class="vp-wordbank">
          <div class="vp-wordbank-title">📦 Khung từ gợi ý (Bấm vào 1 cụm từ để điền nhanh vào ô trống đang chọn, hoặc nhìn để tự gõ):</div>
          <div class="vp-wordbank-chips">
            ${bank.map(b => `
              <button type="button" class="vp-wb-chip ${masteredMap[b.id] ? 'is-used' : ''}" onclick="window.VocabPractice.fillFromWordBank('${escapeHtml(b.answer).replace(/'/g, "\\'")}')">
                ${escapeHtml(b.answer)}
              </button>
            `).join('')}
          </div>
        </div>
      `;
    }

    const cardsHtml = items.map((c, idx) => {
      const isMastered = !!masteredMap[c.id];
      const st = state.clozeStatus[c.id] || (isMastered ? 'correct' : '');
      const val = state.clozeInputs[c.id] !== undefined ? state.clozeInputs[c.id] : (isMastered ? c.answer : '');
      const hintLvl = state.clozeHintLevel[c.id] || 0;
      const inputWidth = Math.min(340, Math.max(135, c.answer.length * 10 + 36));

      return `
        <div class="vp-cloze-card ${st === 'correct' ? 'is-correct' : (st === 'wrong' || st === 'base_only' ? 'is-wrong' : '')}" id="vp-cl-${c.id}">
          <div class="vp-card-badges" style="justify-content: space-between; width: 100%;">
            <div class="vp-card-badges">
              <span class="vp-tag vp-tag-index">Câu ${idx + 1} / ${items.length}</span>
              <span class="vp-tag ${c.kind === 'single' ? 'vp-tag-single' : 'vp-tag-col'}">${c.kind === 'single' ? '🔤 Từ đơn' : '🔗 Collocation'}</span>
              ${c.pos ? `<span class="vp-tag vp-tag-pos">${escapeHtml(c.pos)}</span>` : ''}
              ${c.needsInflectionNote ? `<span class="vp-tag" style="background:rgba(245,158,11,0.14); color:#d97706;">Lưu ý chia thì / số nhiều</span>` : ''}
              ${isMastered ? `<span class="vp-tag vp-tag-mastered">✓ Đúng</span>` : ''}
            </div>
            <button type="button" class="vp-btn vp-btn-sm" onclick="window.VocabPractice.speak('${escapeHtml(c.sentence).replace(/'/g, "\\'")}')" title="Nghe cả câu ví dụ">🔊 Nghe câu</button>
          </div>

          <div class="vp-cloze-sentence">
            ${escapeHtml(c.before)}<input type="text"
              id="vp-cl-inp-${c.id}"
              class="vp-cloze-input ${st === 'correct' ? 'is-correct' : (st === 'wrong' || st === 'base_only' ? 'is-wrong' : '')}"
              style="width: ${inputWidth}px;"
              placeholder="điền từ..."
              autocomplete="off" spellcheck="false"
              value="${escapeHtml(val)}"
              onfocus="window.VocabPractice.setActiveCloze('${c.id}')"
              onpaste="return window.VocabPractice.blockPaste(event)"
              ondrop="return window.VocabPractice.blockPaste(event)"
              oninput="window.VocabPractice.onClozeInput('${c.id}', this.value)"
              onkeydown="if(event.key==='Enter'){ event.preventDefault(); window.VocabPractice.checkClozeOne('${c.id}', ${idx}); }">${escapeHtml(c.after)}
          </div>

          <div class="vp-cloze-meta">
            ${c.example_vi ? `<div><strong>🇻🇳 Nghĩa câu:</strong> ${escapeHtml(c.example_vi)}</div>` : ''}
            <div><strong>🎯 Gợi ý từ cần điền:</strong> <span style="color:var(--accent-primary); font-weight:700;">${escapeHtml(c.vi)}</span>${c.ipa ? ` <span>(${escapeHtml(c.ipa)})</span>` : ''}</div>
            ${hintLvl > 0 ? `<div style="color:#d97706; font-weight:700; font-family:monospace; letter-spacing:0.1em;">💡 Gợi ý chữ cái: ${escapeHtml(buildMaskedHint(c.answer, hintLvl))}</div>` : ''}
          </div>

          <div class="vp-cloze-actions">
            <div class="vp-filter-group">
              <button type="button" class="vp-btn vp-btn-primary vp-btn-sm" onclick="window.VocabPractice.checkClozeOne('${c.id}', ${idx})">✓ Kiểm tra</button>
              <button type="button" class="vp-btn vp-btn-sm" onclick="window.VocabPractice.moreClozeHint('${c.id}')">💡 Gợi ý chữ</button>
              <button type="button" class="vp-btn vp-btn-sm" onclick="window.VocabPractice.revealClozeOne('${c.id}')">📖 Xem đáp án</button>
            </div>
            <div style="font-size:0.84rem; font-weight:600;">
              ${st === 'correct'
                ? `<span style="color:#059669;">✅ Chính xác: <strong>${escapeHtml(c.answer)}</strong></span>`
                : (st === 'base_only'
                  ? `<span style="color:#d97706;">⚠️ Đúng từ gốc rồi, nhớ chia đúng thì / số nhiều cho khớp câu nhé!</span>`
                  : (st === 'wrong'
                    ? `<span style="color:#e11d48;">❌ Chưa đúng, hãy thử lại hoặc bấm Gợi ý chữ!</span>`
                    : ''))}
            </div>
          </div>
        </div>
      `;
    }).join('');

    stage.innerHTML = `
      ${toolbarHtml}
      ${celebrationHtml}
      ${wordBankHtml}
      <div class="vp-cloze-list">${cardsHtml}</div>
      <div class="vp-summary-bar">
        <div>
          <div style="font-weight:700; font-size:0.98rem; color:var(--text-primary);">Kết quả hiện tại: ${doneCnt} / ${items.length} câu chính xác (${Math.round((doneCnt / items.length) * 100)}%)</div>
          <div style="font-size:0.83rem; color:var(--text-secondary);">Nhấn Enter ở mỗi ô trống để chấm ngay, hoặc bấm Chấm toàn bộ bài ở bên phải.</div>
        </div>
        <button type="button" class="vp-btn vp-btn-primary" onclick="window.VocabPractice.checkAllCloze()">✅ Chấm toàn bộ bài điền khuyết</button>
      </div>
    `;
  }

  function renderStage() {
    const studyPane = document.getElementById('vp-study-pane');
    const stage = document.getElementById('vp-practice-stage');
    if (!studyPane || !stage) return;

    updateModeBarBadges();

    if (state.mode === 'study') {
      studyPane.style.display = '';
      stage.style.display = 'none';
      stage.innerHTML = '';
      return;
    }

    studyPane.style.display = 'none';
    stage.style.display = 'block';

    if (state.mode === 'typing') {
      renderTypingMode(stage);
    } else if (state.mode === 'cloze') {
      renderClozeMode(stage);
    }
  }

  // =========================================================================
  // PUBLIC API
  // =========================================================================
  const VocabPractice = {
    mount(container, topic, siteLevel) {
      if (!container || !topic || !topic.details) return;

      const catId = (typeof currentCategory !== 'undefined' && currentCategory && currentCategory.id) ? currentCategory.id : 0;
      const newKey = getStudentStorageKey(catId, topic.id, siteLevel || 'B2');

      const allItems = collectTopicItems(topic, siteLevel || 'B2');
      if (allItems.length === 0) return;

      const clozeItems = [];
      allItems.forEach(it => {
        const c = extractClozeItem(it);
        if (c) clozeItems.push(c);
      });

      const isNewTopic = (state.topicKey !== newKey);
      state.topicKey = newKey;
      state.siteLevel = siteLevel || 'B2';
      state.allItems = allItems;
      state.clozeItems = clozeItems;
      state.savedProgress = loadProgress(newKey);

      if (isNewTopic) {
        state.mode = 'study';
        state.typeFilter = 'all';
        state.onlyWrong = false;
        state.focusIndex = 0;
        state.focusHintLevel = 0;
        state.focusFlashActive = false;
        state.focusFeedback = null;
        state.listInputs = {};
        state.listStatus = {};
        state.clozeInputs = {};
        state.clozeStatus = {};
        state.clozeHintLevel = {};
        state.activeClozeId = null;
      }

      // Wrap everything between the level banner and the bottom nav buttons inside #vp-study-pane
      const children = Array.from(container.children);
      if (children.length === 0) return;

      // Identify header elements (vocab-hero-banner, outline-level-selector, optional level-empty hint)
      let insertAfterIdx = 0;
      for (let i = 0; i < children.length; i++) {
        const el = children[i];
        if (el.classList.contains('vocab-hero-banner') || el.classList.contains('outline-level-selector')) {
          insertAfterIdx = i;
        }
      }
      // Keep bottom nav buttons outside so they stay visible in all 3 tabs
      const lastChild = children[children.length - 1];
      const hasBottomNav = lastChild && lastChild.querySelector && lastChild.querySelector('button[onclick*="switchStep"]');
      const endStudyIdx = hasBottomNav ? children.length - 1 : children.length;

      const modeBar = document.createElement('div');
      modeBar.id = 'vp-mode-switcher';
      modeBar.className = 'vp-mode-switcher';

      const studyPane = document.createElement('div');
      studyPane.id = 'vp-study-pane';

      const stage = document.createElement('div');
      stage.id = 'vp-practice-stage';
      stage.className = 'vp-stage';
      stage.style.display = 'none';

      for (let i = insertAfterIdx + 1; i < endStudyIdx; i++) {
        studyPane.appendChild(children[i]);
      }

      const anchor = children[insertAfterIdx];
      if (anchor && anchor.parentNode === container) {
        anchor.insertAdjacentElement('afterend', modeBar);
        modeBar.insertAdjacentElement('afterend', studyPane);
        studyPane.insertAdjacentElement('afterend', stage);
      } else {
        container.prepend(stage);
        container.prepend(studyPane);
        container.prepend(modeBar);
      }

      renderStage();
    },

    setMode(mode) {
      if (state.focusFlashTimer) {
        clearTimeout(state.focusFlashTimer);
        state.focusFlashTimer = null;
      }
      state.mode = mode;
      state.onlyWrong = false;
      state.focusFlashActive = false;
      renderStage();
    },

    setTypeFilter(filter) {
      state.typeFilter = filter;
      state.focusIndex = 0;
      state.focusHintLevel = 0;
      state.focusFeedback = null;
      state.focusFlashActive = false;
      renderStage();
    },

    setTypingView(view) {
      state.typingView = view;
      renderStage();
    },

    toggleOnlyWrong() {
      state.onlyWrong = !state.onlyWrong;
      state.focusIndex = 0;
      state.focusHintLevel = 0;
      state.focusFeedback = null;
      renderStage();
    },

    toggleWordBank() {
      state.showWordBank = !state.showWordBank;
      renderStage();
    },

    resetMode(modeKind) {
      if (modeKind === 'typing') {
        state.savedProgress.typingMastered = {};
        state.savedProgress.typingWrong = {};
        state.listInputs = {};
        state.listStatus = {};
        state.focusIndex = 0;
        state.focusHintLevel = 0;
        state.focusFeedback = null;
      } else {
        state.savedProgress.clozeMastered = {};
        state.savedProgress.clozeWrong = {};
        state.clozeInputs = {};
        state.clozeStatus = {};
        state.clozeHintLevel = {};
      }
      state.onlyWrong = false;
      saveProgress();
      renderStage();
      if (typeof showToast === 'function') {
        showToast('🔄 Đã làm mới tiến độ bài luyện tập!', 'info');
      }
    },

    blockPaste: blockPasteHandler,
    speak: speakText,

    // --- Focus Typing handlers ---
    flashAnswer() {
      if (state.focusFlashTimer) clearTimeout(state.focusFlashTimer);
      state.focusFlashActive = true;
      renderStage();
      state.focusFlashTimer = setTimeout(() => {
        state.focusFlashActive = false;
        renderStage();
      }, 3000);
    },

    moreFocusHint() {
      state.focusHintLevel = Math.min(6, (state.focusHintLevel || 0) + 1);
      renderStage();
    },

    revealFocusAnswer() {
      const items = getFilteredItems(state.allItems, 'typing');
      const item = items[state.focusIndex];
      if (!item) return;
      state.savedProgress.typingWrong[item.id] = true;
      saveProgress();
      state.focusFeedback = { ok: false, typed: '(xem đáp án)', expected: item.rawEn };
      renderStage();
    },

    handleFocusEnter() {
      if (state.focusFeedback && state.focusFeedback.ok) {
        this.stepFocus(1);
      } else {
        this.checkFocus();
      }
    },

    checkFocus() {
      const items = getFilteredItems(state.allItems, 'typing');
      const item = items[state.focusIndex];
      if (!item) return;

      if (state.focusFeedback && state.focusFeedback.ok) {
        this.stepFocus(1);
        return;
      }

      const inp = document.getElementById('vp-focus-input');
      const typed = inp ? inp.value.trim() : '';
      const ok = checkTypingAnswer(typed, item);

      if (ok) {
        state.savedProgress.typingMastered[item.id] = true;
        delete state.savedProgress.typingWrong[item.id];
        state.focusFeedback = { ok: true, typed, expected: item.rawEn };
      } else {
        state.savedProgress.typingWrong[item.id] = true;
        state.focusFeedback = { ok: false, typed, expected: item.rawEn };
      }
      saveProgress();
      renderStage();
    },

    stepFocus(delta) {
      const items = getFilteredItems(state.allItems, 'typing');
      if (items.length === 0) return;
      state.focusIndex = (state.focusIndex + delta + items.length) % items.length;
      state.focusHintLevel = 0;
      state.focusFlashActive = false;
      state.focusFeedback = null;
      renderStage();
    },

    // --- List Typing handlers ---
    onListInput(id, val) {
      state.listInputs[id] = val;
    },

    checkListOne(id) {
      const item = state.allItems.find(i => i.id === id);
      if (!item) return;
      const inp = document.getElementById('vp-list-inp-' + id);
      const typed = inp ? inp.value : (state.listInputs[id] || '');
      state.listInputs[id] = typed;
      const ok = checkTypingAnswer(typed, item);
      if (ok) {
        state.listStatus[id] = 'correct';
        state.savedProgress.typingMastered[id] = true;
        delete state.savedProgress.typingWrong[id];
      } else {
        state.listStatus[id] = 'wrong';
        state.savedProgress.typingWrong[id] = true;
      }
      saveProgress();
      renderStage();
    },

    revealListOne(id) {
      const item = state.allItems.find(i => i.id === id);
      if (!item) return;
      state.listInputs[id] = item.primary;
      state.listStatus[id] = 'wrong';
      state.savedProgress.typingWrong[id] = true;
      saveProgress();
      renderStage();
    },

    checkAllList() {
      const items = getFilteredItems(state.allItems, 'typing');
      let correctCnt = 0;
      items.forEach(item => {
        const inp = document.getElementById('vp-list-inp-' + item.id);
        const typed = inp ? inp.value : (state.listInputs[item.id] || '');
        state.listInputs[item.id] = typed;
        if (checkTypingAnswer(typed, item)) {
          state.listStatus[item.id] = 'correct';
          state.savedProgress.typingMastered[item.id] = true;
          delete state.savedProgress.typingWrong[item.id];
          correctCnt++;
        } else if (typed.trim()) {
          state.listStatus[item.id] = 'wrong';
          state.savedProgress.typingWrong[item.id] = true;
        }
      });
      saveProgress();
      renderStage();
      if (typeof showToast === 'function') {
        showToast(`✅ Kết quả: Đúng ${correctCnt}/${items.length} từ/cụm từ!`, correctCnt === items.length ? 'success' : 'info');
      }
    },

    // --- Cloze handlers ---
    setActiveCloze(id) {
      state.activeClozeId = id;
    },

    onClozeInput(id, val) {
      state.clozeInputs[id] = val;
    },

    fillFromWordBank(text) {
      const items = getFilteredItems(state.clozeItems, 'cloze');
      let targetId = state.activeClozeId;
      if (!targetId || !items.some(i => i.id === targetId)) {
        const firstUnfinished = items.find(i => !state.savedProgress.clozeMastered[i.id]);
        targetId = firstUnfinished ? firstUnfinished.id : (items[0] ? items[0].id : null);
      }
      if (!targetId) return;
      state.clozeInputs[targetId] = text;
      const inp = document.getElementById('vp-cl-inp-' + targetId);
      if (inp) {
        inp.value = text;
        inp.focus();
      }
    },

    moreClozeHint(id) {
      state.clozeHintLevel[id] = Math.min(5, (state.clozeHintLevel[id] || 0) + 1);
      renderStage();
    },

    revealClozeOne(id) {
      const c = state.clozeItems.find(i => i.id === id);
      if (!c) return;
      state.clozeInputs[id] = c.answer;
      state.clozeStatus[id] = 'wrong';
      state.savedProgress.clozeWrong[id] = true;
      saveProgress();
      renderStage();
    },

    checkClozeOne(id, idx) {
      const c = state.clozeItems.find(i => i.id === id);
      if (!c) return;
      const inp = document.getElementById('vp-cl-inp-' + id);
      const typed = inp ? inp.value : (state.clozeInputs[id] || '');
      state.clozeInputs[id] = typed;
      const res = checkClozeAnswer(typed, c);
      if (res === 'correct') {
        state.clozeStatus[id] = 'correct';
        state.savedProgress.clozeMastered[id] = true;
        delete state.savedProgress.clozeWrong[id];
      } else {
        state.clozeStatus[id] = res === 'base_only' ? 'base_only' : 'wrong';
        state.savedProgress.clozeWrong[id] = true;
      }
      saveProgress();
      renderStage();

      // Auto-focus next blank if correct
      if (res === 'correct') {
        const items = getFilteredItems(state.clozeItems, 'cloze');
        const nextItem = items[idx + 1];
        if (nextItem) {
          setTimeout(() => {
            const nextInp = document.getElementById('vp-cl-inp-' + nextItem.id);
            if (nextInp) nextInp.focus();
          }, 40);
        }
      }
    },

    checkAllCloze() {
      const items = getFilteredItems(state.clozeItems, 'cloze');
      let correctCnt = 0;
      items.forEach(c => {
        const inp = document.getElementById('vp-cl-inp-' + c.id);
        const typed = inp ? inp.value : (state.clozeInputs[c.id] || '');
        state.clozeInputs[c.id] = typed;
        const res = checkClozeAnswer(typed, c);
        if (res === 'correct') {
          state.clozeStatus[c.id] = 'correct';
          state.savedProgress.clozeMastered[c.id] = true;
          delete state.savedProgress.clozeWrong[c.id];
          correctCnt++;
        } else {
          state.clozeStatus[c.id] = res === 'base_only' ? 'base_only' : 'wrong';
          state.savedProgress.clozeWrong[c.id] = true;
        }
      });
      saveProgress();
      renderStage();
      if (typeof showToast === 'function') {
        showToast(`🧩 Kết quả điền khuyết: Đúng ${correctCnt}/${items.length} câu!`, correctCnt === items.length ? 'success' : 'info');
      }
    },

    // Expose internals for automated testing
    _test: {
      expandTargetVariants,
      extractClozeItem,
      checkTypingAnswer,
      checkClozeAnswer,
      collectTopicItems
    }
  };

  window.VocabPractice = VocabPractice;
})();
