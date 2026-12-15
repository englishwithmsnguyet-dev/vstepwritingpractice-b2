/* ==========================================================================
   PHÒNG VIẾT LUẬN VSTEP — PROFESSIONAL REDESIGN MODULE (B1 & B2 SYNCED)
   Đồng bộ trải nghiệm cao cấp từ Phòng Viết Thư (English with Miss Nguyet)
   ========================================================================== */

(function () {
  'use strict';

  const PRO_IS_B2 = /B2/i.test(document.title || '');
  const PRO_LEVEL_LABEL = PRO_IS_B2 ? 'B2' : 'B1';
  const STORAGE_GAMIFY_KEY = PRO_IS_B2 ? 'essay_b2_gamify_stats_v1' : 'essay_b1_gamify_stats_v1';
  const STORAGE_SOUND_KEY = 'essay_sound_enabled';

  const proState = {
    xp: 100,
    streak: 1,
    soundEnabled: true,
    unlockedBadges: [],
    reached250InSession: false,
    activeRubricTab: 'all'
  };

  // --------------------------------------------------------------------------
  // 1. WEB AUDIO API SYNTHESIZER & AMBIENT RAIN
  // --------------------------------------------------------------------------
  let proAudioCtx = null;
  function getProAudioContext() {
    if (!proAudioCtx) {
      const AudioCtxClass = window.AudioContext || window.webkitAudioContext;
      if (AudioCtxClass) proAudioCtx = new AudioCtxClass();
    }
    if (proAudioCtx && proAudioCtx.state === 'suspended') {
      proAudioCtx.resume().catch(() => {});
    }
    return proAudioCtx;
  }

  function updateSoundButtonUI() {
    const btn = document.getElementById('soundToggleBtn');
    if (!btn) return;
    if (proState.soundEnabled) {
      btn.innerHTML = '<i class="fa-solid fa-volume-high"></i>';
      btn.classList.remove('muted');
      btn.title = 'Tắt âm thanh hiệu ứng';
    } else {
      btn.innerHTML = '<i class="fa-solid fa-volume-xmark" style="color: var(--danger);"></i>';
      btn.classList.add('muted');
      btn.title = 'Bật âm thanh hiệu ứng';
    }
  }

  window.toggleSound = function () {
    proState.soundEnabled = !proState.soundEnabled;
    try {
      localStorage.setItem(STORAGE_SOUND_KEY, proState.soundEnabled ? 'true' : 'false');
    } catch (e) {}
    updateSoundButtonUI();
    if (proState.soundEnabled) {
      playPopSound();
      if (typeof showToast === 'function') showToast('🔊 Đã bật âm thanh hiệu ứng', 'info');
    } else {
      if (typeof showToast === 'function') showToast('🔇 Đã tắt âm thanh hiệu ứng', 'info');
    }
  };

  function playPopSound() {
    if (!proState.soundEnabled) return;
    try {
      const ctx = getProAudioContext();
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const now = ctx.currentTime;
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.045);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.07);
    } catch (e) {}
  }

  function playSuccessChime() {
    if (!proState.soundEnabled) return;
    try {
      const ctx = getProAudioContext();
      if (!ctx) return;
      const notes = [523.25, 659.25, 783.99];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        const t = ctx.currentTime + i * 0.08;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.12, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.26);
      });
    } catch (e) {}
  }

  function playFanfare() {
    if (!proState.soundEnabled) return;
    try {
      const ctx = getProAudioContext();
      if (!ctx) return;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        const t = ctx.currentTime + i * 0.1;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.15, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.36);
      });
    } catch (e) {}
  }

  // Ambient Rain Focus Noise
  let rainNode = null;
  let rainGain = null;
  window.toggleAmbientRainSound = function () {
    const btn = document.getElementById('ambientRainBtn');
    const ctx = getProAudioContext();
    if (!ctx) return;

    if (rainNode) {
      try {
        rainGain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.45);
        setTimeout(() => {
          if (rainNode) {
            try { rainNode.stop(); rainNode.disconnect(); } catch (e) {}
            rainNode = null;
          }
        }, 500);
      } catch (e) { rainNode = null; }
      if (btn) {
        btn.classList.remove('btn-ambient-active');
        btn.innerHTML = '<i class="fa-solid fa-cloud-rain"></i> Tiếng mưa';
      }
      if (typeof showToast === 'function') showToast('Đã tắt âm thanh tiếng mưa', 'info');
    } else {
      try {
        const bufferSize = ctx.sampleRate * 2;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        let lastOut = 0.0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          data[i] = (lastOut + 0.02 * white) / 1.02;
          lastOut = data[i];
          data[i] *= 3.2;
        }
        rainNode = ctx.createBufferSource();
        rainNode.buffer = buffer;
        rainNode.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(650, ctx.currentTime);

        rainGain = ctx.createGain();
        rainGain.gain.setValueAtTime(0.0001, ctx.currentTime);
        rainGain.gain.exponentialRampToValueAtTime(0.07, ctx.currentTime + 1.0);

        rainNode.connect(filter);
        filter.connect(rainGain);
        rainGain.connect(ctx.destination);
        rainNode.start();

        if (btn) {
          btn.classList.add('btn-ambient-active');
          btn.innerHTML = '<i class="fa-solid fa-cloud-rain"></i> Đang mưa 🌧';
        }
        if (typeof showToast === 'function') showToast('🌧️ Đã bật tiếng mưa êm dịu giúp bạn tập trung viết luận!', 'success');
      } catch (e) {
        if (typeof showToast === 'function') showToast('Không thể bật âm thanh trên thiết bị này', 'warning');
      }
    }
  };

  // Zen Writing Focus Mode
  window.toggleZenWritingMode = function () {
    const isZen = document.body.classList.toggle('zen-active');
    const btn = document.getElementById('zenModeBtn');
    if (isZen) {
      if (btn) btn.innerHTML = '<i class="fa-solid fa-compress"></i> Thoát Zen';
      if (typeof showToast === 'function') showToast('🧘 Đã vào Zen Mode – Tập trung tối đa để viết bài luận!', 'info');
    } else {
      if (btn) btn.innerHTML = '<i class="fa-solid fa-expand"></i> Zen Mode';
      if (typeof showToast === 'function') showToast('Đã thoát Zen Mode', 'info');
    }
  };

  // Canvas Confetti Celebration
  function triggerConfetti() {
    let canvas = document.getElementById('pro-confetti-canvas');
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.id = 'pro-confetti-canvas';
      canvas.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:99999;';
      document.body.appendChild(canvas);
    }
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const colors = ['#6366f1', '#a855f7', '#ec4899', '#f59e0b', '#10b981', '#3b82f6', '#ef4444'];
    const pieces = [];
    for (let i = 0; i < 85; i++) {
      pieces.push({
        x: canvas.width / 2 + (Math.random() - 0.5) * 240,
        y: canvas.height / 2 + (Math.random() - 0.5) * 100,
        vx: (Math.random() - 0.5) * 15,
        vy: -Math.random() * 13 - 4,
        size: Math.random() * 8 + 5,
        color: colors[Math.floor(Math.random() * colors.length)],
        rotation: Math.random() * 360,
        rSpeed: (Math.random() - 0.5) * 12,
        opacity: 1
      });
    }
    function step() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = false;
      for (const p of pieces) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.35;
        p.rotation += p.rSpeed;
        if (p.y > canvas.height * 0.72) p.opacity -= 0.025;
        if (p.opacity > 0 && p.y < canvas.height + 40) {
          alive = true;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate((p.rotation * Math.PI) / 180);
          ctx.globalAlpha = Math.max(0, p.opacity);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
          ctx.restore();
        }
      }
      if (alive) requestAnimationFrame(step);
      else ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    step();
  }

  // --------------------------------------------------------------------------
  // 2. GAMIFICATION (STREAK, XP & ESSAY BADGES)
  // --------------------------------------------------------------------------
  function getSafeHistoryList() {
    try {
      if (typeof getHistory === 'function') return getHistory() || [];
    } catch (e) {}
    return [];
  }

  const ESSAY_BADGES_CONFIG = [
    {
      id: 'first_step',
      icon: 'fa-rocket',
      title: 'Khởi đầu vững chắc',
      desc: 'Bắt đầu hành trình chinh phục VSTEP Writing Task 2.',
      check: () => true
    },
    {
      id: 'essay_250',
      icon: 'fa-pen-nib',
      title: 'Chinh phục mốc 250 từ',
      desc: 'Viết đủ độ dài tối thiểu 250 từ theo quy chuẩn VSTEP.',
      check: () => {
        const ta = document.getElementById('essay-textarea');
        const currentWords = ta && ta.value.trim() ? ta.value.trim().split(/\s+/).length : 0;
        const hist = getSafeHistoryList();
        return currentWords >= 250 || hist.some(h => Number(h.wordCount || 0) >= 250);
      }
    },
    {
      id: 'first_submit',
      icon: 'fa-paper-plane',
      title: 'Bài luận đầu tiên',
      desc: 'Hoàn thành và nộp chấm điểm ít nhất 1 bài luận hoàn chỉnh.',
      check: () => getSafeHistoryList().length >= 1
    },
    {
      id: 'streak_3',
      icon: 'fa-fire',
      title: 'Kỷ luật 3 ngày',
      desc: 'Duy trì chuỗi luyện viết luận 3 ngày liên tiếp.',
      check: () => proState.streak >= 3
    },
    {
      id: 'high_band',
      icon: 'fa-medal',
      title: 'Tỏa sáng điểm cao',
      desc: 'Đạt từ 7.0 / 10 điểm trở lên cho một bài luận VSTEP.',
      check: () => getSafeHistoryList().some(h => parseFloat(h.score || 0) >= 7.0)
    },
    {
      id: 'master_5',
      icon: 'fa-crown',
      title: 'Chiến binh VSTEP',
      desc: 'Hoàn thành và nộp ít nhất 5 bài viết luận trên hệ thống.',
      check: () => getSafeHistoryList().length >= 5
    }
  ];

  function saveGamifyStats() {
    try {
      const today = new Date().toISOString().split('T')[0];
      localStorage.setItem(STORAGE_GAMIFY_KEY, JSON.stringify({
        xp: proState.xp,
        streak: proState.streak,
        lastActiveDate: today,
        unlockedBadges: proState.unlockedBadges
      }));
    } catch (e) {}
  }

  function updateGamificationHeader() {
    const streakEl = document.getElementById('streak-days');
    const xpEl = document.getElementById('user-xp');
    if (streakEl) streakEl.textContent = proState.streak;
    if (xpEl) xpEl.textContent = proState.xp;
  }

  function spawnFloatingXP(points) {
    const popup = document.createElement('div');
    popup.className = 'xp-floating-popup';
    popup.textContent = `+${points} XP`;
    const badge = document.getElementById('header-xp-badge');
    if (badge && badge.getBoundingClientRect) {
      const rect = badge.getBoundingClientRect();
      popup.style.left = `${rect.left + rect.width / 2 - 20}px`;
      popup.style.top = `${rect.bottom + 4}px`;
    } else {
      popup.style.right = '140px';
      popup.style.top = '64px';
    }
    document.body.appendChild(popup);
    setTimeout(() => popup.remove(), 1300);
  }

  function addXP(points, silent = false) {
    proState.xp = (proState.xp || 0) + points;
    updateGamificationHeader();
    saveGamifyStats();
    if (!silent) spawnFloatingXP(points);
    checkBadges(silent);
  }

  function checkBadges(silent = false) {
    let newlyUnlocked = false;
    ESSAY_BADGES_CONFIG.forEach(badge => {
      if (!proState.unlockedBadges.includes(badge.id)) {
        let passed = false;
        try { passed = badge.check(); } catch (e) {}
        if (passed) {
          proState.unlockedBadges.push(badge.id);
          newlyUnlocked = true;
          if (!silent && badge.id !== 'first_step') {
            proState.xp += 50;
            updateGamificationHeader();
            if (typeof showToast === 'function') {
              showToast(`🏆 Huy hiệu mới: ${badge.title}! (+50 XP)`, 'success');
            }
            triggerConfetti();
            playFanfare();
          }
        }
      }
    });
    if (newlyUnlocked) saveGamifyStats();
  }

  function initGamification() {
    try {
      const savedSound = localStorage.getItem(STORAGE_SOUND_KEY);
      proState.soundEnabled = savedSound !== 'false';
      updateSoundButtonUI();

      const saved = JSON.parse(localStorage.getItem(STORAGE_GAMIFY_KEY) || '{}');
      proState.xp = typeof saved.xp === 'number' ? saved.xp : 100;
      proState.unlockedBadges = Array.isArray(saved.unlockedBadges) ? saved.unlockedBadges : [];

      const today = new Date().toISOString().split('T')[0];
      const lastDate = saved.lastActiveDate || '';
      if (lastDate === today) {
        proState.streak = saved.streak || 1;
      } else if (lastDate) {
        const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
        proState.streak = lastDate === yesterday ? (saved.streak || 1) + 1 : 1;
      } else {
        proState.streak = 1;
      }
      saveGamifyStats();
    } catch (e) {
      proState.xp = 100;
      proState.streak = 1;
    }
    updateGamificationHeader();
    checkBadges(true);
  }

  window.openBadgesModal = function () {
    const modal = document.getElementById('achievementsModalOverlay');
    const body = document.getElementById('modal-achievements-body');
    if (!modal || !body) return;
    checkBadges(true);

    body.innerHTML = `
      <div style="margin-bottom: 1.2rem; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.75rem; background: var(--bg-secondary); padding: 0.9rem 1.25rem; border-radius: 12px; border: 1px solid var(--panel-border);">
        <div style="display: flex; gap: 1.5rem; align-items: center;">
          <div>
            <span style="font-size: 0.76rem; color: var(--text-muted); display: block; font-weight: 700;">TỔNG ĐIỂM XP</span>
            <strong style="font-size: 1.25rem; color: #eab308;"><i class="fa-solid fa-star"></i> ${proState.xp} XP</strong>
          </div>
          <div>
            <span style="font-size: 0.76rem; color: var(--text-muted); display: block; font-weight: 700;">CHUỖI NGÀY HỌC</span>
            <strong style="font-size: 1.25rem; color: #f97316;"><i class="fa-solid fa-fire"></i> ${proState.streak} ngày</strong>
          </div>
        </div>
        <div style="font-size: 0.85rem; font-weight: 700; color: var(--accent-primary);">
          Đã mở khóa: ${proState.unlockedBadges.length}/${ESSAY_BADGES_CONFIG.length} huy hiệu
        </div>
      </div>
      <div class="badges-grid">
        ${ESSAY_BADGES_CONFIG.map(b => {
          const isUnlocked = proState.unlockedBadges.includes(b.id);
          return `
            <div class="badge-card ${isUnlocked ? 'unlocked' : 'locked'}">
              <div class="badge-icon"><i class="fa-solid ${b.icon}"></i></div>
              <div class="badge-info">
                <div class="badge-title">${b.title}</div>
                <div class="badge-desc">${b.desc}</div>
                <div class="badge-status ${isUnlocked ? 'unlocked-label' : 'locked-label'}">
                  ${isUnlocked ? '<i class="fa-solid fa-circle-check"></i> ĐÃ MỞ KHÓA' : '<i class="fa-solid fa-lock"></i> CHƯA ĐẠT'}
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
    modal.classList.add('active');
    playPopSound();
  };

  window.closeBadgesModal = function () {
    const modal = document.getElementById('achievementsModalOverlay');
    if (modal) modal.classList.remove('active');
  };

  // --------------------------------------------------------------------------
  // 3. LIVE STRUCTURE REALTIME CHECKLIST & WORD COUNT GAUGE (TASK 2 ESSAY)
  // --------------------------------------------------------------------------
  const ESSAY_LINKERS = [
    'firstly', 'first of all', 'to begin with', 'secondly', 'second', 'thirdly',
    'in addition', 'moreover', 'furthermore', 'besides', 'additionally', 'apart from that',
    'on the one hand', 'on the other hand', 'however', 'nevertheless', 'in contrast',
    'although', 'even though', 'despite', 'while', 'whereas',
    'therefore', 'as a result', 'consequently', 'thus', 'for this reason', 'because of this',
    'for example', 'for instance', 'such as', 'to illustrate',
    'in conclusion', 'to sum up', 'to conclude', 'in short', 'all in all', 'overall'
  ];

  function setChecklistState(id, isChecked) {
    const el = document.getElementById(id);
    if (!el) return;
    const icon = el.querySelector('i');
    if (isChecked) {
      el.classList.add('checked');
      if (icon) icon.className = 'fa-solid fa-circle-check';
    } else {
      el.classList.remove('checked');
      if (icon) icon.className = 'fa-regular fa-circle';
    }
  }

  function updateEssayLiveChecklistAndGauge() {
    const ta = document.getElementById('essay-textarea');
    if (!ta) return;
    const text = ta.value || '';
    const trimmed = text.trim();
    const words = trimmed === '' ? 0 : trimmed.split(/\s+/).length;

    // 1. Update Word Count Gauge colors & status badge
    const fill = document.getElementById('word-progress-fill');
    const statusEl = document.getElementById('wordcount-gauge-status');
    const target = 250;
    const pct = Math.min(100, (words / target) * 100);
    if (fill) {
      fill.style.width = `${pct}%`;
      if (words >= target) fill.style.background = '#10b981';
      else if (words >= 150) fill.style.background = '#f59e0b';
      else fill.style.background = '#f43f5e';
    }
    if (statusEl) {
      statusEl.classList.remove('status-low', 'status-mid', 'status-met');
      if (words >= target) {
        statusEl.classList.add('status-met');
        statusEl.innerHTML = '<i class="fa-solid fa-circle-check"></i> Đạt chuẩn VSTEP Task 2 (250+ từ)!';
        if (!proState.reached250InSession) {
          proState.reached250InSession = true;
          playSuccessChime();
          addXP(20);
        }
      } else if (words >= 150) {
        statusEl.classList.add('status-mid');
        statusEl.innerHTML = `<i class="fa-solid fa-fire-flame-curved"></i> Sắp đạt mốc 250 từ (còn ${target - words} từ)`;
      } else {
        statusEl.classList.add('status-low');
        statusEl.innerHTML = `<i class="fa-solid fa-circle-exclamation"></i> Cần viết thêm (còn ${target - words} từ)`;
      }
    }

    // 2. Live 4-paragraph Essay Structure Checklist
    const paragraphs = trimmed
      ? trimmed.split(/\n+/).map(p => p.trim()).filter(p => p.split(/\s+/).length >= 5)
      : [];
    const lower = trimmed.toLowerCase();

    const p1Words = paragraphs[0] ? paragraphs[0].split(/\s+/).length : 0;
    const p2Words = paragraphs[1] ? paragraphs[1].split(/\s+/).length : 0;
    const p3Words = paragraphs[2] ? paragraphs[2].split(/\s+/).length : 0;
    const lastPara = paragraphs.length >= 2 ? paragraphs[paragraphs.length - 1].toLowerCase() : '';

    const hasIntro = p1Words >= 22;
    const hasBody1 = paragraphs.length >= 2 && p2Words >= 40;
    const hasBody2 = paragraphs.length >= 3 && p3Words >= 40;

    // Count distinct academic linkers
    let linkerHits = 0;
    ESSAY_LINKERS.forEach(lk => {
      const re = new RegExp(`\\b${lk.replace(/\s+/g, '\\s+')}\\b`, 'i');
      if (re.test(lower)) linkerHits++;
    });
    const linkCountEl = document.getElementById('chk-link-count');
    if (linkCountEl) linkCountEl.textContent = `${Math.min(linkerHits, 4)}/4`;

    const hasConclusionKeyword = /\b(in conclusion|to sum up|to conclude|in short|all in all|in summary|overall)\b/i.test(lastPara);
    const hasConclusion = paragraphs.length >= 4 ? (lastPara.split(/\s+/).length >= 18) : hasConclusionKeyword;
    const hasWordCount = words >= 250;

    setChecklistState('chk-intro', hasIntro);
    setChecklistState('chk-body1', hasBody1);
    setChecklistState('chk-body2', hasBody2);
    setChecklistState('chk-linkers', linkerHits >= 4);
    setChecklistState('chk-conclusion', hasConclusion);
    setChecklistState('chk-wordcount', hasWordCount);
  }

  // --------------------------------------------------------------------------
  // 4. WORKSPACE ACTION BAR & QUICK PROMPT BAR SYNC
  // --------------------------------------------------------------------------
  function updateWorkspaceProHeader() {
    const tagEl = document.getElementById('workspace-step-status-tag');
    const quickTextEl = document.getElementById('quick-prompt-text');

    const withVocab = typeof hasVocabStep === 'function' ? hasVocabStep() : false;
    const totalSteps = withVocab ? 5 : 4;
    const stepKey = typeof currentStepKey !== 'undefined' ? currentStepKey : 'read';

    const stepMapWithVocab = {
      read: `BƯỚC 1 / ${totalSteps}: ĐỌC HIỂU ĐỀ`,
      vocab: `BƯỚC 2 / ${totalSteps}: NẠP TỪ VỰNG CHỦ ĐỀ`,
      trans: `BƯỚC 3 / ${totalSteps}: TẬP DIỄN ĐẠT Ý TƯỞNG`,
      write: `BƯỚC 4 / ${totalSteps}: VIẾT BÀI LUẬN`,
      model: `BƯỚC 5 / ${totalSteps}: BÀI LUẬN MẪU ${PRO_LEVEL_LABEL}`
    };
    const stepMapNoVocab = {
      read: `BƯỚC 1 / ${totalSteps}: ĐỌC HIỂU ĐỀ`,
      trans: `BƯỚC 2 / ${totalSteps}: TẬP DIỄN ĐẠT Ý TƯỞNG`,
      write: `BƯỚC 3 / ${totalSteps}: VIẾT BÀI LUẬN`,
      model: `BƯỚC 4 / ${totalSteps}: BÀI LUẬN MẪU ${PRO_LEVEL_LABEL}`
    };

    if (tagEl) {
      const label = (withVocab ? stepMapWithVocab[stepKey] : stepMapNoVocab[stepKey]) || `BƯỚC 1 / ${totalSteps}: ĐỌC HIỂU ĐỀ`;
      tagEl.innerHTML = `<i class="fa-solid fa-layer-group"></i> ${label}`;
    }

    if (quickTextEl && typeof currentTopic !== 'undefined' && currentTopic) {
      const promptStr = [currentTopic.context, currentTopic.prompt].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
      quickTextEl.textContent = promptStr || currentTopic.title_en || 'Xem chi tiết đề bài';
    }
  }

  // --------------------------------------------------------------------------
  // 5. MODALS: FULL PROMPT, MASTER 4-PARAGRAPH OUTLINE & VSTEP TASK 2 RUBRIC
  // --------------------------------------------------------------------------
  window.openPromptModal = function () {
    const modal = document.getElementById('promptModalOverlay');
    const titleEl = document.getElementById('modal-prompt-title');
    const bodyEl = document.getElementById('modal-prompt-body');
    if (!modal || !bodyEl || typeof currentTopic === 'undefined' || !currentTopic) return;

    const topic = currentTopic;
    const cat = typeof currentCategory !== 'undefined' ? currentCategory : null;
    if (titleEl) {
      titleEl.innerHTML = `<i class="fa-solid fa-file-lines" style="color: var(--accent-primary);"></i> ĐỀ BÀI: ${escapeHtml(topic.title_en || '')}`;
    }

    const promptEn = [topic.context, topic.prompt].filter(Boolean).join('\n\n');
    let promptVi = '';
    try {
      if (typeof getPromptTranslation === 'function') {
        promptVi = getPromptTranslation(topic, cat) || '';
      }
    } catch (e) {}

    const hasHtmlTags = /<[a-z][\s\S]*>/i.test(promptVi);
    const promptViRendered = hasHtmlTags ? promptVi : escapeHtml(promptVi).replace(/\n/g, '<br>');

    bodyEl.innerHTML = `
      <div class="master-outline-block" style="border-left-color: #6366f1;">
        <h4><i class="fa-solid fa-earth-americas"></i> Đề bài Tiếng Anh (VSTEP Task 2)</h4>
        <div style="white-space: pre-line; font-family: var(--font-reading); font-size: 0.98rem; line-height: 1.75; color: var(--text-primary);">${escapeHtml(promptEn)}</div>
      </div>
      ${promptVi ? `
        <div class="master-outline-block" style="border-left-color: #10b981;">
          <h4 style="color: #059669;"><i class="fa-solid fa-language"></i> Bản dịch Tiếng Việt tham khảo</h4>
          <div style="font-size: 0.94rem; line-height: 1.7; color: var(--text-secondary);">${promptViRendered}</div>
        </div>
      ` : ''}
    `;
    modal.classList.add('active');
    playPopSound();
  };

  window.closePromptModal = function () {
    const modal = document.getElementById('promptModalOverlay');
    if (modal) modal.classList.remove('active');
  };

  function detectMasterOutlineKey(catId, topic) {
    if (catId === 3) return 'opinion';
    if (catId === 4) return 'discussion';
    if (catId === 1) {
      if (topic) {
        if (typeof getTopicSubtypeLabel === 'function') {
          if (getTopicSubtypeLabel(topic, 1) === 'CHỈ PHÂN TÍCH THUẬN LỢI') return 'adv_only';
        }
        const p = (topic.prompt || '').toLowerCase();
        if (topic.type === 'benefits_only' || ((p.includes('advantages of') || p.includes('benefits of') || p.includes('importance of')) && !p.includes('and disadvantages') && !p.includes('and drawbacks'))) {
          return 'adv_only';
        }
      }
      return 'adv_disadv';
    }
    if (catId === 2) {
      if (topic && typeof getTopicSubtypeLabel === 'function') {
        const sub = getTopicSubtypeLabel(topic, 2);
        if (sub === 'NGUYÊN NHÂN & GIẢI PHÁP') return 'causes_solutions';
        if (sub === 'NGUYÊN NHÂN & ẢNH HƯỞNG') return 'causes_effects';
        if (sub === 'ẢNH HƯỞNG & GIẢI PHÁP') return 'effects_solutions';
        if (sub === 'CHỈ PHÂN TÍCH NGUYÊN NHÂN') return 'causes_only';
        if (sub === 'CHỈ PHÂN TÍCH ẢNH HƯỞNG') return 'effects_only';
        if (sub === 'CHỈ PHÂN TÍCH GIẢI PHÁP') return 'solutions_only';
      }
      return 'causes_solutions';
    }
    return 'adv_disadv';
  }

  const MASTER_ESSAY_OUTLINES_B1 = {
    adv_disadv: {
      title: 'DẠNG 1 (B1): THUẬN LỢI & BẤT LỢI',
      rule: 'Bố cục chuẩn <strong>4 đoạn văn</strong> (Mở bài – Thân bài 1: Thuận lợi – Thân bài 2: Bất lợi – Kết bài), tối thiểu <strong>250 từ</strong>. Chuẩn B1: mỗi thuận lợi/bất lợi gồm <strong>1 luận điểm + 1 luận cứ đầy đặn</strong> (tránh dùng mệnh đề quan hệ phức tạp).',
      blocks: [
        {
          heading: '1. MỞ BÀI (INTRODUCTION)',
          items: [
            'Giới thiệu chủ đề: <span class="master-outline-phrase">In recent years, [chủ đề] has become more common in modern society.</span>',
            'Khẳng định 2 mặt lợi & hại: <span class="master-outline-phrase">Although it has some benefits, there are also some drawbacks.</span>',
            'Mục đích bài viết: <span class="master-outline-phrase">This essay will discuss both its advantages and disadvantages.</span>'
          ]
        },
        {
          heading: '2. THÂN BÀI 1 — THUẬN LỢI (ADVANTAGES)',
          items: [
            'Câu chủ đề đoạn 1: <span class="master-outline-phrase">On the one hand, [chủ đề] has several advantages.</span>',
            'Lợi ích 1: <span class="master-outline-phrase">One major benefit is that [lợi ích 1 – mệnh đề].</span> → [1 luận cứ giải thích / kết quả trọn vẹn].',
            'Lợi ích 2: <span class="master-outline-phrase">Another positive aspect is that [lợi ích 2 – mệnh đề].</span> → [1 luận cứ giải thích / kết quả trọn vẹn].',
            'Lợi ích 3: <span class="master-outline-phrase">A further good point is that [lợi ích 3 – mệnh đề].</span> → [1 luận cứ giải thích / kết quả trọn vẹn].'
          ]
        },
        {
          heading: '3. THÂN BÀI 2 — BẤT LỢI (DISADVANTAGES)',
          items: [
            'Câu chủ đề đoạn 2: <span class="master-outline-phrase">On the other hand, there are also several disadvantages.</span>',
            'Bất lợi 1: <span class="master-outline-phrase">One possible drawback is that [bất lợi 1 – mệnh đề].</span> → [1 luận cứ giải thích / kết quả trọn vẹn].',
            'Bất lợi 2: <span class="master-outline-phrase">Another negative aspect is that [bất lợi 2 – mệnh đề].</span> → [1 luận cứ giải thích / kết quả trọn vẹn].',
            'Bất lợi 3: <span class="master-outline-phrase">A further problem is that [bất lợi 3 – mệnh đề].</span> → [1 luận cứ giải thích / kết quả trọn vẹn].'
          ]
        },
        {
          heading: '4. KẾT BÀI (CONCLUSION)',
          items: [
            'Khẳng định lại 2 mặt: <span class="master-outline-phrase">In conclusion, [chủ đề] has both advantages and disadvantages.</span>',
            'Nhận xét chung: <span class="master-outline-phrase">These points show that it has different effects on people’s lives.</span>',
            'Câu chốt lời khuyên: <span class="master-outline-phrase">Therefore, it is important to consider both sides before making a decision.</span>'
          ]
        }
      ]
    },
    adv_only: {
      title: 'DẠNG 1 (B1): CHỈ PHÂN TÍCH THUẬN LỢI',
      rule: 'Bố cục chuẩn <strong>5 đoạn văn</strong> (Mở bài – Thân bài 1 – Thân bài 2 – Thân bài 3 – Kết bài), tối thiểu <strong>250 từ</strong>. Mỗi đoạn thân bài triển khai <strong>1 luận điểm + 3 luận cứ</strong> (Lý giải → Chi tiết/Ví dụ → Kết quả).',
      blocks: [
        {
          heading: '1. MỞ BÀI (INTRODUCTION)',
          items: [
            'Dẫn dắt chủ đề: <span class="master-outline-phrase">In recent years, [chủ đề] has become more common in modern society.</span>',
            'Góc nhìn tích cực: <span class="master-outline-phrase">Many people see this as a positive development.</span>',
            'Mục đích bài viết: <span class="master-outline-phrase">This essay will discuss its main advantages.</span>'
          ]
        },
        {
          heading: '2. THÂN BÀI 1 — LỢI ÍCH 1',
          items: [
            'Câu mở đoạn: <span class="master-outline-phrase">One main advantage is that [lợi ích 1 – mệnh đề].</span> → [Luận cứ 1: Lý giải] → [Luận cứ 2: Chi tiết/Ví dụ] → [Luận cứ 3: Kết quả].'
          ]
        },
        {
          heading: '3. THÂN BÀI 2 — LỢI ÍCH 2',
          items: [
            'Câu mở đoạn: <span class="master-outline-phrase">Another positive aspect is that [lợi ích 2 – mệnh đề].</span> → [Luận cứ 1: Lý giải] → [Luận cứ 2: Chi tiết/Ví dụ] → [Luận cứ 3: Kết quả].'
          ]
        },
        {
          heading: '4. THÂN BÀI 3 — LỢI ÍCH 3',
          items: [
            'Câu mở đoạn: <span class="master-outline-phrase">A further benefit is that [lợi ích 3 – mệnh đề].</span> → [Luận cứ 1: Lý giải] → [Luận cứ 2: Chi tiết/Ví dụ] → [Luận cứ 3: Kết quả].'
          ]
        },
        {
          heading: '5. KẾT BÀI (CONCLUSION)',
          items: [
            'Tóm tắt & khẳng định: <span class="master-outline-phrase">In conclusion, [chủ đề] offers several benefits. These advantages make it useful for many people. Overall, it is a positive development in modern society.</span>'
          ]
        }
      ]
    },
    causes_solutions: {
      title: 'DẠNG 2 (B1): NGUYÊN NHÂN & GIẢI PHÁP',
      rule: 'Bố cục chuẩn <strong>4 đoạn văn</strong> (Mở bài – Thân bài 1: Nguyên nhân – Thân bài 2: Giải pháp – Kết bài), tối thiểu <strong>250 từ</strong>. Mỗi thân bài triển khai 3 ý kèm luận cứ rõ ràng.',
      blocks: [
        {
          heading: '1. MỞ BÀI (INTRODUCTION)',
          items: [
            'Khung mở bài: <span class="master-outline-phrase">In recent years, [chủ đề – N/NP] has become a growing concern in many parts of the world. This problem affects both individuals and society in different ways. This essay will discuss its main causes and suggest possible solutions.</span>'
          ]
        },
        {
          heading: '2. THÂN BÀI 1 — NGUYÊN NHÂN (CAUSES)',
          items: [
            'Câu chủ đề: <span class="master-outline-phrase">This problem can be caused by several factors.</span>',
            'Nguyên nhân 1: <span class="master-outline-phrase">One major cause is that [nguyên nhân 1 – mệnh đề].</span> → [luận cứ].',
            'Nguyên nhân 2: <span class="master-outline-phrase">Another contributing factor is that [nguyên nhân 2 – mệnh đề].</span> → [luận cứ].',
            'Nguyên nhân 3: <span class="master-outline-phrase">A further reason is that [nguyên nhân 3 – mệnh đề].</span> → [luận cứ].'
          ]
        },
        {
          heading: '3. THÂN BÀI 2 — GIẢI PHÁP (SOLUTIONS)',
          items: [
            'Câu chủ đề: <span class="master-outline-phrase">To solve this problem, several measures can be taken.</span>',
            'Giải pháp 1: <span class="master-outline-phrase">One effective solution is to [giải pháp 1 – Vo].</span> → [luận cứ].',
            'Giải pháp 2: <span class="master-outline-phrase">Another possible measure is to [giải pháp 2 – Vo].</span> → [luận cứ].',
            'Giải pháp 3: <span class="master-outline-phrase">Finally, it is important to [giải pháp 3 – Vo].</span> → [luận cứ].'
          ]
        },
        {
          heading: '4. KẾT BÀI (CONCLUSION)',
          items: [
            'Khung kết bài: <span class="master-outline-phrase">In conclusion, [chủ đề – N/NP] has several causes and requires practical solutions. By addressing these causes and applying suitable measures, this problem can be reduced in the future. These actions can bring positive changes to both individuals and society.</span>'
          ]
        }
      ]
    },
    causes_effects: {
      title: 'DẠNG 2 (B1): NGUYÊN NHÂN & ẢNH HƯỞNG',
      rule: 'Bố cục chuẩn <strong>4 đoạn văn</strong> (Mở bài – Thân bài 1: Nguyên nhân – Thân bài 2: Ảnh hưởng – Kết bài), tối thiểu <strong>250 từ</strong>.',
      blocks: [
        {
          heading: '1. MỞ BÀI (INTRODUCTION)',
          items: [
            'Khung mở bài: <span class="master-outline-phrase">In recent years, [chủ đề – N/NP] has become a growing concern in many parts of the world. This problem affects both individuals and society in different ways. This essay will discuss its main causes and possible effects.</span>'
          ]
        },
        {
          heading: '2. THÂN BÀI 1 — NGUYÊN NHÂN (CAUSES)',
          items: [
            'Câu chủ đề: <span class="master-outline-phrase">This problem can be caused by several factors.</span>',
            'Nguyên nhân 1: <span class="master-outline-phrase">One major cause is that [nguyên nhân 1 – mệnh đề].</span> → [luận cứ].',
            'Nguyên nhân 2: <span class="master-outline-phrase">Another contributing factor is that [nguyên nhân 2 – mệnh đề].</span> → [luận cứ].',
            'Nguyên nhân 3: <span class="master-outline-phrase">A further reason is that [nguyên nhân 3 – mệnh đề].</span> → [luận cứ].'
          ]
        },
        {
          heading: '3. THÂN BÀI 2 — ẢNH HƯỞNG (EFFECTS)',
          items: [
            'Câu chủ đề: <span class="master-outline-phrase">This issue can lead to several negative effects.</span>',
            'Ảnh hưởng 1: <span class="master-outline-phrase">One serious impact is that [ảnh hưởng 1 – mệnh đề].</span> → [luận cứ].',
            'Ảnh hưởng 2: <span class="master-outline-phrase">Another consequence is that [ảnh hưởng 2 – mệnh đề].</span> → [luận cứ].',
            'Ảnh hưởng 3: <span class="master-outline-phrase">A further problem is that [ảnh hưởng 3 – mệnh đề].</span> → [luận cứ].'
          ]
        },
        {
          heading: '4. KẾT BÀI (CONCLUSION)',
          items: [
            'Khung kết bài: <span class="master-outline-phrase">In conclusion, [chủ đề – N/NP] has several causes and can lead to various negative effects. By understanding the causes and paying more attention to this problem, people can help improve the situation in the future. These actions can bring positive changes to both individuals and society.</span>'
          ]
        }
      ]
    },
    effects_solutions: {
      title: 'DẠNG 2 (B1): ẢNH HƯỞNG & GIẢI PHÁP',
      rule: 'Bố cục chuẩn <strong>4 đoạn văn</strong> (Mở bài – Thân bài 1: Ảnh hưởng – Thân bài 2: Giải pháp – Kết bài), tối thiểu <strong>250 từ</strong>.',
      blocks: [
        {
          heading: '1. MỞ BÀI (INTRODUCTION)',
          items: [
            'Khung mở bài: <span class="master-outline-phrase">In recent years, [chủ đề – N/NP] has become a growing concern in many parts of the world. This problem affects both individuals and society in different ways. This essay will discuss its main effects and suggest possible solutions.</span>'
          ]
        },
        {
          heading: '2. THÂN BÀI 1 — ẢNH HƯỞNG (EFFECTS)',
          items: [
            'Câu chủ đề: <span class="master-outline-phrase">This issue can lead to several negative effects.</span>',
            'Ảnh hưởng 1: <span class="master-outline-phrase">One serious impact is that [ảnh hưởng 1 – mệnh đề].</span> → [luận cứ].',
            'Ảnh hưởng 2: <span class="master-outline-phrase">Another consequence is that [ảnh hưởng 2 – mệnh đề].</span> → [luận cứ].',
            'Ảnh hưởng 3: <span class="master-outline-phrase">A further problem is that [ảnh hưởng 3 – mệnh đề].</span> → [luận cứ].'
          ]
        },
        {
          heading: '3. THÂN BÀI 2 — GIẢI PHÁP (SOLUTIONS)',
          items: [
            'Câu chủ đề: <span class="master-outline-phrase">To solve this problem, several measures can be taken.</span>',
            'Giải pháp 1: <span class="master-outline-phrase">One effective solution is to [giải pháp 1 – Vo].</span> → [luận cứ].',
            'Giải pháp 2: <span class="master-outline-phrase">Another possible measure is to [giải pháp 2 – Vo].</span> → [luận cứ].',
            'Giải pháp 3: <span class="master-outline-phrase">Finally, it is important to [giải pháp 3 – Vo].</span> → [luận cứ].'
          ]
        },
        {
          heading: '4. KẾT BÀI (CONCLUSION)',
          items: [
            'Khung kết bài: <span class="master-outline-phrase">In conclusion, [chủ đề – N/NP] can lead to several negative effects and requires practical solutions. By applying suitable measures and paying more attention to this problem, people can help improve the situation in the future. These actions can bring positive changes to both individuals and society.</span>'
          ]
        }
      ]
    },
    causes_only: {
      title: 'DẠNG 2 (B1): CHỈ PHÂN TÍCH NGUYÊN NHÂN',
      rule: 'Bố cục chuẩn <strong>5 đoạn văn</strong> (Mở bài – 3 Thân bài riêng cho 3 nguyên nhân – Kết bài), tối thiểu <strong>250 từ</strong>.',
      blocks: [
        {
          heading: '1. MỞ BÀI (INTRODUCTION)',
          items: [
            'Vấn đề tiêu cực: <span class="master-outline-phrase">In recent years, [chủ đề – N/NP] has become a growing concern in many parts of the world. This problem affects both individuals and society in different ways. This essay will discuss the main causes of this problem.</span>',
            'Xu hướng trung tính: <span class="master-outline-phrase">In recent years, [chủ đề – N/NP] has become increasingly common in many parts of the world. This trend has attracted considerable attention in modern society. This essay will discuss the main reasons for this trend.</span>'
          ]
        },
        {
          heading: '2. THÂN BÀI 1 — NGUYÊN NHÂN 1',
          items: [
            '<span class="master-outline-phrase">One major cause is that [nguyên nhân 1 – mệnh đề].</span> → [Luận cứ 1] → [Luận cứ 2] → [Luận cứ 3].'
          ]
        },
        {
          heading: '3. THÂN BÀI 2 — NGUYÊN NHÂN 2',
          items: [
            '<span class="master-outline-phrase">Another contributing factor is that [nguyên nhân 2 – mệnh đề].</span> → [Luận cứ 1] → [Luận cứ 2] → [Luận cứ 3].'
          ]
        },
        {
          heading: '4. THÂN BÀI 3 — NGUYÊN NHÂN 3',
          items: [
            '<span class="master-outline-phrase">A further reason is that [nguyên nhân 3 – mệnh đề].</span> → [Luận cứ 1] → [Luận cứ 2] → [Luận cứ 3].'
          ]
        },
        {
          heading: '5. KẾT BÀI (CONCLUSION)',
          items: [
            'Vấn đề tiêu cực: <span class="master-outline-phrase">In conclusion, [chủ đề – N/NP] is caused by several factors. By understanding these causes and taking appropriate action, people can help improve the situation in the future. These efforts can bring positive changes to both individuals and society.</span>',
            'Xu hướng trung tính: <span class="master-outline-phrase">In conclusion, [chủ đề – N/NP] has become increasingly common for several reasons. By understanding these reasons, people can better understand the development of this trend. This trend may continue to affect different aspects of life in the future.</span>'
          ]
        }
      ]
    },
    effects_only: {
      title: 'DẠNG 2 (B1): CHỈ PHÂN TÍCH ẢNH HƯỞNG',
      rule: 'Bố cục chuẩn <strong>5 đoạn văn</strong> (Mở bài – 3 Thân bài riêng cho 3 ảnh hưởng – Kết bài), tối thiểu <strong>250 từ</strong>.',
      blocks: [
        {
          heading: '1. MỞ BÀI (INTRODUCTION)',
          items: [
            'Vấn đề tiêu cực: <span class="master-outline-phrase">In recent years, [chủ đề – N/NP] has become a growing concern in many parts of the world. This problem affects both individuals and society in different ways. This essay will discuss its main negative effects.</span>',
            'Xu hướng tích cực: <span class="master-outline-phrase">In recent years, [chủ đề – N/NP] has become an increasingly popular trend in many parts of the world. This trend has brought many benefits to both individuals and society. This essay will discuss its main positive effects.</span>'
          ]
        },
        {
          heading: '2. THÂN BÀI 1 — ẢNH HƯỞNG 1',
          items: [
            '<span class="master-outline-phrase">One major effect is that [ảnh hưởng 1 – mệnh đề].</span> → [Luận cứ 1] → [Luận cứ 2] → [Luận cứ 3].'
          ]
        },
        {
          heading: '3. THÂN BÀI 2 — ẢNH HƯỞNG 2',
          items: [
            '<span class="master-outline-phrase">Another significant impact is that [ảnh hưởng 2 – mệnh đề].</span> → [Luận cứ 1] → [Luận cứ 2] → [Luận cứ 3].'
          ]
        },
        {
          heading: '4. THÂN BÀI 3 — ẢNH HƯỞNG 3',
          items: [
            '<span class="master-outline-phrase">A further result is that [ảnh hưởng 3 – mệnh đề].</span> → [Luận cứ 1] → [Luận cứ 2] → [Luận cứ 3].'
          ]
        },
        {
          heading: '5. KẾT BÀI (CONCLUSION)',
          items: [
            'Vấn đề tiêu cực: <span class="master-outline-phrase">In conclusion, [chủ đề – N/NP] can lead to several negative effects on both individuals and society. These effects can influence different areas of life. Therefore, it is important to pay more attention to this issue.</span>',
            'Xu hướng tích cực: <span class="master-outline-phrase">In conclusion, [chủ đề – N/NP] can bring several positive effects to both individuals and society. These effects can have a positive impact on different areas of life. Therefore, it is important to recognize the benefits of this trend.</span>'
          ]
        }
      ]
    },
    solutions_only: {
      title: 'DẠNG 2 (B1): CHỈ PHÂN TÍCH GIẢI PHÁP',
      rule: 'Bố cục chuẩn <strong>5 đoạn văn</strong> (Mở bài – 3 Thân bài riêng cho 3 giải pháp – Kết bài), tối thiểu <strong>250 từ</strong>.',
      blocks: [
        {
          heading: '1. MỞ BÀI (INTRODUCTION)',
          items: [
            'Giải quyết vấn đề tiêu cực: <span class="master-outline-phrase">In recent years, [chủ đề – N/NP] has become a growing concern in many parts of the world. This problem affects both individuals and society in different ways. This essay will suggest several practical solutions to this problem.</span>',
            'Cải thiện / thúc đẩy lĩnh vực: <span class="master-outline-phrase">In today’s world, [chủ đề – N/NP] has become an important aspect of modern life. However, there are several ways to make improvements in this area. This essay will discuss several practical measures to achieve this goal.</span>'
          ]
        },
        {
          heading: '2. THÂN BÀI 1 — GIẢI PHÁP 1',
          items: [
            '<span class="master-outline-phrase">One effective solution is to [giải pháp 1 – Vo].</span> → [Luận cứ 1] → [Luận cứ 2] → [Luận cứ 3].'
          ]
        },
        {
          heading: '3. THÂN BÀI 2 — GIẢI PHÁP 2',
          items: [
            '<span class="master-outline-phrase">Another possible measure is to [giải pháp 2 – Vo].</span> → [Luận cứ 1] → [Luận cứ 2] → [Luận cứ 3].'
          ]
        },
        {
          heading: '4. THÂN BÀI 3 — GIẢI PHÁP 3',
          items: [
            '<span class="master-outline-phrase">A further approach is to [giải pháp 3 – Vo].</span> → [Luận cứ 1] → [Luận cứ 2] → [Luận cứ 3].'
          ]
        },
        {
          heading: '5. KẾT BÀI (CONCLUSION)',
          items: [
            'Giải quyết vấn đề: <span class="master-outline-phrase">In conclusion, several practical solutions can help address this problem. By applying suitable measures, people can help improve the situation in the future. These efforts can bring positive changes to both individuals and society.</span>',
            'Cải thiện lĩnh vực: <span class="master-outline-phrase">In conclusion, there are several practical ways to improve this area. By taking appropriate actions, individuals and society can achieve significant progress. These efforts can contribute to long-term development and bring lasting benefits to the community.</span>'
          ]
        }
      ]
    },
    opinion: {
      title: 'DẠNG 3 (B1): OPINION ESSAYS (TRÌNH BÀY QUAN ĐIỂM)',
      rule: 'Bố cục chuẩn <strong>5 đoạn văn</strong> (Mở bài – Thân bài 1 – Thân bài 2 – Thân bài 3 – Kết bài), tối thiểu <strong>250 từ</strong>. Trình bày lập trường rõ ràng (Hoàn toàn đồng ý hoặc Hoàn toàn không đồng ý) với 3 lý do riêng biệt.',
      blocks: [
        {
          heading: '1. MỞ BÀI (INTRODUCTION)',
          items: [
            'Giới thiệu vấn đề: <span class="master-outline-phrase">Nowadays, the idea that [quan điểm trong đề bài – mệnh đề] has become a common topic of discussion.</span>',
            'Nêu quan điểm cá nhân: <span class="master-outline-phrase">From my perspective, I completely agree / disagree with this opinion for several important reasons.</span>',
            'Định hướng bài viết: <span class="master-outline-phrase">This essay will present the main arguments supporting my viewpoint.</span>'
          ]
        },
        {
          heading: '2. THÂN BÀI 1 — LÝ DO 1',
          items: [
            'Câu mở đoạn: <span class="master-outline-phrase">The first reason why I agree / disagree with this opinion is that [lý do 1 – mệnh đề].</span>',
            'Phát triển 3–4 câu: Giải thích (<em>This is because... / In fact,...</em>) → Ví dụ (<em>For example,...</em>) → Kết quả (<em>As a result,... / Therefore,...</em>).'
          ]
        },
        {
          heading: '3. THÂN BÀI 2 — LÝ DO 2',
          items: [
            'Câu mở đoạn: <span class="master-outline-phrase">Another important reason is that [lý do 2 – mệnh đề].</span>',
            'Phát triển 3–4 câu bằng giải thích, ví dụ và kết quả cụ thể.'
          ]
        },
        {
          heading: '4. THÂN BÀI 3 — LÝ DO 3',
          items: [
            'Câu mở đoạn: <span class="master-outline-phrase">A further reason supporting my viewpoint is that [lý do 3 – mệnh đề].</span>',
            'Phát triển 3–4 câu nhấn mạnh tác động hoặc ý nghĩa của lý do cuối cùng.'
          ]
        },
        {
          heading: '5. KẾT BÀI (CONCLUSION)',
          items: [
            'Khẳng định lại quan điểm: <span class="master-outline-phrase">In conclusion, I strongly agree / disagree with the idea that [quan điểm trong đề bài – mệnh đề].</span>',
            'Tổng kết lập luận: <span class="master-outline-phrase">The reasons above clearly explain why I support / oppose this viewpoint.</span>',
            'Câu chốt lời khuyên: <span class="master-outline-phrase">Therefore, it is essential that [đối tượng] take this matter into consideration.</span>'
          ]
        }
      ]
    },
    discussion: {
      title: 'DẠNG 4 (B1): DISCUSSION ESSAYS (THẢO LUẬN 2 CHIỀU)',
      rule: 'Bố cục chuẩn <strong>4 đoạn văn</strong> (Mở bài – Thân bài 1: Ý kiến 1 – Thân bài 2: Ý kiến 2 – Kết bài + Quan điểm cá nhân), tối thiểu <strong>250 từ</strong>.',
      blocks: [
        {
          heading: '1. MỞ BÀI (INTRODUCTION)',
          items: [
            'Dẫn nhập chủ đề: <span class="master-outline-phrase">Nowadays, [chủ đề] has become a common topic of discussion.</span>',
            'Nêu 2 luồng quan điểm: <span class="master-outline-phrase">Some people believe that [ý kiến 1 – mệnh đề], while others argue that [ý kiến 2 – mệnh đề].</span>',
            'Định hướng bài viết: <span class="master-outline-phrase">This essay will discuss both views and give my own opinion.</span>'
          ]
        },
        {
          heading: '2. THÂN BÀI 1 — PHÂN TÍCH Ý KIẾN 1',
          items: [
            'Câu chủ đề đoạn 1: <span class="master-outline-phrase">On the one hand, it is argued that [ý kiến 1 – mệnh đề].</span>',
            'Phát triển bằng các lập luận giải thích, ví dụ minh họa và kết quả cụ thể.'
          ]
        },
        {
          heading: '3. THÂN BÀI 2 — PHÂN TÍCH Ý KIẾN 2',
          items: [
            'Câu chủ đề đoạn 2: <span class="master-outline-phrase">On the other hand, it is believed that [ý kiến 2 – mệnh đề].</span>',
            'Phát triển quan điểm đối lập bằng lập luận, ví dụ và phân tích cân bằng.'
          ]
        },
        {
          heading: '4. KẾT BÀI (CONCLUSION)',
          items: [
            'Tóm tắt 2 quan điểm: <span class="master-outline-phrase">In conclusion, both views have their own reasons.</span>',
            'Nêu quan điểm cá nhân: <span class="master-outline-phrase">However, I believe that [quan điểm cá nhân – mệnh đề] because [lý do ngắn gọn – mệnh đề].</span>',
            'Câu chốt: <span class="master-outline-phrase">Therefore, it is important that people consider both views carefully.</span>'
          ]
        }
      ]
    }
  };

  const MASTER_ESSAY_OUTLINES_B2 = {
    adv_disadv: {
      title: 'DẠNG 1 (B2): THUẬN LỢI & BẤT LỢI',
      rule: 'Bố cục chuẩn <strong>4 đoạn văn</strong> (Mở bài – Thân bài 1: Advantages – Thân bài 2: Disadvantages – Kết bài), tối thiểu <strong>250 từ</strong>. Mỗi thân bài triển khai 2–3 luận điểm; mỗi luận điểm có <strong>2 luận cứ</strong> phân tích sâu sắc.',
      blocks: [
        {
          heading: '1. MỞ BÀI (INTRODUCTION)',
          items: [
            'Khung mở bài chuẩn B2: <span class="master-outline-phrase">In recent years, [chủ đề - danh từ / cụm danh từ] has become increasingly prevalent in modern society. Although it brings certain benefits, there are also some negative aspects. This essay will examine both the advantages and disadvantages.</span>'
          ]
        },
        {
          heading: '2. THÂN BÀI 1 — ADVANTAGES (PHÂN TÍCH LỢI ÍCH)',
          items: [
            'Câu chủ đề: <span class="master-outline-phrase">On the one hand, [chủ đề - danh từ / cụm danh từ] offers several advantages.</span>',
            'Lợi ích 1: <span class="master-outline-phrase">One major benefit is that [lợi ích 1 – mệnh đề].</span> → [luận cứ 1] → [luận cứ 2].',
            'Lợi ích 2: <span class="master-outline-phrase">Another positive aspect is that [lợi ích 2 – mệnh đề].</span> → [luận cứ 1] → [luận cứ 2].',
            'Lợi ích 3: <span class="master-outline-phrase">A further advantage to consider is that [lợi ích 3 – mệnh đề].</span> → [luận cứ 1] → [luận cứ 2].'
          ]
        },
        {
          heading: '3. THÂN BÀI 2 — DISADVANTAGES (PHÂN TÍCH BẤT LỢI)',
          items: [
            'Câu chủ đề: <span class="master-outline-phrase">On the other hand, there are some disadvantages that should be considered.</span>',
            'Bất lợi 1: <span class="master-outline-phrase">One possible drawback is that [bất lợi 1 – mệnh đề].</span> → [luận cứ 1] → [luận cứ 2].',
            'Bất lợi 2: <span class="master-outline-phrase">Another negative aspect is that [bất lợi 2 – mệnh đề].</span> → [luận cứ 1] → [luận cứ 2].',
            'Bất lợi 3: <span class="master-outline-phrase">A further concern is that [bất lợi 3 – mệnh đề].</span> → [luận cứ 1] → [luận cứ 2].'
          ]
        },
        {
          heading: '4. KẾT BÀI (CONCLUSION)',
          items: [
            'Khung kết bài chuẩn B2: <span class="master-outline-phrase">In conclusion, [chủ đề - danh từ / cụm danh từ] has both positive and negative aspects that should not be overlooked. While it offers certain benefits, its potential drawbacks may also have significant implications. Therefore, a balanced consideration of both aspects is essential.</span>'
          ]
        }
      ]
    },
    adv_only: {
      title: 'DẠNG 1 (B2): CHỈ PHÂN TÍCH THUẬN LỢI',
      rule: 'Bố cục chuẩn <strong>5 đoạn văn</strong> (Mở bài – Thân bài 1 – Thân bài 2 – Thân bài 3 – Kết bài), tối thiểu <strong>250 từ</strong>. Mỗi thân bài phát triển sâu 1 lợi ích với <strong>3–4 luận cứ</strong>.',
      blocks: [
        {
          heading: '1. MỞ BÀI (INTRODUCTION)',
          items: [
            'Khung mở bài chuẩn B2: <span class="master-outline-phrase">In recent years, [chủ đề - danh từ / cụm danh từ] has become increasingly prevalent in modern society. This has led to a range of benefits across different contexts. This essay will focus on the main advantages associated with it.</span>'
          ]
        },
        {
          heading: '2. THÂN BÀI 1 — LỢI ÍCH 1',
          items: [
            '<span class="master-outline-phrase">One major benefit is that [lợi ích 1 – mệnh đề].</span> → [Luận cứ 1] → [Luận cứ 2] → [Luận cứ 3] → [Luận cứ 4].'
          ]
        },
        {
          heading: '3. THÂN BÀI 2 — LỢI ÍCH 2',
          items: [
            '<span class="master-outline-phrase">Another positive aspect is that [lợi ích 2 – mệnh đề].</span> → [Luận cứ 1] → [Luận cứ 2] → [Luận cứ 3] → [Luận cứ 4].'
          ]
        },
        {
          heading: '4. THÂN BÀI 3 — LỢI ÍCH 3',
          items: [
            '<span class="master-outline-phrase">A further advantage is that [lợi ích 3 – mệnh đề].</span> → [Luận cứ 1] → [Luận cứ 2] → [Luận cứ 3] → [Luận cứ 4].'
          ]
        },
        {
          heading: '5. KẾT BÀI (CONCLUSION)',
          items: [
            'Khung kết bài chuẩn B2: <span class="master-outline-phrase">In conclusion, [chủ đề - danh từ / cụm danh từ] offers several notable advantages. These benefits can have a positive influence on individuals and society in various ways. Overall, its positive contributions highlight the importance of [chủ đề - danh từ / cụm danh từ] in modern life.</span>'
          ]
        }
      ]
    },
    causes_solutions: {
      title: 'DẠNG 2 (B2): NGUYÊN NHÂN & GIẢI PHÁP',
      rule: 'Bố cục chuẩn <strong>4 đoạn văn</strong> (Mở bài – Thân bài 1: Causes – Thân bài 2: Solutions – Kết bài), tối thiểu <strong>250 từ</strong>. Mỗi ý kèm 2 luận cứ rõ ràng.',
      blocks: [
        {
          heading: '1. MỞ BÀI (INTRODUCTION)',
          items: [
            'Khung mở bài: <span class="master-outline-phrase">In recent years, [chủ đề - danh từ/cụm danh từ] has become a growing concern in many parts of the world. This issue has created several challenges for both individuals and society. This essay will examine the main causes of this problem and propose practical solutions.</span>'
          ]
        },
        {
          heading: '2. THÂN BÀI 1 — CAUSES (NGUYÊN NHÂN)',
          items: [
            'Câu chủ đề: <span class="master-outline-phrase">There are several factors that contribute to the development of this problem.</span>',
            'Nguyên nhân 1: <span class="master-outline-phrase">One major cause is that [nguyên nhân 1 – mệnh đề].</span> → [luận cứ 1] → [luận cứ 2].',
            'Nguyên nhân 2: <span class="master-outline-phrase">Another contributing factor is that [nguyên nhân 2 – mệnh đề].</span> → [luận cứ 1] → [luận cứ 2].',
            'Nguyên nhân 3: <span class="master-outline-phrase">A further reason is that [nguyên nhân 3 – mệnh đề].</span> → [luận cứ 1] → [luận cứ 2].'
          ]
        },
        {
          heading: '3. THÂN BÀI 2 — SOLUTIONS (GIẢI PHÁP)',
          items: [
            'Câu chủ đề: <span class="master-outline-phrase">To address this problem, several practical solutions can be implemented.</span>',
            'Giải pháp 1: <span class="master-outline-phrase">One effective solution is to [giải pháp 1 – Vo].</span> → [luận cứ 1] → [luận cứ 2].',
            'Giải pháp 2: <span class="master-outline-phrase">Another possible measure is to [giải pháp 2 – Vo].</span> → [luận cứ 1] → [luận cứ 2].',
            'Giải pháp 3: <span class="master-outline-phrase">Finally, it is necessary to [giải pháp 3 – Vo].</span> → [luận cứ 1] → [luận cứ 2].'
          ]
        },
        {
          heading: '4. KẾT BÀI (CONCLUSION)',
          items: [
            'Kết bài an toàn (khi ít thời gian): <span class="master-outline-phrase">In conclusion, [chủ đề] stems from several underlying factors and requires appropriate action. By tackling the main causes, it is possible to improve the current situation. This would help bring about positive changes in the long term.</span>',
            'Kết bài ứng dụng (khi đủ thời gian): <span class="master-outline-phrase">In conclusion, [chủ đề] is primarily driven by [NN 1 - N/NP], [NN 2 - N/NP], and [NN 3 - N/NP]. To tackle this challenge, practical measures such as [GP 1 - V-ing], [GP 2 - V-ing], and [GP 3 - V-ing] should be implemented. These efforts would help improve the situation and bring about lasting benefits.</span>'
          ]
        }
      ]
    },
    causes_effects: {
      title: 'DẠNG 2 (B2): NGUYÊN NHÂN & ẢNH HƯỞNG',
      rule: 'Bố cục chuẩn <strong>4 đoạn văn</strong> (Mở bài – Thân bài 1: Causes – Thân bài 2: Effects – Kết bài), tối thiểu <strong>250 từ</strong>.',
      blocks: [
        {
          heading: '1. MỞ BÀI (INTRODUCTION)',
          items: [
            'Khung mở bài: <span class="master-outline-phrase">In recent years, [chủ đề - danh từ/cụm danh từ] has become a growing concern in many parts of the world. This issue has created several challenges for both individuals and society. This essay will examine the main causes of this problem and discuss its possible effects.</span>'
          ]
        },
        {
          heading: '2. THÂN BÀI 1 — CAUSES (NGUYÊN NHÂN)',
          items: [
            'Câu chủ đề: <span class="master-outline-phrase">There are several factors that contribute to the development of this problem.</span>',
            'Nguyên nhân 1: <span class="master-outline-phrase">One major cause is that [nguyên nhân 1 – mệnh đề].</span> → [luận cứ 1] → [luận cứ 2].',
            'Nguyên nhân 2: <span class="master-outline-phrase">Another contributing factor is that [nguyên nhân 2 – mệnh đề].</span> → [luận cứ 1] → [luận cứ 2].',
            'Nguyên nhân 3: <span class="master-outline-phrase">A further reason is that [nguyên nhân 3 – mệnh đề].</span> → [luận cứ 1] → [luận cứ 2].'
          ]
        },
        {
          heading: '3. THÂN BÀI 2 — EFFECTS (ẢNH HƯỞNG)',
          items: [
            'Câu chủ đề: <span class="master-outline-phrase">This situation can have several significant effects on individuals and society.</span>',
            'Ảnh hưởng 1: <span class="master-outline-phrase">One negative effect is that [ảnh hưởng 1 – mệnh đề].</span> → [luận cứ 1] → [luận cứ 2].',
            'Ảnh hưởng 2: <span class="master-outline-phrase">Another serious impact is that [ảnh hưởng 2 – mệnh đề].</span> → [luận cứ 1] → [luận cứ 2].',
            'Ảnh hưởng 3: <span class="master-outline-phrase">A further consequence is that [ảnh hưởng 3 – mệnh đề].</span> → [luận cứ 1] → [luận cứ 2].'
          ]
        },
        {
          heading: '4. KẾT BÀI (CONCLUSION)',
          items: [
            'Kết bài an toàn: <span class="master-outline-phrase">In conclusion, [chủ đề] stems from several underlying factors and can have negative effects on both individuals and society. Understanding these causes and their consequences is essential to addressing the problem effectively. Appropriate action can help improve the situation in the long term.</span>',
            'Kết bài ứng dụng: <span class="master-outline-phrase">In conclusion, [chủ đề] is mainly caused by [NN 1], [NN 2], and [NN 3]. These factors can lead to several negative effects on individuals and society, including [AH 1], [AH 2], and [AH 3]. Understanding the link between these causes and their consequences is essential to addressing the problem in the long term.</span>'
          ]
        }
      ]
    },
    effects_solutions: {
      title: 'DẠNG 2 (B2): ẢNH HƯỞNG & GIẢI PHÁP',
      rule: 'Bố cục chuẩn <strong>4 đoạn văn</strong> (Mở bài – Thân bài 1: Effects – Thân bài 2: Solutions – Kết bài), tối thiểu <strong>250 từ</strong>.',
      blocks: [
        {
          heading: '1. MỞ BÀI (INTRODUCTION)',
          items: [
            'Khung mở bài: <span class="master-outline-phrase">In recent years, [chủ đề - danh từ/cụm danh từ] has become a growing concern in many parts of the world. This issue has created several challenges for both individuals and society. This essay will examine the main effects of this problem and suggest possible solutions.</span>'
          ]
        },
        {
          heading: '2. THÂN BÀI 1 — EFFECTS (ẢNH HƯỞNG)',
          items: [
            'Câu chủ đề: <span class="master-outline-phrase">This situation can have several significant effects on individuals and society.</span>',
            'Ảnh hưởng 1: <span class="master-outline-phrase">One negative effect is that [ảnh hưởng 1 – mệnh đề].</span> → [luận cứ 1] → [luận cứ 2].',
            'Ảnh hưởng 2: <span class="master-outline-phrase">Another serious impact is that [ảnh hưởng 2 – mệnh đề].</span> → [luận cứ 1] → [luận cứ 2].',
            'Ảnh hưởng 3: <span class="master-outline-phrase">A further consequence is that [ảnh hưởng 3 – mệnh đề].</span> → [luận cứ 1] → [luận cứ 2].'
          ]
        },
        {
          heading: '3. THÂN BÀI 2 — SOLUTIONS (GIẢI PHÁP)',
          items: [
            'Câu chủ đề: <span class="master-outline-phrase">To address this problem, several practical solutions can be implemented.</span>',
            'Giải pháp 1: <span class="master-outline-phrase">One effective solution is to [giải pháp 1 – Vo].</span> → [luận cứ 1] → [luận cứ 2].',
            'Giải pháp 2: <span class="master-outline-phrase">Another possible measure is to [giải pháp 2 – Vo].</span> → [luận cứ 1] → [luận cứ 2].',
            'Giải pháp 3: <span class="master-outline-phrase">Finally, it is necessary to [giải pháp 3 – Vo].</span> → [luận cứ 1] → [luận cứ 2].'
          ]
        },
        {
          heading: '4. KẾT BÀI (CONCLUSION)',
          items: [
            'Kết bài an toàn: <span class="master-outline-phrase">In conclusion, [chủ đề] can have several negative effects on individuals and society and requires practical solutions. Implementing appropriate measures is essential to addressing these consequences. This would help improve the situation in the long term.</span>',
            'Kết bài ứng dụng: <span class="master-outline-phrase">In conclusion, [chủ đề] can lead to several negative consequences for both individuals and society, including [AH 1], [AH 2], and [AH 3]. To address these problems, practical measures such as [GP 1 - V-ing], [GP 2 - V-ing], and [GP 3 - V-ing] should be implemented. These efforts would help improve the situation and bring about positive changes in the long term.</span>'
          ]
        }
      ]
    },
    causes_only: {
      title: 'DẠNG 2 (B2): CHỈ PHÂN TÍCH NGUYÊN NHÂN',
      rule: 'Bố cục chuẩn <strong>5 đoạn văn</strong> (Mở bài – Thân bài 1 – Thân bài 2 – Thân bài 3 – Kết bài), tối thiểu <strong>250 từ</strong>. Mỗi thân bài phân tích sâu 1 nguyên nhân với 3–4 luận cứ.',
      blocks: [
        {
          heading: '1. MỞ BÀI (INTRODUCTION)',
          items: [
            'Vấn đề tiêu cực: <span class="master-outline-phrase">In recent years, [chủ đề - danh từ/cụm danh từ] has become a growing concern in many parts of the world. This issue has attracted considerable attention due to its negative impact on individuals and society. This essay will examine the main causes of this problem.</span>',
            'Xu hướng trung tính: <span class="master-outline-phrase">In recent years, [chủ đề - danh từ/cụm danh từ] has become increasingly common in modern society. This trend has attracted considerable attention from the public. This essay will examine the main reasons behind this trend.</span>'
          ]
        },
        {
          heading: '2. THÂN BÀI 1 — NGUYÊN NHÂN 1',
          items: [
            '<span class="master-outline-phrase">One major cause is that [nguyên nhân 1 – mệnh đề].</span> → [luận cứ 1] → [luận cứ 2] → [luận cứ 3] → [luận cứ 4].'
          ]
        },
        {
          heading: '3. THÂN BÀI 2 — NGUYÊN NHÂN 2',
          items: [
            '<span class="master-outline-phrase">Another contributing factor is that [nguyên nhân 2 – mệnh đề].</span> → [luận cứ 1] → [luận cứ 2] → [luận cứ 3] → [luận cứ 4].'
          ]
        },
        {
          heading: '4. THÂN BÀI 3 — NGUYÊN NHÂN 3',
          items: [
            '<span class="master-outline-phrase">A further reason is that [nguyên nhân 3 – mệnh đề].</span> → [luận cứ 1] → [luận cứ 2] → [luận cứ 3] → [luận cứ 4].'
          ]
        },
        {
          heading: '5. KẾT BÀI (CONCLUSION)',
          items: [
            'Vấn đề tiêu cực: <span class="master-outline-phrase">In conclusion, [chủ đề] can be attributed to several underlying factors. These causes help explain why this issue has become a serious concern for individuals and society. A clear understanding of these factors provides a better insight into the problem.</span>',
            'Xu hướng trung tính: <span class="master-outline-phrase">In conclusion, [chủ đề] can be explained by several underlying factors. These factors help clarify why this trend has emerged and become increasingly common. Understanding these reasons provides a clearer picture of this development.</span>'
          ]
        }
      ]
    },
    effects_only: {
      title: 'DẠNG 2 (B2): CHỈ PHÂN TÍCH ẢNH HƯỞNG',
      rule: 'Bố cục chuẩn <strong>5 đoạn văn</strong> (Mở bài – Thân bài 1 – Thân bài 2 – Thân bài 3 – Kết bài), tối thiểu <strong>250 từ</strong>. Mỗi thân bài phân tích sâu 1 ảnh hưởng với 3–4 luận cứ.',
      blocks: [
        {
          heading: '1. MỞ BÀI (INTRODUCTION)',
          items: [
            'Vấn đề tiêu cực: <span class="master-outline-phrase">In recent years, [chủ đề - danh từ/cụm danh từ] has become a growing concern in many parts of the world. This issue has created several challenges for both individuals and society. This essay will examine the main effects of this problem.</span>',
            'Xu hướng trung tính: <span class="master-outline-phrase">In recent years, [chủ đề - danh từ/cụm danh từ] has become increasingly common in modern society. This trend has attracted considerable attention from the public. This essay will examine the main effects of this trend.</span>'
          ]
        },
        {
          heading: '2. THÂN BÀI 1 — ẢNH HƯỞNG 1',
          items: [
            '<span class="master-outline-phrase">One major effect is that [ảnh hưởng 1 – mệnh đề].</span> → [luận cứ 1] → [luận cứ 2] → [luận cứ 3] → [luận cứ 4].'
          ]
        },
        {
          heading: '3. THÂN BÀI 2 — ẢNH HƯỞNG 2',
          items: [
            '<span class="master-outline-phrase">Another significant impact is that [ảnh hưởng 2 – mệnh đề].</span> → [luận cứ 1] → [luận cứ 2] → [luận cứ 3] → [luận cứ 4].'
          ]
        },
        {
          heading: '4. THÂN BÀI 3 — ẢNH HƯỞNG 3',
          items: [
            '<span class="master-outline-phrase">A further consequence is that [ảnh hưởng 3 – mệnh đề].</span> → [luận cứ 1] → [luận cứ 2] → [luận cứ 3] → [luận cứ 4].'
          ]
        },
        {
          heading: '5. KẾT BÀI (CONCLUSION)',
          items: [
            'Vấn đề tiêu cực: <span class="master-outline-phrase">In conclusion, [chủ đề] can have several negative effects on both individuals and society. These consequences can affect various aspects of people\'s lives and should not be overlooked. Understanding these impacts provides a clearer picture of the seriousness of this issue.</span>',
            'Xu hướng trung tính: <span class="master-outline-phrase">In conclusion, [chủ đề] can have several significant effects on individuals and society. These impacts can influence various aspects of people\'s lives in different ways. Understanding these effects provides a clearer picture of this development.</span>'
          ]
        }
      ]
    },
    solutions_only: {
      title: 'DẠNG 2 (B2): CHỈ PHÂN TÍCH GIẢI PHÁP',
      rule: 'Bố cục chuẩn <strong>5 đoạn văn</strong> (Mở bài – Thân bài 1 – Thân bài 2 – Thân bài 3 – Kết bài), tối thiểu <strong>250 từ</strong>. Mỗi thân bài phân tích sâu 1 giải pháp với 3–4 luận cứ.',
      blocks: [
        {
          heading: '1. MỞ BÀI (INTRODUCTION)',
          items: [
            'Giải quyết vấn đề tiêu cực: <span class="master-outline-phrase">In recent years, [chủ đề - danh từ/cụm danh từ] has become a growing concern in many parts of the world. This issue has created several challenges for both individuals and society. This essay will suggest several practical solutions to address this problem.</span>',
            'Cải thiện / thúc đẩy phát triển: <span class="master-outline-phrase">In recent years, [chủ đề - danh từ/cụm danh từ] has become increasingly important in modern society. Achieving this goal requires appropriate measures and considerable effort. This essay will suggest several practical ways to achieve this goal.</span>'
          ]
        },
        {
          heading: '2. THÂN BÀI 1 — GIẢI PHÁP 1',
          items: [
            '<span class="master-outline-phrase">One effective step is to [giải pháp 1 – Vo].</span> → [luận cứ 1] → [luận cứ 2] → [luận cứ 3] → [luận cứ 4].'
          ]
        },
        {
          heading: '3. THÂN BÀI 2 — GIẢI PHÁP 2',
          items: [
            '<span class="master-outline-phrase">Another possible measure is to [giải pháp 2 – Vo].</span> → [luận cứ 1] → [luận cứ 2] → [luận cứ 3] → [luận cứ 4].'
          ]
        },
        {
          heading: '4. THÂN BÀI 3 — GIẢI PHÁP 3',
          items: [
            '<span class="master-outline-phrase">A further approach is to [giải pháp 3 – Vo].</span> → [luận cứ 1] → [luận cứ 2] → [luận cứ 3] → [luận cứ 4].'
          ]
        },
        {
          heading: '5. KẾT BÀI (CONCLUSION)',
          items: [
            'Giải quyết vấn đề tiêu cực: <span class="master-outline-phrase">In conclusion, [chủ đề] can be addressed through several practical measures. Implementing these solutions can help reduce the negative effects of this problem and improve the current situation. Consistent efforts are essential to achieving long-term improvements.</span>',
            'Cải thiện / thúc đẩy: <span class="master-outline-phrase">In conclusion, [chủ đề] can be [improved / promoted / protected / preserved] through several practical measures. These approaches can bring significant benefits to both individuals and society. Therefore, consistent efforts are essential to achieving long-term progress.</span>'
          ]
        }
      ]
    },
    opinion: {
      title: 'DẠNG 3 (B2): OPINION ESSAYS (TRÌNH BÀY QUAN ĐIỂM)',
      rule: 'Bố cục chuẩn <strong>5 đoạn văn</strong> (Mở bài – Thân bài 1 – Thân bài 2 – Thân bài 3 – Kết bài), tối thiểu <strong>250 từ</strong>. Trình bày lập trường rõ ràng (Hoàn toàn đồng ý hoặc Hoàn toàn không đồng ý) với 3 lý do phát triển sâu (4–6 câu mỗi thân bài).',
      blocks: [
        {
          heading: '1. MỞ BÀI (INTRODUCTION)',
          items: [
            'Khung mở bài chuẩn B2: <span class="master-outline-phrase">In recent years, the idea that [quan điểm trong đề bài – mệnh đề] has attracted considerable public attention and discussion. From my perspective, I completely agree / disagree with this opinion for several important reasons. This essay will present the main arguments supporting my viewpoint.</span>'
          ]
        },
        {
          heading: '2. THÂN BÀI 1 — LÝ DO 1',
          items: [
            'Câu mở đoạn: <span class="master-outline-phrase">The first reason why I agree / disagree with this opinion is that [lý do 1 – mệnh đề].</span>',
            'Phát triển 4–6 câu: Giải thích và làm rõ lý do bằng lập luận, ví dụ hoặc dẫn chứng thuyết phục.'
          ]
        },
        {
          heading: '3. THÂN BÀI 2 — LÝ DO 2',
          items: [
            'Câu mở đoạn: <span class="master-outline-phrase">Another important reason is that [lý do 2 – mệnh đề].</span>',
            'Phát triển 4–6 câu: Tiếp tục phân tích và mở rộng ý bằng giải thích hoặc ví dụ cụ thể.'
          ]
        },
        {
          heading: '4. THÂN BÀI 3 — LÝ DO 3',
          items: [
            'Câu mở đoạn: <span class="master-outline-phrase">A further reason supporting my viewpoint is that [lý do 3 – mệnh đề].</span>',
            'Phát triển 4–6 câu: Phát triển lý do cuối cùng và nhấn mạnh tác động hoặc ý nghĩa của vấn đề.'
          ]
        },
        {
          heading: '5. KẾT BÀI (CONCLUSION)',
          items: [
            'Khung kết bài chuẩn B2: <span class="master-outline-phrase">In conclusion, I strongly agree / disagree with the idea that [quan điểm trong đề bài – mệnh đề]. The arguments presented above clearly explain why I support / oppose this viewpoint. Therefore, I believe that this perspective should be carefully considered in modern society.</span>'
          ]
        }
      ]
    },
    discussion: {
      title: 'DẠNG 4 (B2): DISCUSSION ESSAYS (THẢO LUẬN 2 CHIỀU)',
      rule: 'Bố cục chuẩn <strong>4 đoạn văn</strong> (Mở bài – Thân bài 1: Ý kiến 1 – Thân bài 2: Ý kiến 2 – Kết bài + Quan điểm cá nhân), tối thiểu <strong>250 từ</strong>. Mỗi thân bài phân tích sâu khoảng 6–8 câu.',
      blocks: [
        {
          heading: '1. MỞ BÀI (INTRODUCTION)',
          items: [
            'Khung mở bài chuẩn B2: <span class="master-outline-phrase">In recent years, [chủ đề] has become a subject of considerable debate. Some people believe that [ý kiến 1 – mệnh đề], while others argue that [ý kiến 2 – mệnh đề]. This essay will discuss both perspectives and present my personal viewpoint.</span>'
          ]
        },
        {
          heading: '2. THÂN BÀI 1 — PHÂN TÍCH Ý KIẾN 1',
          items: [
            'Câu chủ đề đoạn 1: <span class="master-outline-phrase">On the one hand, it is argued that [ý kiến 1 – mệnh đề].</span>',
            'Phân tích và phát triển quan điểm thứ nhất bằng giải thích, ví dụ hoặc dẫn chứng phù hợp (khoảng 6–8 câu).'
          ]
        },
        {
          heading: '3. THÂN BÀI 2 — PHÂN TÍCH Ý KIẾN 2',
          items: [
            'Câu chủ đề đoạn 2: <span class="master-outline-phrase">On the other hand, it is believed that [ý kiến 2 – mệnh đề].</span>',
            'Phân tích quan điểm đối lập bằng các lập luận và ví dụ phù hợp (khoảng 6–8 câu).'
          ]
        },
        {
          heading: '4. KẾT BÀI (CONCLUSION)',
          items: [
            'Khung kết bài chuẩn B2: <span class="master-outline-phrase">In conclusion, both sides of the argument present valid points. However, I personally believe that [quan điểm cá nhân – mệnh đề] because [lý do ngắn gọn – mệnh đề]. Therefore, people should carefully consider both perspectives before forming a final opinion.</span>'
          ]
        }
      ]
    }
  };

  window.openMasterOutlineModal = function () {
    // Respect active Exam Mode lock for students
    const isTeacher = (() => {
      try {
        const cls = (sessionStorage.getItem('current_user_class') || '').toUpperCase();
        const name = sessionStorage.getItem('current_user_name') || '';
        return cls === 'GV' || cls === 'TEACHER' || cls === 'ADMIN' ||
          (typeof checkIsTeacher === 'function' && checkIsTeacher(name, cls, ''));
      } catch (e) { return false; }
    })();

    if (typeof isExamModeActive === 'function' && isExamModeActive() && !isTeacher) {
      if (typeof showToast === 'function') {
        showToast('🔒 Phòng thi đang khóa chế độ tập trung — Bạn chỉ có thể bấm "Xem đề đầy đủ" trong lúc làm bài!', 'warning');
      }
      return;
    }

    const modal = document.getElementById('masterOutlineModalOverlay');
    const titleEl = document.getElementById('modal-master-outline-title');
    const bodyEl = document.getElementById('modal-master-outline-body');
    if (!modal || !bodyEl) return;

    const catId = (typeof currentCategory !== 'undefined' && currentCategory && currentCategory.id) ? currentCategory.id : 1;
    const topicObj = (typeof currentTopic !== 'undefined' && currentTopic) ? currentTopic : null;
    const outlineKey = detectMasterOutlineKey(catId, topicObj);
    const bank = PRO_IS_B2 ? MASTER_ESSAY_OUTLINES_B2 : MASTER_ESSAY_OUTLINES_B1;
    const outline = bank[outlineKey] || bank.adv_disadv;

    if (titleEl) {
      titleEl.innerHTML = `<i class="fa-solid fa-graduation-cap" style="color: var(--accent-primary);"></i> ${outline.title}`;
    }

    bodyEl.innerHTML = `
      <div style="background: rgba(99, 102, 241, 0.08); border-left: 4px solid #6366f1; padding: 0.75rem 1rem; border-radius: 8px; margin-bottom: 1rem; font-size: 0.86rem; line-height: 1.55;">
        <strong><i class="fa-solid fa-lightbulb" style="color: #f59e0b;"></i> Khung dàn ý chuẩn VSTEP (${PRO_LEVEL_LABEL} — Miss Nguyet):</strong>
        ${outline.rule}
      </div>
      ${outline.blocks.map(b => `
        <div class="master-outline-block">
          <h4><i class="fa-solid fa-bookmark"></i> ${b.heading}</h4>
          <ul>
            ${b.items.map(it => `<li>${it}</li>`).join('')}
          </ul>
        </div>
      `).join('')}
    `;
    modal.classList.add('active');
    playPopSound();
  };

  window.closeMasterOutlineModal = function () {
    const modal = document.getElementById('masterOutlineModalOverlay');
    if (modal) modal.classList.remove('active');
  };

  // Official VSTEP Writing Task 2 Rubric Modal
  const VSTEP_TASK2_RUBRIC = [
    { band: 10, level: 'C1+', color: '#10b981', tf: 'Trả lời toàn diện mọi yêu cầu đề bài; lập luận sắc bén, phát triển ý sâu sắc, có dẫn chứng thuyết phục và nhất quán.', org: 'Bố cục logic tuyệt đối; sử dụng linh hoạt và tự nhiên đa dạng từ nối, phép liên kết và chia đoạn học thuật.', voc: 'Vốn từ học thuật phong phú, dùng từ hiếm và collocations chính xác, tự nhiên; hầu như không mắc lỗi từ vựng.', gra: 'Sử dụng linh hoạt đa dạng cấu trúc câu phức, đảo ngữ, mệnh đề phân từ; câu văn hoàn hảo, chỉ 1–2 lỗi nhỏ không đáng kể.' },
    { band: 9, level: 'C1', color: '#10b981', tf: 'Đáp ứng đầy đủ và hiệu quả yêu cầu đề; luận điểm rõ ràng, phát triển chi tiết và bám sát trọng tâm.', org: 'Tổ chức ý mạch lạc, liên kết đoạn mượt mà bằng nhiều phương tiện kết nối học thuật hiệu quả.', voc: 'Sử dụng đa dạng từ vựng học thuật và collocations chính xác; thỉnh thoảng có sai sót nhỏ không ảnh hưởng nghĩa.', gra: 'Dùng tốt nhiều cấu trúc câu đơn và phức chính xác; đa số các câu hoàn toàn không có lỗi ngữ pháp.' },
    { band: 8, level: 'B2+', color: '#6366f1', tf: 'Bao quát đầy đủ các yêu cầu đề bài; quan điểm rõ ràng, hầu hết luận điểm được phát triển tốt (1–2 ý có thể mở rộng thêm).', org: 'Sắp xếp ý logic theo bố cục 4 đoạn chuẩn; dùng từ nối đa dạng và phù hợp, đôi chỗ còn hơi lạm dụng hoặc lặp.', voc: 'Vốn từ vựng tốt, có sử dụng một số từ học thuật/collocations phù hợp; lỗi nhỏ không gây cản trở hiểu nghĩa.', gra: 'Kiểm soát tốt cả câu đơn và câu phức; phần lớn các câu đúng ngữ pháp, lỗi hiếm và không gây hiểu nhầm.' },
    { band: 7, level: 'B2', color: '#6366f1', tf: 'Đáp ứng các yêu cầu chính của đề bài; lập trường rõ ràng, các luận điểm chính được trình bày đầy đủ dù một số chi tiết chưa thật sâu.', org: 'Tổ chức thông tin mạch lạc; dùng từ nối đúng trong và giữa các câu, đôi lúc chuyển ý chưa thật mượt.', voc: 'Vốn từ đủ rộng để diễn đạt chủ đề; có cố gắng dùng từ ít phổ biến hơn dù đôi chỗ chưa thật chuẩn xác.', gra: 'Kết hợp tương đối hiệu quả câu đơn và câu phức; vẫn có lỗi ngữ pháp nhưng hiếm khi gây hiểu nhầm.' },
    { band: 6, level: 'B1+', color: '#f59e0b', tf: 'Đáp ứng hầu hết yêu cầu đề bài (đủ mốc 250 từ); nêu được ý chính nhưng một vài phần triển khai còn chung chung hoặc lặp ý.', org: 'Bố cục nhìn chung rõ ràng; dùng được các từ nối quen thuộc (Firstly, Secondly, However, In conclusion) nhưng còn hạn chế.', voc: 'Vốn từ đủ để diễn đạt ý cơ bản; có thử dùng từ nâng cao nhưng hay mắc lỗi kết hợp từ (collocation) hoặc chính tả.', gra: 'Sử dụng đúng các câu đơn và cố gắng viết câu phức nhưng đôi lúc còn lỗi chia thì, mạo từ hoặc cấu trúc.' },
    { band: 5, level: 'B1', color: '#f59e0b', tf: 'Đáp ứng một phần yêu cầu đề; luận điểm còn đơn giản, đôi chỗ thiếu rõ ràng hoặc hơi thiếu độ dài quy định.', org: 'Có chia đoạn và sắp xếp ý tương đối hợp lý; dùng các từ nối cơ bản nhưng đôi lúc dùng sai ngữ cảnh.', voc: 'Vốn từ ở mức vừa đủ, có xu hướng lặp lại một số từ quen thuộc; lỗi từ vựng đôi lúc làm người đọc khó hiểu nhẹ.', gra: 'Kiểm soát khá tốt câu đơn; thử viết câu phức nhưng thường sai; lỗi ngữ pháp xuất hiện nhưng vẫn hiểu được ý chính.' },
    { band: 4, level: 'Dưới B1', color: '#ef4444', tf: 'Chỉ trả lời một phần nhỏ yêu cầu đề; ý rời rạc, lặp lại hoặc chưa rõ quan điểm, thường thiếu số từ đáng kể.', org: 'Có tổ chức sơ bộ nhưng mạch ý còn rối; từ nối nghèo nàn và lặp đi lặp lại.', voc: 'Chỉ dùng được từ vựng cơ bản; lỗi chính tả và dùng từ sai gây khó khăn cho việc đọc hiểu.', gra: 'Chỉ kiểm soát được một số mẫu câu đơn giản; lỗi ngữ pháp xuất hiện nhiều và ảnh hưởng rõ đến nghĩa.' }
  ];

  window.openRubricModal = function (filterKey) {
    const modal = document.getElementById('vstepRubricModalOverlay');
    if (!modal) return;
    proState.activeRubricTab = filterKey || 'all';
    renderRubricModalBody();
    modal.classList.add('active');
    playPopSound();
  };

  window.closeRubricModal = function () {
    const modal = document.getElementById('vstepRubricModalOverlay');
    if (modal) modal.classList.remove('active');
  };

  window.switchRubricTab = function (tabKey) {
    proState.activeRubricTab = tabKey;
    renderRubricModalBody();
  };

  function renderRubricModalBody() {
    const container = document.getElementById('modal-rubric-body');
    if (!container) return;

    const tabs = [
      { key: 'all', label: 'Tất cả các Band (4 – 10)' },
      { key: 'c1', label: 'Band 9 – 10 (Chuẩn C1)' },
      { key: 'b2', label: 'Band 7 – 8 (Chuẩn B2)' },
      { key: 'b1', label: 'Band 5 – 6 (Chuẩn B1)' },
      { key: 'below', label: 'Band ≤ 4 (Dưới B1)' }
    ];

    let list = VSTEP_TASK2_RUBRIC;
    if (proState.activeRubricTab === 'c1') list = list.filter(x => x.band >= 9);
    else if (proState.activeRubricTab === 'b2') list = list.filter(x => x.band === 7 || x.band === 8);
    else if (proState.activeRubricTab === 'b1') list = list.filter(x => x.band === 5 || x.band === 6);
    else if (proState.activeRubricTab === 'below') list = list.filter(x => x.band <= 4);

    container.innerHTML = `
      <div style="background: rgba(99, 102, 241, 0.08); border-left: 4px solid #6366f1; padding: 0.8rem 1rem; border-radius: 8px; margin-bottom: 1.15rem; font-size: 0.85rem; line-height: 1.55;">
        <strong><i class="fa-solid fa-circle-info" style="color: #6366f1;"></i> Quy chuẩn chấm thi VSTEP Writing Task 2:</strong>
        <ul style="margin: 0.35rem 0 0 1.2rem; padding: 0;">
          <li>Bài thi Viết VSTEP gồm 2 phần: <strong>Task 1 (Viết thư) chiếm 1/3 (~30%)</strong>, <strong>Task 2 (Viết luận) chiếm 2/3 (~70%)</strong> tổng điểm kỹ năng Viết.</li>
          <li>Yêu cầu độ dài tối thiểu: <strong>250 từ</strong> trong thời gian <strong>40 phút</strong>.</li>
          <li>Điểm Task 2 là trung bình cộng của 4 tiêu chí (mỗi tiêu chí 25%): <strong>Task Fulfilment, Organization, Vocabulary, Grammar</strong>.</li>
        </ul>
      </div>

      <div class="rubric-filter-tabs">
        ${tabs.map(t => `
          <button type="button" class="rubric-filter-btn ${proState.activeRubricTab === t.key ? 'active' : ''}" onclick="switchRubricTab('${t.key}')">
            ${t.label}
          </button>
        `).join('')}
      </div>

      <div class="rubric-grid-table">
        ${list.map(item => `
          <div class="rubric-band-card">
            <div class="rubric-band-card-head">
              <div class="rubric-band-title">
                <span>Band ${item.band}.0 / 10</span>
                <span style="background: ${item.color}; color: #fff; padding: 0.16rem 0.55rem; border-radius: 999px; font-size: 0.72rem; font-weight: 800;">${item.level}</span>
              </div>
              <span style="font-size: 0.78rem; color: var(--text-muted); font-weight: 600;">Quy đổi Task 2: ${(item.band * 0.7).toFixed(1)} / 7.0</span>
            </div>
            <div class="rubric-criteria-cols">
              <div class="rubric-col-box">
                <div class="rubric-col-title"><i class="fa-solid fa-bullseye"></i> 1. Task Fulfilment</div>
                <div>${item.tf}</div>
              </div>
              <div class="rubric-col-box">
                <div class="rubric-col-title"><i class="fa-solid fa-sitemap"></i> 2. Organization</div>
                <div>${item.org}</div>
              </div>
              <div class="rubric-col-box">
                <div class="rubric-col-title"><i class="fa-solid fa-book"></i> 3. Vocabulary</div>
                <div>${item.voc}</div>
              </div>
              <div class="rubric-col-box">
                <div class="rubric-col-title"><i class="fa-solid fa-spell-check"></i> 4. Grammar</div>
                <div>${item.gra}</div>
              </div>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  // --------------------------------------------------------------------------
  // 6. MODEL ESSAY 4-COLOR PEDAGOGICAL HIGHLIGHTER (SYNCED WITH WRITING LETTERS)
  // --------------------------------------------------------------------------
  const ESSAY_EN_CONNECTORS = [
    'On the other hand,', 'On the one hand,', 'In recent years,', 'From my perspective,',
    'In my opinion,', 'In my view,', 'To begin with,', 'First of all,', 'Last but not least,',
    'As a result,', 'For this reason,', 'Because of this,', 'For example,', 'For instance,',
    'In addition,', 'In contrast,', 'In conclusion,', 'To sum up,', 'To conclude,',
    'All in all,', 'In short,', 'In summary,', 'Apart from that,', 'Besides that,',
    'On top of that,', 'Even though', 'Although', 'However,', 'Nevertheless,',
    'Furthermore,', 'Moreover,', 'Additionally,', 'Besides,', 'Therefore,', 'Consequently,',
    'Specifically,', 'Firstly,', 'Secondly,', 'Thirdly,', 'Finally,', 'Overall,', 'While', 'Whereas'
  ].sort((a, b) => b.length - a.length);

  const ESSAY_EN_STRUCTURES = [
    'This essay will discuss both the advantages and disadvantages of',
    'This essay will discuss both sides of this topic',
    'This essay will examine both sides of this issue',
    'This essay will examine both the advantages and disadvantages of',
    'This essay will examine both',
    'This essay will examine the main causes',
    'This essay will examine the',
    'This essay will focus on',
    'This essay will present the main arguments supporting my viewpoint',
    'In this essay, I will discuss the main causes of this problem and suggest some practical solutions',
    'In this essay, I will discuss',
    'There are several major reasons for',
    'There are several serious consequences of',
    'There are several reasons why',
    'To solve this problem,', 'To address this problem,', 'To address this issue,', 'To tackle this problem,',
    'One major advantage is that', 'One major benefit is that', 'The first advantage is that',
    'Another positive aspect is that', 'A further advantage to consider is that', 'A further advantage to consider',
    'Another important advantage is that', 'Another major benefit is that', 'Another advantage is that',
    'One possible drawback is that', 'One major drawback is that', 'One major disadvantage is that', 'The first drawback is that',
    'Another negative aspect is that', 'A further concern is that',
    'Another major drawback is that', 'Another disadvantage is that', 'Another concern is that',
    'One major cause is that', 'The primary cause is that', 'Another contributing factor is that',
    'Another significant cause is that', 'Another cause is that', 'A further reason is that', 'The main reason is that',
    'One serious effect is that', 'Another serious impact is that', 'Another negative effect is that',
    'A further consequence is that', 'One practical solution is to', 'One effective solution is that',
    'Another useful solution is to', 'Another practical solution is that',
    'The first reason why I agree with this opinion is that',
    'The first reason why I disagree with this opinion is that',
    'The first reason is that', 'The second reason is that', 'Another reason is that',
    'Some people believe that', 'Many people argue that', 'while others argue that', 'while others believe that',
    'I strongly agree with the idea that', 'I completely agree with this opinion', 'I partly agree with this opinion',
    'I strongly disagree with the idea that', 'I personally believe that', 'I firmly believe that',
    'This issue can be attributed to', 'This can be explained by', 'This largely stems from', 'This has led to',
    'Although it brings certain benefits,', 'While it offers certain benefits,',
    'This is because', 'This is mainly because', 'This means that', 'It is widely believed that',
    'It is important to', 'It is essential to', 'It is clear that',
    'has become more common in modern society', 'has become increasingly popular',
    'has become a growing concern', 'has become a common topic of discussion'
  ].sort((a, b) => b.length - a.length);

  const ESSAY_VI_CONNECTORS = [
    'Trong những năm gần đây,', 'Từ góc nhìn của tôi,', 'Theo quan điểm của tôi,',
    'Mặt khác,', 'Một mặt,', 'Trước hết,', 'Đầu tiên,', 'Thứ nhất,', 'Thứ hai,', 'Thứ ba,',
    'Thêm vào đó,', 'Bên cạnh đó,', 'Ngoài ra,', 'Hơn nữa,', 'Hơn thế nữa,',
    'Tuy nhiên,', 'Ngược lại,', 'Mặc dù', 'Trong khi đó,',
    'Vì vậy,', 'Do đó,', 'Kết quả là,', 'Bởi vì điều này,',
    'Ví dụ,', 'Chẳng hạn,', 'Cụ thể là,', 'Nói chung,',
    'Tóm lại,', 'Kết luận lại,', 'Cuối cùng,', 'Nhìn chung,'
  ].sort((a, b) => b.length - a.length);

  const ESSAY_VI_STRUCTURES = [
    'Bài luận này sẽ thảo luận về cả hai mặt của chủ đề này',
    'Bài viết này sẽ thảo luận về cả hai khía cạnh của chủ đề này',
    'Bài viết này sẽ trình bày những lập luận chính để ủng hộ quan điểm của tôi',
    'Trong bài luận này, tôi sẽ thảo luận về những nguyên nhân chính của vấn đề này và đề xuất một số giải pháp thiết thực',
    'Có một số lý do lớn dẫn đến',
    'Để giải quyết vấn đề này,',
    'Một lợi ích lớn là', 'Một ưu điểm lớn là', 'Một lợi thế quan trọng là',
    'Một lợi ích quan trọng khác là', 'Một ưu điểm khác là',
    'Một bất lợi lớn là', 'Một hạn chế lớn là', 'Một nhược điểm lớn là',
    'Một hạn chế khác là', 'Một mối lo ngại khác là',
    'Một nguyên nhân chính là', 'Một nguyên nhân quan trọng khác là',
    'Một hệ quả nghiêm trọng là', 'Một tác động tiêu cực khác là',
    'Một giải pháp thiết thực là', 'Một giải pháp hiệu quả khác là',
    'Lý do đầu tiên khiến tôi đồng ý với ý kiến này là',
    'Lý do đầu tiên là', 'Lý do thứ hai là', 'Một lý do khác là',
    'Một số người tin rằng', 'trong khi những người khác lại cho rằng', 'trong khi những người khác cho rằng',
    'tôi hoàn toàn đồng ý với ý kiến này', 'tôi hoàn toàn đồng ý với quan điểm rằng',
    'tôi tin chắc rằng', 'Điều này là vì', 'Điều này chủ yếu là do',
    'đã trở nên phổ biến hơn trong xã hội hiện đại',
    'đã trở thành một mối lo ngại ngày càng tăng',
    'đã trở thành một chủ đề thảo luận phổ biến'
  ].sort((a, b) => b.length - a.length);

  function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function highlightEssayBilingual(rawText, isVi) {
    if (!rawText) return '';
    // Normalize markdown markers to HTML if present
    let normalized = String(rawText)
      .replace(/\*\*\*(.*?)\*\*\*/g, '<strong><em>$1</em></strong>')
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

    const paragraphs = normalized.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);
    const connectors = isVi ? ESSAY_VI_CONNECTORS : ESSAY_EN_CONNECTORS;
    const structures = isVi ? ESSAY_VI_STRUCTURES : ESSAY_EN_STRUCTURES;

    const connRegex = new RegExp(`(^|[\\s(>])(${connectors.map(escapeRegex).join('|')})`, isVi ? 'gi' : 'g');
    const structRegex = new RegExp(`(${structures.map(escapeRegex).join('|')})`, 'gi');

    return paragraphs.map(para => {
      const tokens = [];
      const saveTk = (htmlStr) => {
        const id = `__ESSAY_TK_${tokens.length}__`;
        tokens.push(htmlStr);
        return id;
      };

      let work = para;

      // 1. Convert <strong><em>...</em></strong> (Key Ideas from DB) -> blue hl-key-idea
      work = work.replace(/<strong>\s*<em>([\s\S]*?)<\/em>\s*<\/strong>/gi, (_, inner) => {
        return saveTk(`<strong class="hl-key-idea" title="Ý trọng tâm & luận cứ trả lời đề">${inner}</strong>`);
      });

      // 2. Convert remaining <strong>...</strong> (Topic sentences / Thesis / Key terms) -> purple hl-mark-opening
      work = work.replace(/<strong>([\s\S]*?)<\/strong>/gi, (_, inner) => {
        const clean = inner.trim();
        if (!clean) return '';
        return saveTk(`<strong class="hl-mark-opening" title="Câu chủ đề / Luận điểm mở & kết">${clean}</strong>`);
      });

      // Remove stray tags if any
      work = work.replace(/<\/?em>/gi, '');

      // 3. Highlight Connectors -> orange hl-mark-connector
      work = work.replace(connRegex, (match, prefix, conn) => {
        return `${prefix}${saveTk(`<span class="hl-mark-connector" title="Từ nối chuyển ý học thuật">${conn}</span>`)}`;
      });

      // 4. Highlight Academic Structures -> green hl-mark-structure
      work = work.replace(structRegex, (match) => {
        return saveTk(`<span class="hl-mark-structure" title="Cấu trúc câu ăn điểm ${PRO_LEVEL_LABEL}">${match}</span>`);
      });

      // Restore all tokens cleanly
      tokens.forEach((tk, idx) => {
        work = work.replace(`__ESSAY_TK_${idx}__`, tk);
      });

      return `<p class="model-essay-para">${work}</p>`;
    }).join('');
  }

  function stripHtmlTags(str) {
    return String(str || '').replace(/<[^>]*>/g, '').replace(/\*\*\*|\*\*|\*/g, '').trim();
  }

  // Upgrade renderStep4ModelEssay with 4-color highlights (keeps exact B1/B2 behavior)
  function installModelEssayUpgrade() {
    window.renderStep4ModelEssay = function () {
      const container = document.getElementById('ws-model-step-view');
      if (!container) return;
      container.innerHTML = '';

      const topic = typeof currentTopic !== 'undefined' ? currentTopic : null;
      if (!topic) return;

      if (!topic.has_full_details || !topic.details) {
        container.innerHTML = `
          <div class="empty-state" style="padding: 4rem 1.5rem;">
            <h3 style="font-size: 1.2rem; margin-bottom: 0.5rem;">Chưa có bài luận mẫu cho đề tự viết này</h3>
            <p style="color: var(--text-secondary); max-width: 500px; margin: 0 auto; line-height: 1.6;">
              Bạn có thể sử dụng nút <strong>Dàn ý chuẩn</strong> ở phía trên để lập khung 4 đoạn và tự luyện viết nhé!
            </p>
          </div>
        `;
        return;
      }

      const activeLevel = PRO_IS_B2
        ? (typeof currentSampleLevel !== 'undefined' && currentSampleLevel === 'B1' ? 'B1' : 'B2')
        : 'B1';

      const essayText = activeLevel === 'B2'
        ? (topic.details.sample_b2 || topic.details.sample_b1 || '')
        : (topic.details.sample_b1 || topic.details.sample_b2 || '');
      const translationText = activeLevel === 'B2'
        ? (topic.details.translation_b2 || topic.details.translation_b1 || '')
        : (topic.details.translation_b1 || topic.details.translation_b2 || '');

      const plainEn = stripHtmlTags(essayText);
      const wordCount = plainEn ? plainEn.split(/\s+/).filter(Boolean).length : 0;

      const highlightedEn = highlightEssayBilingual(essayText, false);
      const highlightedVi = highlightEssayBilingual(translationText || 'Đang cập nhật bản dịch tiếng Việt...', true);

      let vocabNotesHtml = '';
      const notesList = (topic.details.key_vocab_notes && topic.details.key_vocab_notes.length > 0)
        ? topic.details.key_vocab_notes
        : (topic.details.vocab || []).slice(0, 10);

      if (notesList && notesList.length > 0) {
        vocabNotesHtml = `
          <div class="vocab-notes-card" style="margin-top: 1.25rem;">
            <h4>💡 CÁC CỤM TỪ VỰNG & DIỄN ĐẠT GHI ĐIỂM ${activeLevel} CẦN LƯU Ý</h4>
            <ul class="vocab-notes-list">
              ${notesList.map(v => `
                <li>
                  <strong style="color: var(--accent-primary);">${typeof escapeHtml === 'function' ? escapeHtml(v.en || '') : (v.en || '')}</strong>
                  <div style="font-size: 0.85rem; color: var(--text-secondary); margin-top: 0.2rem;">${typeof escapeHtml === 'function' ? escapeHtml(v.vi || '') : (v.vi || '')}</div>
                </li>
              `).join('')}
            </ul>
          </div>
        `;
      }

      const templateNote = activeLevel === 'B2'
        ? (topic.details.sample_b2_template_note || '')
        : (topic.details.sample_b1_template_note || '');
      const templateNoteHtml = templateNote ? `
        <div class="template-note-callout" style="margin: 0 0 1rem 0; padding: 0.9rem 1.15rem; background: linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%); border: 1.5px solid #f59e0b; border-left: 5px solid #d97706; border-radius: 12px; color: #78350f; font-family: var(--font-sans); font-size: 0.94rem; line-height: 1.65; box-shadow: 0 2px 8px rgba(217, 119, 6, 0.08);">
          <div style="font-weight: 700; color: #92400e; margin-bottom: 0.25rem; display: flex; align-items: center; gap: 0.45rem;">
            <span>📌</span>
            <span>LƯU Ý ĐIỀU CHỈNH DÀN Ý ${activeLevel} (ĐỀ CÁ BIỆT)</span>
          </div>
          <div>${typeof escapeHtml === 'function' ? escapeHtml(templateNote) : templateNote}</div>
        </div>
      ` : '';

      container.innerHTML = `
        <div class="model-legend-bar">
          <div class="model-legend-items">
            <strong style="color: var(--accent-primary); margin-right: 0.2rem;">Ghi chú tô sáng:</strong>
            <strong class="hl-mark-opening">Câu chủ đề / Mở & Kết</strong>
            <span class="hl-mark-connector">Từ nối chuyển ý</span>
            <span class="hl-mark-structure">Cấu trúc ăn điểm ${activeLevel}</span>
            <strong class="hl-key-idea">Ý trọng tâm trả lời đề</strong>
          </div>
          <span class="model-wordcount-badge">Độ dài bài mẫu: ${wordCount} từ (Band ${activeLevel}+)</span>
        </div>

        ${templateNoteHtml}

        <div class="essay-comparison-grid">
          <div class="essay-col">
            <h4>🇬🇧 BÀI LUẬN MẪU TIẾNG ANH (VSTEP ${activeLevel} LEVEL)</h4>
            <div class="essay-text-content pro-highlighted">${highlightedEn}</div>
          </div>
          <div class="essay-col">
            <h4>🇻🇳 BẢN DỊCH TIẾNG VIỆT ĐỐI CHIẾU</h4>
            <div class="essay-text-content pro-highlighted" style="color: var(--text-secondary);">${highlightedVi}</div>
          </div>
        </div>

        ${vocabNotesHtml}
      `;
    };
  }

  // --------------------------------------------------------------------------
  // 8. RICH COLLAPSIBLE VOCAB HINTS & ACCURATE SENTENCE DIAGNOSIS ENGINE
  // --------------------------------------------------------------------------
  const VSTEP_ESSAY_VOCAB_BANK = [
    // Topic-focused Academic Collocations (outline templates & basic linkers excluded)
    { en: 'modern society', vi: 'xã hội hiện đại', tag: 'Collocation' },
    { en: 'growing concern', vi: 'mối lo ngại ngày càng tăng', tag: 'Collocation' },
    { en: 'play an important role', vi: 'đóng vai trò quan trọng', tag: 'Collocation' },
    { en: 'have a negative impact on', vi: 'có tác động tiêu cực đến', tag: 'Collocation' },
    { en: 'have a positive effect on', vi: 'có ảnh hưởng tích cực đến', tag: 'Collocation' },
    { en: 'lead to', vi: 'dẫn đến', tag: 'Collocation' },
    { en: 'result in', vi: 'gây ra / dẫn đến', tag: 'Collocation' },
    { en: 'contribute to', vi: 'góp phần vào', tag: 'Collocation' },
    { en: 'be attributed to', vi: 'bắt nguồn từ / do nguyên nhân', tag: 'Collocation' },
    { en: 'take measures to', vi: 'thực hiện các biện pháp để', tag: 'Collocation' },
    { en: 'raise awareness', vi: 'nâng cao nhận thức', tag: 'Collocation' },
    { en: 'solve this problem', vi: 'giải quyết vấn đề này', tag: 'Collocation' },
    { en: 'address this issue', vi: 'xử lý vấn đề này', tag: 'Collocation' },
    { en: 'reduce the risk of', vi: 'giảm nguy cơ', tag: 'Collocation' },

    // High-frequency Academic Vocabulary across VSTEP themes
    { en: 'save time and money', vi: 'tiết kiệm thời gian và tiền bạc', tag: 'Collocation' },
    { en: 'save time', vi: 'tiết kiệm thời gian', tag: 'Collocation' },
    { en: 'save money', vi: 'tiết kiệm tiền bạc', tag: 'Collocation' },
    { en: 'transportation costs', vi: 'chi phí đi lại', tag: 'Collocation' },
    { en: 'public transport', vi: 'giao thông công cộng', tag: 'Collocation' },
    { en: 'private vehicles', vi: 'phương tiện cá nhân', tag: 'Collocation' },
    { en: 'traffic congestion', vi: 'ùn tắc giao thông', tag: 'Collocation' },
    { en: 'traffic jams', vi: 'tắc đường', tag: 'Collocation' },
    { en: 'air pollution', vi: 'ô nhiễm không khí', tag: 'Collocation' },
    { en: 'environmental pollution', vi: 'ô nhiễm môi trường', tag: 'Collocation' },
    { en: 'climate change', vi: 'biến đổi khí hậu', tag: 'Collocation' },
    { en: 'natural resources', vi: 'tài nguyên thiên nhiên', tag: 'Collocation' },
    { en: 'online learning', vi: 'học trực tuyến', tag: 'Từ khóa' },
    { en: 'distance learning', vi: 'học từ xa', tag: 'Từ khóa' },
    { en: 'face-to-face interaction', vi: 'tương tác trực tiếp', tag: 'Collocation' },
    { en: 'communication skills', vi: 'kỹ năng giao tiếp', tag: 'Collocation' },
    { en: 'social skills', vi: 'kỹ năng xã hội', tag: 'Collocation' },
    { en: 'critical thinking', vi: 'tư duy phản biện', tag: 'Collocation' },
    { en: 'self-discipline', vi: 'tính tự giác / kỷ luật bản thân', tag: 'Từ vựng' },
    { en: 'academic performance', vi: 'thành tích học tập', tag: 'Collocation' },
    { en: 'mental health', vi: 'sức khỏe tinh thần', tag: 'Collocation' },
    { en: 'physical health', vi: 'sức khỏe thể chất', tag: 'Collocation' },
    { en: 'healthy lifestyle', vi: 'lối sống lành mạnh', tag: 'Collocation' },
    { en: 'fast food', vi: 'thức ăn nhanh', tag: 'Từ vựng' },
    { en: 'work-life balance', vi: 'cân bằng công việc và cuộc sống', tag: 'Collocation' },
    { en: 'living standards', vi: 'mức sống', tag: 'Collocation' },
    { en: 'quality of life', vi: 'chất lượng cuộc sống', tag: 'Collocation' },
    { en: 'economic growth', vi: 'tăng trưởng kinh tế', tag: 'Collocation' },
    { en: 'job opportunities', vi: 'cơ hội việc làm', tag: 'Collocation' },
    { en: 'career development', vi: 'phát triển sự nghiệp', tag: 'Collocation' },
    { en: 'financial burden', vi: 'gánh nặng tài chính', tag: 'Collocation' },
    { en: 'social media', vi: 'mạng xã hội', tag: 'Từ khóa' },
    { en: 'mobile phones', vi: 'điện thoại di động', tag: 'Từ khóa' },
    { en: 'young people', vi: 'giới trẻ / thanh thiếu niên', tag: 'Từ vựng' },
    { en: 'individuals and society', vi: 'cá nhân và xã hội', tag: 'Collocation' },
    { en: 'the government', vi: 'chính phủ', tag: 'Từ vựng' },
    { en: 'local authorities', vi: 'chính quyền địa phương', tag: 'Collocation' },
    { en: 'strict regulations', vi: 'quy định nghiêm ngặt', tag: 'Collocation' },
    { en: 'public awareness', vi: 'nhận thức cộng đồng', tag: 'Collocation' },
    { en: 'convenient', vi: 'thuận tiện / tiện lợi', tag: 'Tính từ' },
    { en: 'flexible', vi: 'linh hoạt', tag: 'Tính từ' },
    { en: 'affordable', vi: 'giá cả phải chăng', tag: 'Tính từ' },
    { en: 'effective', vi: 'hiệu quả', tag: 'Tính từ' },
    { en: 'practical', vi: 'thiết thực / thực tế', tag: 'Tính từ' },
    { en: 'essential', vi: 'thiết yếu / cực kỳ quan trọng', tag: 'Tính từ' },
    { en: 'significant', vi: 'đáng kể / quan trọng', tag: 'Tính từ' },
    { en: 'harmful', vi: 'có hại', tag: 'Tính từ' },
    { en: 'beneficial', vi: 'có lợi / mang lại lợi ích', tag: 'Tính từ' },
    { en: 'distract', vi: 'làm xao nhãng / mất tập trung', tag: 'Động từ' },
    { en: 'encourage', vi: 'khuyến khích', tag: 'Động từ' },
    { en: 'improve', vi: 'cải thiện / nâng cao', tag: 'Động từ' },
    { en: 'develop', vi: 'phát triển', tag: 'Động từ' },
    { en: 'provide', vi: 'cung cấp', tag: 'Động từ' },
    { en: 'reduce', vi: 'giảm bớt / cắt giảm', tag: 'Động từ' },
    { en: 'increase', vi: 'tăng lên / gia tăng', tag: 'Động từ' },
    { en: 'affect', vi: 'ảnh hưởng đến', tag: 'Động từ' },
    { en: 'support', vi: 'hỗ trợ / ủng hộ', tag: 'Động từ' },
    { en: 'prevent', vi: 'ngăn ngừa', tag: 'Động từ' },
    { en: 'protect', vi: 'bảo vệ', tag: 'Động từ' },
    { en: 'environment', vi: 'môi trường', tag: 'Danh từ' },
    { en: 'education', vi: 'giáo dục', tag: 'Danh từ' },
    { en: 'technology', vi: 'công nghệ', tag: 'Danh từ' },
    { en: 'knowledge', vi: 'kiến thức', tag: 'Danh từ' },
    { en: 'experience', vi: 'kinh nghiệm / trải nghiệm', tag: 'Danh từ' },
    { en: 'opportunity', vi: 'cơ hội', tag: 'Danh từ' },
    { en: 'responsibility', vi: 'trách nhiệm', tag: 'Danh từ' },
    { en: 'independence', vi: 'sự tự lập / độc lập', tag: 'Danh từ' },
    { en: 'imagination', vi: 'trí tưởng tượng', tag: 'Danh từ' },
    { en: 'creativity', vi: 'sự sáng tạo', tag: 'Danh từ' },
    { en: 'pressure', vi: 'áp lực', tag: 'Danh từ' },
    { en: 'stress', vi: 'căng thẳng', tag: 'Danh từ' },
    { en: 'obesity', vi: 'bệnh béo phì', tag: 'Danh từ' },
    { en: 'learners', vi: 'người học / học viên', tag: 'Danh từ' },
    { en: 'students', vi: 'học sinh / sinh viên', tag: 'Danh từ' },
    { en: 'parents', vi: 'cha mẹ / phụ huynh', tag: 'Danh từ' },
    { en: 'children', vi: 'trẻ em', tag: 'Danh từ' },
    { en: 'employees', vi: 'nhân viên / người lao động', tag: 'Danh từ' },
    { en: 'consumers', vi: 'người tiêu dùng', tag: 'Danh từ' },
    { en: 'citizens', vi: 'công dân / người dân', tag: 'Danh từ' },
    // Extended VSTEP Academic Vocabulary & Expressions
    { en: 'attend classes', vi: 'tham gia lớp học', tag: 'Collocation' },
    { en: 'watch lectures', vi: 'xem bài giảng', tag: 'Collocation' },
    { en: 'submit assignments', vi: 'nộp bài tập', tag: 'Collocation' },
    { en: 'daily life', vi: 'cuộc sống hàng ngày', tag: 'Collocation' },
    { en: 'free time', vi: 'thời gian rảnh rỗi', tag: 'Collocation' },
    { en: 'family members', vi: 'các thành viên trong gia đình', tag: 'Collocation' },
    { en: 'young generation', vi: 'thế hệ trẻ', tag: 'Collocation' },
    { en: 'public places', vi: 'những nơi công cộng', tag: 'Collocation' },
    { en: 'urban areas', vi: 'khu vực thành thị', tag: 'Collocation' },
    { en: 'rural areas', vi: 'khu vực nông thôn', tag: 'Collocation' },
    { en: 'big cities', vi: 'các thành phố lớn', tag: 'Collocation' },
    { en: 'developing countries', vi: 'các nước đang phát triển', tag: 'Collocation' },
    { en: 'modern technology', vi: 'công nghệ hiện đại', tag: 'Collocation' },
    { en: 'digital devices', vi: 'thiết bị kỹ thuật số', tag: 'Collocation' },
    { en: 'internet connection', vi: 'kết nối internet', tag: 'Collocation' },
    { en: 'plastic waste', vi: 'rác thải nhựa', tag: 'Collocation' },
    { en: 'renewable energy', vi: 'năng lượng tái tạo', tag: 'Collocation' },
    { en: 'fresh water', vi: 'nước ngọt', tag: 'Collocation' },
    { en: 'public health', vi: 'sức khỏe cộng đồng', tag: 'Collocation' },
    { en: 'balanced diet', vi: 'chế độ ăn uống cân bằng', tag: 'Collocation' },
    { en: 'regular exercise', vi: 'tập thể dục thường xuyên', tag: 'Collocation' },
    { en: 'outdoor activities', vi: 'hoạt động ngoài trời', tag: 'Collocation' },
    { en: 'teamwork skills', vi: 'kỹ năng làm việc nhóm', tag: 'Collocation' },
    { en: 'time management', vi: 'quản lý thời gian', tag: 'Collocation' },
    { en: 'long-term', vi: 'lâu dài / dài hạn', tag: 'Tính từ' },
    { en: 'short-term', vi: 'ngắn hạn', tag: 'Tính từ' },
    { en: 'wide range of', vi: 'nhiều / đa dạng', tag: 'Cấu trúc' },
    { en: 'a large number of', vi: 'một số lượng lớn', tag: 'Cấu trúc' },
    { en: 'due to', vi: 'do / bởi vì (+ N/V-ing)', tag: 'Từ nối' },
    { en: 'thanks to', vi: 'nhờ có (+ N)', tag: 'Từ nối' },
    { en: 'instead of', vi: 'thay vì (+ N/V-ing)', tag: 'Từ nối' },
    { en: 'in order to', vi: 'để (+ V nguyên mẫu)', tag: 'Cấu trúc' },
    { en: 'so that', vi: 'để mà (+ S + V)', tag: 'Từ nối' },
    { en: 'not only ... but also', vi: 'không những ... mà còn', tag: 'Cấu trúc' },
    { en: 'compared to', vi: 'so với', tag: 'Cấu trúc' },
    { en: 'focus on', vi: 'tập trung vào', tag: 'Collocation' },
    { en: 'depend on', vi: 'phụ thuộc vào', tag: 'Collocation' },
    { en: 'participate in', vi: 'tham gia vào', tag: 'Collocation' },
    { en: 'deal with', vi: 'đối phó / xử lý với', tag: 'Collocation' },
    { en: 'suffer from', vi: 'chịu đựng / mắc phải', tag: 'Collocation' },
    { en: 'spend time', vi: 'dành thời gian', tag: 'Collocation' },
    { en: 'spend money', vi: 'chi tiêu tiền bạc', tag: 'Collocation' },
    { en: 'waste time', vi: 'lãng phí thời gian', tag: 'Collocation' },
    { en: 'gain knowledge', vi: 'tích lũy kiến thức', tag: 'Collocation' },
    { en: 'make friends', vi: 'kết bạn', tag: 'Collocation' },
    { en: 'make decisions', vi: 'đưa ra quyết định', tag: 'Collocation' },
    { en: 'take care of', vi: 'chăm sóc', tag: 'Collocation' },
    { en: 'keep in touch', vi: 'giữ liên lạc', tag: 'Collocation' },
    { en: 'face challenges', vi: 'đối mặt với thử thách', tag: 'Collocation' },
    { en: 'achieve goals', vi: 'đạt được mục tiêu', tag: 'Collocation' },
    { en: 'convenience', vi: 'sự tiện lợi', tag: 'Danh từ' },
    { en: 'flexibility', vi: 'sự linh hoạt', tag: 'Danh từ' },
    { en: 'efficiency', vi: 'hiệu quả / năng suất', tag: 'Danh từ' },
    { en: 'productivity', vi: 'năng suất làm việc', tag: 'Danh từ' },
    { en: 'community', vi: 'cộng đồng', tag: 'Danh từ' },
    { en: 'society', vi: 'xã hội', tag: 'Danh từ' },
    { en: 'individual', vi: 'cá nhân', tag: 'Danh từ' },
    { en: 'company', vi: 'công ty / doanh nghiệp', tag: 'Danh từ' },
    { en: 'business', vi: 'doanh nghiệp / kinh doanh', tag: 'Danh từ' },
    { en: 'economy', vi: 'nền kinh tế', tag: 'Danh từ' },
    { en: 'economic', vi: 'thuộc về kinh tế', tag: 'Tính từ' },
    { en: 'financial', vi: 'thuộc về tài chính', tag: 'Tính từ' },
    { en: 'traditional', vi: 'truyền thống', tag: 'Tính từ' },
    { en: 'modern', vi: 'hiện đại', tag: 'Tính từ' },
    { en: 'serious', vi: 'nghiêm trọng', tag: 'Tính từ' },
    { en: 'negative', vi: 'tiêu cực', tag: 'Tính từ' },
    { en: 'positive', vi: 'tích cực', tag: 'Tính từ' },
    { en: 'major', vi: 'chính / lớn', tag: 'Tính từ' },
    { en: 'common', vi: 'phổ biến / chung', tag: 'Tính từ' },
    { en: 'popular', vi: 'phổ biến / được ưa chuộng', tag: 'Tính từ' },
    { en: 'important', vi: 'quan trọng', tag: 'Tính từ' },
    { en: 'necessary', vi: 'cần thiết', tag: 'Tính từ' },
    { en: 'valuable', vi: 'có giá trị / quý giá', tag: 'Tính từ' },
    { en: 'useful', vi: 'hữu ích', tag: 'Tính từ' },
    { en: 'healthy', vi: 'lành mạnh / khỏe mạnh', tag: 'Tính từ' },
    { en: 'dangerous', vi: 'nguy hiểm', tag: 'Tính từ' },
    { en: 'expensive', vi: 'đắt đỏ', tag: 'Tính từ' },
    { en: 'suitable', vi: 'phù hợp', tag: 'Tính từ' },
    { en: 'comfortable', vi: 'thoải mái', tag: 'Tính từ' },
    { en: 'confident', vi: 'tự tin', tag: 'Tính từ' },
    { en: 'independent', vi: 'độc lập / tự lập', tag: 'Tính từ' },
    { en: 'responsible', vi: 'có trách nhiệm', tag: 'Tính từ' },
    { en: 'difficult', vi: 'khó khăn', tag: 'Tính từ' },
    { en: 'various', vi: 'đa dạng / nhiều loại khác nhau', tag: 'Tính từ' },
    { en: 'different', vi: 'khác nhau', tag: 'Tính từ' },
    { en: 'several', vi: 'một vài / nhiều', tag: 'Từ vựng' },
    { en: 'advantage', vi: 'ưu điểm / lợi ích', tag: 'Danh từ' },
    { en: 'disadvantage', vi: 'nhược điểm / bất lợi', tag: 'Danh từ' },
    { en: 'benefit', vi: 'lợi ích', tag: 'Danh từ' },
    { en: 'drawback', vi: 'hạn chế / mặt trái', tag: 'Danh từ' },
    { en: 'cause', vi: 'nguyên nhân / gây ra', tag: 'Từ vựng' },
    { en: 'reason', vi: 'lý do', tag: 'Danh từ' },
    { en: 'factor', vi: 'yếu tố', tag: 'Danh từ' },
    { en: 'effect', vi: 'tác động / ảnh hưởng', tag: 'Danh từ' },
    { en: 'impact', vi: 'tác động', tag: 'Danh từ' },
    { en: 'consequence', vi: 'hậu quả / hệ quả', tag: 'Danh từ' },
    { en: 'solution', vi: 'giải pháp', tag: 'Danh từ' },
    { en: 'measure', vi: 'biện pháp', tag: 'Danh từ' },
    { en: 'problem', vi: 'vấn đề', tag: 'Danh từ' },
    { en: 'issue', vi: 'vấn đề đang quan tâm', tag: 'Danh từ' },
    { en: 'concern', vi: 'mối lo ngại', tag: 'Danh từ' },
    { en: 'challenge', vi: 'thử thách / khó khăn', tag: 'Danh từ' },
    { en: 'opinion', vi: 'ý kiến / quan điểm', tag: 'Danh từ' },
    { en: 'viewpoint', vi: 'quan điểm', tag: 'Danh từ' },
    { en: 'perspective', vi: 'góc nhìn', tag: 'Danh từ' },
    { en: 'argument', vi: 'lập luận', tag: 'Danh từ' },
    { en: 'ability', vi: 'khả năng / năng lực', tag: 'Danh từ' },
    { en: 'skill', vi: 'kỹ năng', tag: 'Danh từ' },
    { en: 'habit', vi: 'thói quen', tag: 'Danh từ' },
    { en: 'lifestyle', vi: 'lối sống', tag: 'Danh từ' },
    { en: 'behavior', vi: 'hành vi / cách cư xử', tag: 'Danh từ' },
    { en: 'relationship', vi: 'mối quan hệ', tag: 'Danh từ' },
    { en: 'interaction', vi: 'sự tương tác', tag: 'Danh từ' },
    { en: 'communication', vi: 'sự giao tiếp', tag: 'Danh từ' },
    { en: 'information', vi: 'thông tin', tag: 'Danh từ' },
    { en: 'entertainment', vi: 'giải trí', tag: 'Danh từ' },
    { en: 'equipment', vi: 'trang thiết bị', tag: 'Danh từ' },
    { en: 'facility', vi: 'cơ sở vật chất', tag: 'Danh từ' },
    { en: 'infrastructure', vi: 'cơ sở hạ tầng', tag: 'Danh từ' },
    { en: 'service', vi: 'dịch vụ', tag: 'Danh từ' },
    { en: 'product', vi: 'sản phẩm', tag: 'Danh từ' },
    { en: 'activity', vi: 'hoạt động', tag: 'Danh từ' },
    { en: 'situation', vi: 'tình huống / thực trạng', tag: 'Danh từ' },
    { en: 'attention', vi: 'sự chú ý / tập trung', tag: 'Danh từ' },
    { en: 'concentration', vi: 'sự tập trung', tag: 'Danh từ' },
    { en: 'motivation', vi: 'động lực', tag: 'Danh từ' },
    { en: 'energy', vi: 'năng lượng', tag: 'Danh từ' },
    { en: 'income', vi: 'thu nhập', tag: 'Danh từ' },
    { en: 'salary', vi: 'tiền lương', tag: 'Danh từ' },
    { en: 'budget', vi: 'ngân sách', tag: 'Danh từ' },
    { en: 'career', vi: 'sự nghiệp', tag: 'Danh từ' },
    { en: 'future', vi: 'tương lai', tag: 'Danh từ' },
    { en: 'allow', vi: 'cho phép', tag: 'Động từ' },
    { en: 'enable', vi: 'tạo điều kiện / giúp cho', tag: 'Động từ' },
    { en: 'require', vi: 'đòi hỏi / yêu cầu', tag: 'Động từ' },
    { en: 'create', vi: 'tạo ra', tag: 'Động từ' },
    { en: 'offer', vi: 'mang lại / cung cấp', tag: 'Động từ' },
    { en: 'bring', vi: 'mang lại', tag: 'Động từ' },
    { en: 'maintain', vi: 'duy trì', tag: 'Động từ' },
    { en: 'balance', vi: 'cân bằng', tag: 'Động từ' },
    { en: 'control', vi: 'kiểm soát', tag: 'Động từ' },
    { en: 'limit', vi: 'hạn chế / giới hạn', tag: 'Động từ' },
    { en: 'avoid', vi: 'tránh', tag: 'Động từ' },
    { en: 'prefer', vi: 'thích hơn / ưu tiên', tag: 'Động từ' },
    { en: 'choose', vi: 'lựa chọn', tag: 'Động từ' },
    { en: 'consider', vi: 'cân nhắc / xem xét', tag: 'Động từ' },
    { en: 'discuss', vi: 'thảo luận', tag: 'Động từ' },
    { en: 'examine', vi: 'xem xét / phân tích', tag: 'Động từ' },
    { en: 'explain', vi: 'giải thích', tag: 'Động từ' },
    { en: 'suggest', vi: 'đề xuất / gợi ý', tag: 'Động từ' },
    { en: 'believe', vi: 'tin rằng', tag: 'Động từ' },
    { en: 'argue', vi: 'lập luận / cho rằng', tag: 'Động từ' },
    { en: 'access', vi: 'tiếp cận / truy cập', tag: 'Động từ' },
    { en: 'connect', vi: 'kết nối', tag: 'Động từ' },
    { en: 'share', vi: 'chia sẻ', tag: 'Động từ' },
    { en: 'ban', vi: 'cấm', tag: 'Động từ' },
    { en: 'build', vi: 'xây dựng', tag: 'Động từ' },
    { en: 'travel', vi: 'di chuyển / đi lại', tag: 'Động từ' },
    { en: 'commute', vi: 'đi làm / đi học hàng ngày', tag: 'Động từ' },
    { en: 'learn more about', vi: 'tìm hiểu thêm về', tag: 'Cụm động từ' },
    { en: 'learn about', vi: 'tìm hiểu về', tag: 'Cụm động từ' },
    { en: 'in the past', vi: 'trong quá khứ', tag: 'Cụm trạng từ' },
    { en: 'instead of', vi: 'thay vì', tag: 'Liên từ' },
    { en: 'according to', vi: 'theo / dựa vào', tag: 'Cụm giới từ' },
    { en: 'such as', vi: 'chẳng hạn như', tag: 'Cụm từ nối' },
    { en: 'at the same time', vi: 'cùng một lúc', tag: 'Cụm trạng từ' },
    { en: 'in person', vi: 'trực tiếp', tag: 'Cụm trạng từ' },
    { en: 'in the long term', vi: 'về lâu dài', tag: 'Cụm trạng từ' },
    { en: 'on time', vi: 'đúng hạn', tag: 'Cụm trạng từ' },
    { en: 'for a long time', vi: 'trong thời gian dài', tag: 'Cụm trạng từ' },
    { en: 'find it difficult', vi: 'gặp khó khăn', tag: 'Cấu trúc' },
    { en: 'find it hard', vi: 'cảm thấy khó khăn', tag: 'Cấu trúc' },
    { en: 'take part in', vi: 'tham gia vào', tag: 'Cụm động từ' },
    { en: 'take responsibility for', vi: 'chịu trách nhiệm về', tag: 'Cụm động từ' },
    { en: 'have access to', vi: 'được tiếp cận / hưởng', tag: 'Cụm động từ' },
    { en: 'have full control over', vi: 'có toàn quyền kiểm soát', tag: 'Cụm động từ' },
    { en: 'give up', vi: 'từ bỏ', tag: 'Cụm động từ' },
    { en: 'focus on', vi: 'tập trung vào', tag: 'Cụm động từ' },
    { en: 'pay attention to', vi: 'chú ý vào', tag: 'Cụm động từ' },
    { en: 'deal with', vi: 'giải quyết / xử lý', tag: 'Cụm động từ' },
    { en: 'lead to', vi: 'dẫn đến', tag: 'Cụm động từ' },
    { en: 'look for', vi: 'tìm kiếm', tag: 'Cụm động từ' },
    { en: 'adapt to', vi: 'thích nghi với', tag: 'Cụm động từ' },
    { en: 'apply for', vi: 'ứng tuyển vào', tag: 'Cụm động từ' },
    { en: 'be used to', vi: 'quen với', tag: 'Cấu trúc' },
    { en: 'get used to', vi: 'làm quen với', tag: 'Cấu trúc' },
    { en: 'a better option', vi: 'một lựa chọn tốt hơn', tag: 'Cụm danh từ' },
    { en: 'a sense of', vi: 'ý thức / cảm giác về', tag: 'Cụm danh từ' },
    { en: 'young people', vi: 'giới trẻ / người trẻ', tag: 'Cụm danh từ' },
    { en: 'local people', vi: 'người dân địa phương', tag: 'Cụm danh từ' },
    { en: 'family members', vi: 'thành viên gia đình', tag: 'Cụm danh từ' },
    { en: 'big cities', vi: 'các thành phố lớn', tag: 'Cụm danh từ' },
    { en: 'rural areas', vi: 'khu vực nông thôn', tag: 'Cụm danh từ' },
    { en: 'the countryside', vi: 'vùng nông thôn', tag: 'Cụm danh từ' },
    { en: 'daily life', vi: 'cuộc sống hằng ngày', tag: 'Cụm danh từ' },
    { en: 'social media', vi: 'mạng xã hội', tag: 'Cụm danh từ' },
    { en: 'work harder', vi: 'nỗ lực hơn', tag: 'Collocation' },
    { en: 'save time', vi: 'tiết kiệm thời gian', tag: 'Collocation' },
    { en: 'save money', vi: 'tiết kiệm tiền', tag: 'Collocation' },
    { en: 'spend time', vi: 'dành thời gian', tag: 'Collocation' },
    { en: 'make mistakes', vi: 'mắc lỗi', tag: 'Collocation' },
    { en: 'feel proud', vi: 'cảm thấy tự hào', tag: 'Collocation' },
    { en: 'feel relaxed', vi: 'cảm thấy thư giãn', tag: 'Collocation' },
    { en: 'feel comfortable', vi: 'cảm thấy thoải mái', tag: 'Collocation' },
    { en: 'feel uncomfortable', vi: 'cảm thấy không thoải mái', tag: 'Collocation' },
    { en: 'history', vi: 'lịch sử', tag: 'Danh từ' },
    { en: 'culture', vi: 'văn hóa', tag: 'Danh từ' },
    { en: 'tradition', vi: 'truyền thống', tag: 'Danh từ' },
    { en: 'experience', vi: 'trải nghiệm / kinh nghiệm', tag: 'Danh từ' },
    { en: 'knowledge', vi: 'kiến thức', tag: 'Danh từ' },
    { en: 'opportunity', vi: 'cơ hội', tag: 'Danh từ' },
    { en: 'environment', vi: 'môi trường', tag: 'Danh từ' },
    { en: 'visit', vi: 'đến thăm / tham quan', tag: 'Động từ' },
    { en: 'remember', vi: 'ghi nhớ', tag: 'Động từ' },
    { en: 'understand', vi: 'hiểu rõ', tag: 'Động từ' },
    { en: 'protect', vi: 'bảo vệ', tag: 'Động từ' },
    { en: 'preserve', vi: 'bảo tồn / gìn giữ', tag: 'Động từ' },
    { en: 'promote', vi: 'thúc đẩy / quảng bá', tag: 'Động từ' },
    { en: 'encourage', vi: 'khuyến khích', tag: 'Động từ' },
    { en: 'compare', vi: 'so sánh', tag: 'Động từ' },
    { en: 'relax', vi: 'thư giãn', tag: 'Động từ' },
    { en: 'explore', vi: 'khám phá', tag: 'Động từ' },
    { en: 'observe', vi: 'quan sát', tag: 'Động từ' },
    { en: 'discover', vi: 'khám phá / biết đến', tag: 'Động từ' },
    { en: 'recognize', vi: 'nhận ra', tag: 'Động từ' },
    { en: 'strengthen', vi: 'tăng cường / củng cố', tag: 'Động từ' },
    { en: 'develop', vi: 'phát triển', tag: 'Động từ' },
    { en: 'improve', vi: 'cải thiện / nâng cao', tag: 'Động từ' },
    { en: 'reduce', vi: 'giảm bớt', tag: 'Động từ' },
    { en: 'increase', vi: 'gia tăng', tag: 'Động từ' },
    { en: 'support', vi: 'hỗ trợ', tag: 'Động từ' },
    { en: 'handle', vi: 'xử lý / đảm nhận', tag: 'Động từ' },
    { en: 'manage', vi: 'quản lý', tag: 'Động từ' },
    { en: 'organize', vi: 'tổ chức / sắp xếp', tag: 'Động từ' },
    { en: 'combine', vi: 'kết hợp', tag: 'Động từ' },
    { en: 'switch', vi: 'chuyển đổi', tag: 'Động từ' },
    { en: 'escape', vi: 'tránh xa / thoát khỏi', tag: 'Động từ' },
    { en: 'respect', vi: 'tôn trọng', tag: 'Động từ' },
    { en: 'decorate', vi: 'trang trí', tag: 'Động từ' },
    { en: 'affect', vi: 'ảnh hưởng đến', tag: 'Động từ' },
    { en: 'coffee shop', vi: 'quán cà phê', tag: 'Cụm danh từ' },
    { en: 'working process', vi: 'quá trình làm việc', tag: 'Cụm danh từ' },
    { en: 'learning process', vi: 'quá trình học tập', tag: 'Cụm danh từ' },
    { en: 'security guard', vi: 'nhân viên bảo vệ', tag: 'Cụm danh từ' },
    { en: 'training programme', vi: 'chương trình đào tạo', tag: 'Cụm danh từ' },
    { en: 'training program', vi: 'chương trình đào tạo', tag: 'Cụm danh từ' },
    { en: 'computer screen', vi: 'màn hình máy tính', tag: 'Cụm danh từ' },
    { en: 'take photos', vi: 'chụp ảnh', tag: 'Collocation' },
    { en: 'enjoy time', vi: 'tận hưởng thời gian', tag: 'Collocation' },
    { en: 'expense', vi: 'chi phí', tag: 'Danh từ' },
    { en: 'student', vi: 'học sinh / sinh viên', tag: 'Danh từ' },
    { en: 'resident', vi: 'cư dân', tag: 'Danh từ' },
    { en: 'apartment', vi: 'căn hộ chung cư', tag: 'Danh từ' },
    { en: 'workplace', vi: 'nơi làm việc', tag: 'Danh từ' },
    { en: 'school', vi: 'trường học', tag: 'Danh từ' },
    { en: 'space', vi: 'không gian', tag: 'Danh từ' },
    { en: 'safety', vi: 'sự an toàn', tag: 'Danh từ' },
    { en: 'notification', vi: 'thông báo', tag: 'Danh từ' },
    { en: 'message', vi: 'tin nhắn', tag: 'Danh từ' },
    { en: 'document', vi: 'tài liệu', tag: 'Danh từ' },
    { en: 'object', vi: 'hiện vật / đồ vật', tag: 'Danh từ' },
    { en: 'foreigner', vi: 'người nước ngoài', tag: 'Danh từ' },
    { en: 'country', vi: 'quốc gia / đất nước', tag: 'Danh từ' },
    { en: 'vocabulary', vi: 'từ vựng', tag: 'Danh từ' },
    { en: 'structure', vi: 'cấu trúc', tag: 'Danh từ' },
    { en: 'course', vi: 'khóa học', tag: 'Danh từ' },
    { en: 'failure', vi: 'thất bại', tag: 'Danh từ' },
    { en: 'pressure', vi: 'áp lực', tag: 'Danh từ' },
    { en: 'stress', vi: 'căng thẳng', tag: 'Danh từ' },
    { en: 'seat', vi: 'chỗ ngồi', tag: 'Danh từ' },
    { en: 'price', vi: 'mức giá / giá cả', tag: 'Danh từ' },
    { en: 'communicate', vi: 'giao tiếp', tag: 'Động từ' },
    { en: 'prioritize', vi: 'ưu tiên', tag: 'Động từ' },
    { en: 'decide', vi: 'quyết định', tag: 'Động từ' },
    { en: 'interrupt', vi: 'làm gián đoạn', tag: 'Động từ' },
    { en: 'regain', vi: 'lấy lại', tag: 'Động từ' },
    { en: 'complete', vi: 'hoàn thành', tag: 'Động từ' },
    { en: 'motivate', vi: 'tạo động lực', tag: 'Động từ' },
    { en: 'achieve', vi: 'đạt được', tag: 'Động từ' },
    { en: 'mention', vi: 'đề cập đến', tag: 'Động từ' },
    { en: 'enhance', vi: 'nâng cao / tăng cường', tag: 'Động từ' },
    { en: 'rent', vi: 'thuê (nhà)', tag: 'Động từ' },
    { en: 'attend', vi: 'tham gia / tham dự', tag: 'Động từ' },
    { en: 'join', vi: 'tham gia', tag: 'Động từ' },
    { en: 'wait', vi: 'chờ đợi', tag: 'Động từ' },
    { en: 'uncomfortable', vi: 'không thoải mái', tag: 'Tính từ' },
    { en: 'considerable', vi: 'đáng kể / nhiều', tag: 'Tính từ' },
    { en: 'similar', vi: 'tương tự', tag: 'Tính từ' },
    { en: 'interesting', vi: 'thú vị', tag: 'Tính từ' },
    { en: 'successful', vi: 'thành công', tag: 'Tính từ' },
    { en: 'constantly', vi: 'liên tục / thường xuyên', tag: 'Trạng từ' },
    { en: 'comfortably', vi: 'một cách thoải mái', tag: 'Trạng từ' },
    { en: 'planting trees', vi: 'trồng cây', tag: 'Collocation' },
    { en: 'looking after', vi: 'chăm sóc', tag: 'Cụm động từ' },
    { en: 'study location', vi: 'địa điểm học tập', tag: 'Cụm danh từ' },
    { en: 'study session', vi: 'buổi học', tag: 'Cụm danh từ' },
    { en: 'overcome failure', vi: 'vượt qua thất bại', tag: 'Collocation' },
    { en: 'face difficulties', vi: 'đối mặt với khó khăn', tag: 'Collocation' },
    { en: 'as a result', vi: 'kết quả là / nhờ đó', tag: 'Từ nối' },
    { en: 'more easily', vi: 'dễ dàng hơn', tag: 'Cụm trạng từ' },
    { en: 'gardening', vi: 'làm vườn', tag: 'Danh từ' },
    { en: 'shopping', vi: 'mua sắm', tag: 'Danh từ' },
    { en: 'nearby', vi: 'gần đó / xung quanh', tag: 'Trạng từ' },
    { en: 'negatively', vi: 'một cách tiêu cực', tag: 'Trạng từ' },
    { en: 'learn', vi: 'học / tìm hiểu', tag: 'Động từ' },
    { en: 'study', vi: 'học / nghiên cứu', tag: 'Động từ' },
    { en: 'teach', vi: 'giảng dạy', tag: 'Động từ' },
    { en: 'read', vi: 'đọc', tag: 'Động từ' },
    { en: 'help', vi: 'giúp đỡ', tag: 'Động từ' }
  ];

  // Rich Synonym Groups for Fair & Accurate Meaning Evaluation
  const ESSAY_SYNONYM_GROUPS = [
    ['advantage', 'advantages', 'benefit', 'benefits', 'merit', 'merits', 'pro', 'pros', 'strength', 'strengths', 'upside', 'positive'],
    ['disadvantage', 'disadvantages', 'drawback', 'drawbacks', 'downside', 'con', 'cons', 'weakness', 'weaknesses', 'shortcoming', 'limitation', 'limitations', 'negative', 'problem', 'problems'],
    ['cause', 'causes', 'reason', 'reasons', 'factor', 'factors', 'root', 'source'],
    ['effect', 'effects', 'impact', 'impacts', 'consequence', 'consequences', 'result', 'results', 'outcome', 'outcomes', 'influence'],
    ['solution', 'solutions', 'measure', 'measures', 'way', 'ways', 'method', 'methods', 'step', 'steps', 'action', 'actions', 'approach', 'approaches'],
    ['important', 'crucial', 'essential', 'vital', 'necessary', 'significant', 'major', 'key', 'main', 'primary', 'central'],
    ['nowadays', 'today', 'currently', 'recently', 'present', 'modern'],
    ['popular', 'common', 'widespread', 'prevalent', 'trendy', 'famous'],
    ['student', 'students', 'learner', 'learners', 'pupil', 'pupils', 'scholar', 'scholars'],
    ['children', 'child', 'kid', 'kids', 'youth', 'youngster', 'youngsters', 'teenager', 'teenagers', 'adolescent', 'adolescents'],
    ['people', 'individuals', 'citizens', 'residents', 'humans', 'person', 'persons', 'users', 'members', 'public', 'everyone'],
    ['government', 'authorities', 'state', 'policymakers', 'officials', 'leaders'],
    ['help', 'helps', 'assist', 'assists', 'support', 'supports', 'enable', 'enables', 'allow', 'allows', 'aid', 'aids'],
    ['reduce', 'reduces', 'decrease', 'decreases', 'lower', 'lowers', 'cut', 'cuts', 'minimize', 'minimizes', 'limit', 'limits', 'lessen'],
    ['increase', 'increases', 'rise', 'rises', 'grow', 'grows', 'boost', 'boosts', 'raise', 'raises', 'expand', 'expands'],
    ['improve', 'improves', 'enhance', 'enhances', 'upgrade', 'develop', 'develops', 'strengthen', 'strengthens', 'promote', 'promotes'],
    ['solve', 'solves', 'tackle', 'tackles', 'address', 'addresses', 'resolve', 'resolves', 'handle', 'handles', 'deal', 'overcome', 'fix'],
    ['save', 'saves', 'conserve', 'conserves', 'preserve', 'preserves', 'spare'],
    ['cost', 'costs', 'expense', 'expenses', 'fee', 'fees', 'price', 'prices', 'money', 'spending', 'budget'],
    ['travel', 'commute', 'commuting', 'travelling', 'traveling', 'go', 'move', 'moving', 'transport', 'transportation'],
    ['online', 'digital', 'internet', 'virtual', 'remote', 'distance', 'electronic', 'e-learning'],
    ['study', 'studying', 'learn', 'learning', 'education', 'schooling', 'courses', 'classes', 'lessons'],
    ['work', 'working', 'job', 'jobs', 'career', 'employment', 'occupation', 'profession', 'workplace'],
    ['convenient', 'handy', 'easy', 'easier', 'accessible', 'comfortable', 'practical', 'useful'],
    ['flexible', 'flexibility', 'adaptable', 'freely', 'freedom'],
    ['harmful', 'bad', 'damaging', 'dangerous', 'detrimental', 'negative', 'unhealthy', 'risky', 'serious', 'severe'],
    ['good', 'great', 'positive', 'beneficial', 'helpful', 'valuable', 'effective', 'useful', 'healthy'],
    ['believe', 'think', 'argue', 'claim', 'maintain', 'hold', 'consider', 'feel', 'view', 'suppose', 'opinion'],
    ['agree', 'support', 'favor', 'favour', 'approve', 'endorse', 'accept'],
    ['disagree', 'oppose', 'reject', 'against', 'object'],
    ['discuss', 'examine', 'explore', 'analyze', 'analyse', 'look', 'present', 'outline', 'show'],
    ['because', 'since', 'as', 'due', 'owing'],
    ['however', 'nevertheless', 'yet', 'but', 'still', 'nonetheless'],
    ['therefore', 'thus', 'hence', 'consequently', 'so', 'result'],
    ['moreover', 'furthermore', 'besides', 'additionally', 'addition', 'also'],
    ['although', 'though', 'even', 'despite', 'while', 'whereas'],
    ['many', 'several', 'numerous', 'various', 'multiple', 'lots', 'plenty', 'different'],
    ['issue', 'issues', 'problem', 'problems', 'concern', 'concerns', 'matter', 'challenge', 'challenges', 'difficulty', 'difficulties'],
    ['environment', 'environmental', 'nature', 'natural', 'ecology', 'ecological', 'planet', 'earth'],
    ['health', 'healthy', 'well-being', 'wellbeing', 'fitness', 'medical'],
    ['stress', 'stressed', 'stressful', 'pressure', 'anxiety', 'anxious', 'tension', 'burden'],
    ['communicate', 'communication', 'interact', 'interaction', 'connect', 'connection', 'socialize', 'contact'],
    ['distract', 'distracts', 'distracted', 'distraction', 'distractions', 'lose', 'focus', 'concentrate', 'concentration'],
    ['ban', 'banned', 'prohibit', 'prohibited', 'forbid', 'forbidden', 'restrict', 'restricted', 'stop'],
    ['encourage', 'encourages', 'motivate', 'motivates', 'inspire', 'inspires', 'promote', 'promotes'],
    ['protect', 'protects', 'safeguard', 'defend', 'preserve', 'prevent', 'prevents']
  ];

  const SYNONYM_LOOKUP = new Map();
  ESSAY_SYNONYM_GROUPS.forEach((group, gIdx) => {
    group.forEach(w => {
      if (!SYNONYM_LOOKUP.has(w)) SYNONYM_LOOKUP.set(w, new Set());
      SYNONYM_LOOKUP.get(w).add(gIdx);
    });
  });

  function stemEnWord(w) {
    let s = String(w || '').toLowerCase().replace(/[^a-z']/g, '');
    if (s.length <= 3) return s;
    if (s.endsWith('ies') && s.length > 4) return s.slice(0, -3) + 'y';
    if (s.endsWith('es') && s.length > 4 && /(ch|sh|s|x|z|o)es$/.test(s)) return s.slice(0, -2);
    if (s.endsWith('ing') && s.length > 5) return s.slice(0, -3);
    if (s.endsWith('ed') && s.length > 4) return s.slice(0, -2);
    if (s.endsWith('s') && !s.endsWith('ss') && s.length > 3) return s.slice(0, -1);
    return s;
  }

  function areWordsSemanticallyEquivalent(w1, w2) {
    const a = String(w1 || '').toLowerCase().replace(/[^a-z0-9']/g, '');
    const b = String(w2 || '').toLowerCase().replace(/[^a-z0-9']/g, '');
    if (!a || !b) return false;
    if (a === b) return true;
    const sa = stemEnWord(a);
    const sb = stemEnWord(b);
    if (sa && sb && sa === sb) return true;
    const ga = SYNONYM_LOOKUP.get(a) || SYNONYM_LOOKUP.get(sa);
    const gb = SYNONYM_LOOKUP.get(b) || SYNONYM_LOOKUP.get(sb);
    if (ga && gb) {
      for (const id of ga) {
        if (gb.has(id)) return true;
      }
    }
    return false;
  }

  function collectAllTopicVocabPool(topic) {
    const pool = [];
    if (!topic || !topic.details) return pool;
    const seen = new Set();

    function pushItem(en, vi, tag, priority) {
      const ce = String(en || '').trim();
      const cv = String(vi || '').trim();
      if (!ce || !cv || ce.length > 65 || ce.split(/\s+/).length > 8) return;
      const key = ce.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      pool.push({ en: ce, vi: cv, tag, priority });
    }

    function walk(node, hintTag) {
      if (!node || typeof node !== 'object') return;
      if (Array.isArray(node)) {
        node.forEach(item => walk(item, hintTag));
        return;
      }
      // If object looks like a vocabulary/collocation pair
      const enVal = node.en || node.word || node.phrase || node.term;
      const viVal = node.vi || node.meaning || node.translation;
      if (typeof enVal === 'string' && typeof viVal === 'string') {
        // Skip full sentences (usually end with period and > 8 words)
        if (enVal.trim().split(/\s+/).length <= 7 && !/[.!?]$/.test(enVal.trim())) {
          pushItem(enVal, viVal, hintTag || 'Từ khóa đề', 2);
        }
      }
      // Recurse into relevant keys (skip huge full essays)
      Object.keys(node).forEach(k => {
        if (/^(sample_|translation_|articles|mindmap)/i.test(k)) return;
        const nextTag = k.includes('collocation') ? 'Collocation'
          : k.includes('vocab') ? 'Từ vựng chủ đề'
          : k.includes('paraphrase') ? 'Paraphrase'
          : hintTag;
        walk(node[k], nextTag);
      });
    }

    walk(topic.details, 'Từ khóa đề');
    if (topic.paraphrases) walk(topic.paraphrases, 'Paraphrase');
    return pool;
  }

  const HINT_FUNC_WORDS = new Set([
    'a', 'an', 'the', 'to', 'of', 'in', 'on', 'at', 'for', 'with', 'by', 'from', 'into', 'about', 'as', 'and', 'or',
    'sb', 'sth', 'someone', 'something', 'somebody', 'one', 'ones', 'their', 'his', 'her', 'its', 'our', 'my', 'your',
    'them', 'themselves', 'himself', 'herself', 'ourselves', 'yourself', 'yourselves', 'be', 'is', 'are', 'was', 'were', 'been'
  ]);

  function stemForHint(w) {
    let s = stemEnWord(w);
    if (s.length >= 4 && s.endsWith('e') && !s.endsWith('ee')) {
      s = s.slice(0, -1);
    }
    return s;
  }

  function getHintCoreStems(phraseEn) {
    const clean = String(phraseEn || '')
      .replace(/\(.*?\)/g, ' ')
      .replace(/\/.*/g, ' ')
      .replace(/\.{2,}|…/g, ' ')
      .toLowerCase()
      .replace(/\bone['’]s\b/g, ' ')
      .replace(/[^a-z0-9\s-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const words = clean.split(/\s+/).filter(Boolean);
    const core = words.filter(w => w.length > 1 && !HINT_FUNC_WORDS.has(w)).map(stemForHint);
    return core.length > 0 ? core : words.map(stemForHint);
  }

  function normHintVi(vi) {
    return String(vi || '')
      .replace(/\(.*?\)/g, ' ')
      .replace(/\.{2,}|…/g, ' ')
      .toLowerCase()
      .replace(/[.,!?;:"'’\-–—]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function matchOrderedPart(partClean, normEn, enWords, enHintStems, startFrom) {
    const pWords = partClean.split(/\s+/).filter(w => w.length > 1 && !HINT_FUNC_WORDS.has(w));
    if (pWords.length === 0) return -1;
    const pStems = pWords.map(stemForHint);

    if (pStems.length === 1) {
      const ps = pStems[0];
      if (pWords[0].length < 4 && pWords[0].length < 2) return -1;
      for (let i = startFrom; i < enHintStems.length; i++) {
        if (enWords[i] === pWords[0] || (pWords[0].length >= 4 && enHintStems[i] === ps)) {
          return i;
        }
      }
      return -1;
    }

    const maxSpan = pStems.length + 2;
    for (let start = startFrom; start < enHintStems.length; start++) {
      if (enHintStems[start] !== pStems[0] && enWords[start] !== pWords[0]) continue;
      let cur = start;
      let ok = true;
      for (let j = 1; j < pStems.length; j++) {
        let found = -1;
        const limit = Math.min(enHintStems.length - 1, start + maxSpan + j - 1);
        for (let k = cur + 1; k <= limit; k++) {
          if (enHintStems[k] === pStems[j] || enWords[k] === pWords[j]) {
            found = k;
            break;
          }
        }
        if (found === -1) { ok = false; break; }
        cur = found;
      }
      if (ok && (cur - start) <= maxSpan + 1) {
        return cur;
      }
    }
    return -1;
  }

  function phraseMatchesEnStrict(phraseEn, normEn, enWords, enHintStems) {
    const raw = String(phraseEn || '').replace(/\(.*?\)/g, ' ').replace(/\/.*/g, ' ');
    // Support ellipsis patterns like "incorporate ... into daily meals"
    if (/\.{2,}|…/.test(raw)) {
      const parts = raw
        .split(/\.{2,}|…/)
        .map(p => p.toLowerCase().replace(/\bone['’]s\b/g, ' ').replace(/[^a-z0-9'\s-]/g, ' ').replace(/\s+/g, ' ').trim())
        .filter(Boolean);
      if (parts.length >= 2) {
        let pos = 0;
        for (const part of parts) {
          const endIdx = matchOrderedPart(part, normEn, enWords, enHintStems, pos);
          if (endIdx === -1) return { matched: false, exact: false };
          pos = endIdx + 1;
        }
        return { matched: true, exact: true };
      }
    }

    const cleanEn = raw
      .toLowerCase()
      .replace(/\bone['’]s\b/g, ' ')
      .replace(/[^a-z0-9'\s-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!cleanEn) return { matched: false, exact: false };

    // 1. Direct contiguous phrase match in English sentence
    if ((' ' + normEn + ' ').includes(' ' + cleanEn + ' ')) {
      return { matched: true, exact: true };
    }

    // 2. Ordered tight-window stem match in English sentence
    // Guard: if a multi-word phrase (like "on time", "learn about", "in person") has only 1 non-function word,
    // require ALL of its function words (prepositions/particles) to also appear near it in normEn so "on time" never matches bare "time" and "learn about" never matches bare "learning".
    const rawTokens = cleanEn.split(/\s+/).filter(Boolean);
    const contentWords = rawTokens.filter(w => w.length > 1 && !HINT_FUNC_WORDS.has(w));
    if (rawTokens.length >= 2 && contentWords.length <= 1) {
      const funcWords = rawTokens.filter(w => HINT_FUNC_WORDS.has(w));
      const hasAllFuncs = funcWords.every(fw => (' ' + normEn + ' ').includes(' ' + fw + ' '));
      if (!hasAllFuncs) return { matched: false, exact: false };
      // Also verify tight proximity between the content word and its required preposition/particle
      const cw = contentWords[0];
      const cwStem = stemForHint(cw);
      const cwIdx = enWords.findIndex((w, i) => w === cw || (cw.length >= 4 && enHintStems[i] === cwStem));
      if (cwIdx === -1) return { matched: false, exact: false };
      const windowSlice = enWords.slice(Math.max(0, cwIdx - 2), Math.min(enWords.length, cwIdx + 4));
      if (!funcWords.every(fw => windowSlice.includes(fw))) return { matched: false, exact: false };
      return { matched: true, exact: false };
    }

    const endIdx = matchOrderedPart(cleanEn, normEn, enWords, enHintStems, 0);
    if (endIdx !== -1) {
      return { matched: true, exact: false };
    }

    return { matched: false, exact: false };
  }

  function phraseMatchesViStrict(phraseVi, normVi) {
    const variants = String(phraseVi || '')
      .split(/[\/;]/)
      .map(normHintVi)
      .filter(v => v.length >= 4);
    return variants.some(v => (' ' + normVi + ' ').includes(' ' + v + ' '));
  }

  function areHintsRedundant(a, b) {
    const aEn = a.en.toLowerCase().replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, ' ').trim();
    const bEn = b.en.toLowerCase().replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, ' ').trim();
    if (!aEn || !bEn) return true;
    if (aEn === bEn || (' ' + aEn + ' ').includes(' ' + bEn + ' ') || (' ' + bEn + ' ').includes(' ' + aEn + ' ')) {
      return true;
    }

    // Core content stems subset/equivalence check (collapses "make own decisions" + "make their own decisions" + "make decisions")
    const sa = new Set(getHintCoreStems(a.en));
    const sb = new Set(getHintCoreStems(b.en));
    const inter = [...sa].filter(x => sb.has(x));
    if (inter.length > 0) {
      if (inter.length === sa.size || inter.length === sb.size) return true;
      // Also collapse minor emphasis modifier "own" ("make own decisions" vs "make decisions")
      const saNoOwn = [...sa].filter(x => x !== 'own');
      const sbNoOwn = [...sb].filter(x => x !== 'own');
      if (saNoOwn.length > 0 && sbNoOwn.length > 0) {
        const interNoOwn = saNoOwn.filter(x => sbNoOwn.includes(x));
        if (interNoOwn.length === saNoOwn.length || interNoOwn.length === sbNoOwn.length) return true;
      }
    }

    // Identical or overlapping Vietnamese meaning
    const vaList = String(a.vi || '').split(/[\/;]/).map(normHintVi).filter(Boolean);
    const vbList = String(b.vi || '').split(/[\/;]/).map(normHintVi).filter(Boolean);
    for (const va of vaList) {
      for (const vb of vbList) {
        if (va === vb) return true;
        if (inter.length >= 1 && (va.includes(vb) || vb.includes(va))) return true;
      }
    }
    return false;
  }

  function buildRichSentenceVocabHints(ex, topic) {
    const enSent = stripHtmlTags(ex.en || '');
    const viSent = stripHtmlTags(ex.vi || '');
    const normEn = enSent.toLowerCase().replace(/[^a-z0-9'\s-]/g, ' ').replace(/\s+/g, ' ').trim();
    const normVi = normHintVi(viSent);
    const enWords = normEn.split(/\s+/).filter(Boolean);
    const enHintStems = enWords.map(stemForHint);

    const candidates = [];
    const fallbackExColls = [];

    // Priority 1: Exercise-specific collocations (filtered so irrelevant auto-filled connectors/phrases don't leak in)
    if (Array.isArray(ex.collocations)) {
      ex.collocations.forEach(c => {
        if (c && c.en && c.vi) {
          const item = { en: c.en.trim(), vi: c.vi.trim(), tag: 'Từ khóa câu', priority: 1 };
          const enMatch = phraseMatchesEnStrict(item.en, normEn, enWords, enHintStems);
          const viMatch = phraseMatchesViStrict(item.vi, normVi);
          if (enMatch.matched || viMatch) {
            candidates.push({ ...item, exactEn: enMatch.exact, enMatched: enMatch.matched });
          } else if (!/^(as a result|in addition|at the same time|over time|on a daily basis|therefore|however|moreover|furthermore|for example|for instance|consequently)$/i.test(item.en)) {
            fallbackExColls.push({ ...item, exactEn: false, enMatched: false });
          }
        }
      });
    }

    // Priority 2: Topic-level vocabulary & vocab_step strictly matched to English sentence
    const topicPool = collectAllTopicVocabPool(topic);
    topicPool.forEach(item => {
      const enMatch = phraseMatchesEnStrict(item.en, normEn, enWords, enHintStems);
      if (enMatch.matched) {
        candidates.push({ ...item, exactEn: enMatch.exact, enMatched: true });
      }
    });

    // Priority 3: Built-in VSTEP Academic Bank strictly matched to English sentence
    VSTEP_ESSAY_VOCAB_BANK.forEach(item => {
      const enMatch = phraseMatchesEnStrict(item.en, normEn, enWords, enHintStems);
      if (enMatch.matched) {
        candidates.push({ ...item, priority: 3, exactEn: enMatch.exact, enMatched: true });
      }
    });

    const poolToUse = candidates.length > 0 ? candidates : fallbackExColls;

    // Prefer exact sentence matches, richer multi-word collocations, and grammatically complete phrases over fragments/duplicates
    const rankScore = (it) => {
      const stemsCount = getHintCoreStems(it.en).length;
      return (it.exactEn ? 1000 : 0)
        + (it.enMatched ? 250 : 0)
        + Math.min(stemsCount, 5) * 45
        + (it.en.length * 0.6)
        - (it.priority * 12);
    };
    poolToUse.sort((a, b) => rankScore(b) - rankScore(a));

    const unique = [];
    poolToUse.forEach(item => {
      if (!unique.some(u => areHintsRedundant(u, item))) {
        unique.push(item);
      }
    });

    // Sort by appearance position in enSent so learners translate left-to-right effortlessly
    const getPos = (phrase) => {
      const clean = phrase.toLowerCase().replace(/\(.*?\)/g, '').replace(/\.{2,}|…/g, ' ').replace(/[^a-z0-9'\s-]/g, ' ').replace(/\s+/g, ' ').trim();
      const idx = normEn.indexOf(clean);
      if (idx !== -1) return idx;
      const firstWord = clean.split(/\s+/).find(w => w.length >= 3 && !HINT_FUNC_WORDS.has(w)) || clean;
      const wIdx = normEn.indexOf(stemForHint(firstWord));
      return wIdx !== -1 ? wIdx : 9999;
    };

    unique.sort((a, b) => getPos(a.en) - getPos(b.en));
    return unique.slice(0, 10);
  }

  window.insertVocabHintIntoTrans = function (idx, phrase) {
    const ta = document.getElementById(`trans-input-${idx}`);
    if (!ta) return;
    const cleanPhrase = String(phrase || '').replace(/\(.*?\)/g, '').trim();
    if (!cleanPhrase) return;
    const start = ta.selectionStart != null ? ta.selectionStart : ta.value.length;
    const end = ta.selectionEnd != null ? ta.selectionEnd : ta.value.length;
    const before = ta.value.slice(0, start);
    const after = ta.value.slice(end);
    const needSpaceBefore = before.length > 0 && !/\s$/.test(before);
    const needSpaceAfter = after.length > 0 && !/^\s/.test(after);
    const insertText = (needSpaceBefore ? ' ' : '') + cleanPhrase + (needSpaceAfter ? ' ' : '');
    ta.value = before + insertText + after;
    const newPos = before.length + insertText.length;
    ta.focus();
    try { ta.setSelectionRange(newPos, newPos); } catch (e) {}
    if (typeof saveTransInput === 'function') saveTransInput(idx);
    playPopSound();
  };

  window.toggleProVocabDropdown = function (idx) {
    const panel = document.getElementById(`trans-vocab-hints-${idx}`);
    const btn = document.getElementById(`vocab-dropdown-btn-${idx}`);
    if (!panel || !btn) return;
    const isOpen = panel.classList.toggle('is-open');
    btn.classList.toggle('is-open', isOpen);
    const labelEl = btn.querySelector('.vocab-btn-label');
    const count = btn.getAttribute('data-count') || '0';
    if (labelEl) {
      labelEl.textContent = isOpen
        ? `Ẩn gợi ý từ vựng & cụm từ (${count} cụm)`
        : `Gợi ý từ vựng & cụm từ (${count} cụm)`;
    }
    playPopSound();
  };

  // --- Accurate Clause Splitting & Multi-Criteria Sentence Evaluation ---
  const STOP_WORDS_EVAL = new Set([
    'a', 'an', 'the', 'is', 'am', 'are', 'was', 'were', 'be', 'been', 'being',
    'to', 'of', 'in', 'on', 'at', 'for', 'with', 'by', 'from', 'as', 'into', 'about',
    'and', 'or', 'that', 'this', 'these', 'those', 'it', 'its', 'they', 'them', 'their',
    'we', 'us', 'our', 'you', 'your', 'i', 'my', 'me', 'can', 'may', 'will', 'would', 'should', 'could',
    'has', 'have', 'had', 'do', 'does', 'did', 'not', 'very', 'more', 'most', 'some', 'many', 'such', 'there'
  ]);

  function extractContentWords(str) {
    return String(str || '')
      .toLowerCase()
      .replace(/[^a-z0-9'\s-]/g, ' ')
      .split(/\s+/)
      .filter(w => w.length >= 2 && !STOP_WORDS_EVAL.has(w));
  }

  function buildDynamicEssayClauses(ex) {
    const enFull = stripHtmlTags(ex.en || '').trim();
    const viFull = stripHtmlTags(ex.vi || '').trim();

    // Split EN by sentence or major clause boundaries
    let enParts = enFull
      .split(/(?<=[.!?])\s+/)
      .map(s => s.trim())
      .filter(Boolean);

    if (enParts.length === 1) {
      // Split single long sentence into meaningful clauses
      const splitByClause = enFull
        .split(/(?:,\s+(?=(?:which|while|whereas|although|though|because|since|so|but|and|for example|for instance|such as|including|especially)\b)|;\s+|\s+(?=(?:because|since|although|while|whereas|so that)\b))/i)
        .map(s => s.trim())
        .filter(s => s.split(/\s+/).length >= 3);

      if (splitByClause.length >= 2) {
        enParts = splitByClause;
      } else {
        // Check if sentence starts with a connector + comma ("In recent years, ...", "On the one hand, ...")
        const mConn = enFull.match(/^([A-Za-z\s'-]{3,28},)\s+(.+)$/);
        if (mConn && mConn[2].split(/\s+/).length >= 5) {
          // Split remaining main clause roughly if very long (> 14 words)
          const rest = mConn[2].trim();
          const restWords = rest.split(/\s+/);
          if (restWords.length >= 14) {
            const mid = Math.floor(restWords.length / 2);
            enParts = [mConn[1], restWords.slice(0, mid).join(' '), restWords.slice(mid).join(' ')];
          } else {
            enParts = [mConn[1], rest];
          }
        } else {
          // Fallback: split a long single clause into Subject/Opening & Core Idea
          const words = enFull.split(/\s+/);
          if (words.length >= 12) {
            const mid = Math.floor(words.length / 2);
            enParts = [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
          } else {
            enParts = [enFull];
          }
        }
      }
    }

    // Cap at 4 clauses max so feedback stays crisp and pedagogical
    while (enParts.length > 4) {
      const last = enParts.pop();
      enParts[enParts.length - 1] = enParts[enParts.length - 1] + ' ' + last;
    }

    // Split VI proportionally for clear Vietnamese explanation per clause
    let viParts = viFull
      .split(/(?<=[.!?])\s+/)
      .map(s => s.trim())
      .filter(Boolean);
    if (viParts.length !== enParts.length) {
      const viByComma = viFull
        .split(/(?:,\s+|\s+(?=(?:vì|bởi vì|mặc dù|trong khi|để|nhưng|nên|do đó)\b))/i)
        .map(s => s.trim())
        .filter(Boolean);
      if (viByComma.length >= enParts.length) {
        viParts = [];
        const step = viByComma.length / enParts.length;
        for (let i = 0; i < enParts.length; i++) {
          const from = Math.floor(i * step);
          const to = i === enParts.length - 1 ? viByComma.length : Math.floor((i + 1) * step);
          viParts.push(viByComma.slice(from, Math.max(from + 1, to)).join(', '));
        }
      } else {
        viParts = enParts.map((_, i) => (i === 0 ? viFull : ''));
      }
    }

    const labelClause = (enSeg, idx, total) => {
      const low = enSeg.toLowerCase();
      if (/^(in recent years|nowadays|today|currently|on the one hand|on the other hand|firstly|first of all|to begin with|secondly|in addition|furthermore|moreover|however|therefore|as a result|in conclusion|to sum up|from my perspective|in my opinion|for example|for instance)\b/.test(low) && enSeg.split(/\s+/).length <= 5) {
        return 'Liên từ mở đầu / Dẫn ý (Connector)';
      }
      if (/^(because|since|due to|as\b)/i.test(low)) return 'Vế giải thích / Nguyên nhân (Reason)';
      if (/^(which|so that|therefore|as a result|consequently|leading to)/i.test(low)) return 'Vế hệ quả / Mở rộng ý (Result / Extension)';
      if (/^(for example|for instance|such as|including)/i.test(low)) return 'Vế ví dụ minh họa (Example)';
      if (/^(although|even though|while|whereas|but|however)/i.test(low)) return 'Vế tương phản / Nhượng bộ (Contrast)';
      if (idx === 0) return 'Vế mở đầu & Chủ đề chính (Opening / Subject)';
      if (idx === total - 1 && total >= 2) return 'Vế hoàn thiện ý / Chi tiết hỗ trợ (Supporting Detail)';
      return 'Vế luận điểm cốt lõi (Core Idea)';
    };

    return enParts.map((enSeg, idx) => ({
      name: labelClause(enSeg, idx, enParts.length),
      enSeg,
      viSeg: viParts[idx] || ''
    }));
  }

  function evaluateClauseMatch(clause, userTokens, lowerUser) {
    const cleanSeg = clause.enSeg.toLowerCase().replace(/[^a-z0-9'\s-]/g, ' ').replace(/\s+/g, ' ').trim();
    if (!cleanSeg) return true;

    // Direct phrase match
    if (lowerUser.includes(cleanSeg)) return true;

    // For short connector clauses (e.g. "On the one hand,", "In recent years,")
    const segAllWords = cleanSeg.split(/\s+/).filter(Boolean);
    const contentWords = extractContentWords(cleanSeg);
    const targetWords = contentWords.length > 0 ? contentWords : segAllWords;

    if (targetWords.length === 0) return true;

    let hit = 0;
    targetWords.forEach(tw => {
      if (userTokens.some(ut => areWordsSemanticallyEquivalent(ut, tw))) {
        hit++;
      }
    });

    const ratio = hit / targetWords.length;
    const threshold = targetWords.length <= 2 ? 0.5 : 0.45;
    return ratio >= threshold;
  }

  function diagnoseEssaySentence(userText, ex, topic) {
    const cleanUser = String(userText || '').trim();
    const modelEn = stripHtmlTags(ex.en || '').trim();
    const clauses = buildDynamicEssayClauses(ex);

    // 0. Check empty or invalid non-English / gibberish input (Fixes the "Ư -> 15%" bug!)
    const hasVietnameseDiacritics = /[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]/i.test(cleanUser);
    const englishWordTokens = cleanUser
      .replace(/[^a-zA-Z0-9'\s-]/g, ' ')
      .split(/\s+/)
      .filter(w => /[a-zA-Z]{2,}/.test(w) || /^(I|a)$/i.test(w));

    const isInvalidInput = !cleanUser || hasVietnameseDiacritics || englishWordTokens.length < 2;

    if (isInvalidInput) {
      const evaluatedClauses = clauses.map(c => ({ ...c, passed: false }));
      const grammarIssues = [];
      if (!cleanUser) {
        grammarIssues.push({
          type: 'warning',
          title: 'Chưa nhập câu dịch',
          message: 'Bạn chưa nhập nội dung câu dịch. Hãy tham khảo danh sách <strong>Gợi ý từ vựng</strong> ngay phía trên và tự dịch sang tiếng Anh.'
        });
      } else if (hasVietnameseDiacritics) {
        grammarIssues.push({
          type: 'warning',
          title: 'Phát hiện ký tự Tiếng Việt trong câu dịch',
          message: `Nội dung bạn nhập ("<code>${escapeHtml(cleanUser)}</code>") có chứa chữ tiếng Việt có dấu. Bạn cần viết câu hoàn chỉnh bằng <strong>tiếng Anh</strong>.`
        });
      } else {
        grammarIssues.push({
          type: 'warning',
          title: 'Nội dung quá ngắn / Chưa thành câu tiếng Anh',
          message: `Bạn mới nhập "<code>${escapeHtml(cleanUser)}</code>" (chưa đủ thành phần câu tiếng Anh tối thiểu). Hãy viết đầy đủ chủ ngữ, động từ và ý chính của câu.`
        });
      }
      return {
        score: 0,
        isCorrect: false,
        statusClass: 'score-review',
        statusText: !cleanUser ? 'Chưa nhập câu trả lời' : 'Chưa phải câu tiếng Anh hợp lệ',
        statusIcon: 'fa-circle-xmark',
        evaluatedClauses,
        passedCount: 0,
        totalCount: evaluatedClauses.length,
        grammarIssues,
        diffHtml: cleanUser
          ? `<span class="wrong" title="Không phải câu tiếng Anh hợp lệ">${escapeHtml(cleanUser)}</span>`
          : '<em style="color: var(--text-muted);">(Chưa nhập nội dung)</em>'
      };
    }

    const lowerUser = cleanUser.toLowerCase();
    const userTokensAll = lowerUser.replace(/[^a-z0-9'\s-]/g, ' ').split(/\s+/).filter(Boolean);
    const modelContentWords = extractContentWords(modelEn);
    const userContentWords = extractContentWords(cleanUser);

    // 1. Evaluate each core clause
    const evaluatedClauses = clauses.map(c => ({
      ...c,
      passed: evaluateClauseMatch(c, userTokensAll, lowerUser)
    }));
    const passedCount = evaluatedClauses.filter(c => c.passed).length;
    const totalCount = evaluatedClauses.length;
    const clauseRatio = totalCount > 0 ? passedCount / totalCount : 0;

    // 2. Semantic content coverage score
    let matchedContent = 0;
    modelContentWords.forEach(mw => {
      if (userTokensAll.some(ut => areWordsSemanticallyEquivalent(ut, mw))) {
        matchedContent++;
      }
    });
    const contentRatio = modelContentWords.length > 0 ? (matchedContent / modelContentWords.length) : 0;

    // 3. Detailed Grammar, Mechanics, Preposition, Collocation & Spelling checks
    const grammarIssues = [];
    const spellingBadWords = new Map();
    const grammarBadWords = new Set();

    // 3.1 Sentence capitalization
    const firstChar = cleanUser.charAt(0);
    if (!/[A-Z]/.test(firstChar)) {
      grammarIssues.push({
        type: 'warning',
        title: 'Viết hoa chữ cái đầu câu',
        message: `Chữ cái đầu câu "<code>${escapeHtml(firstChar)}</code>" chưa được viết hoa. Câu tiếng Anh chuẩn luôn bắt đầu bằng chữ in hoa.`
      });
    }

    // 3.2 Ending punctuation
    if (!/[.!?]$/.test(cleanUser)) {
      grammarIssues.push({
        type: 'warning',
        title: 'Dấu kết thúc câu',
        message: 'Câu của bạn chưa có dấu chấm kết thúc (<code>.</code>). Luôn kết thúc câu hoàn chỉnh bằng dấu câu.'
      });
    }

    // 3.3 Standalone lowercase 'i'
    if (/(?:^|\s)i(?:\s|'|$)/.test(cleanUser)) {
      grammarBadWords.add('i');
      grammarIssues.push({
        type: 'warning',
        title: "Đại từ 'I' viết thường",
        message: 'Đại từ nhân xưng <code>I</code> trong tiếng Anh luôn luôn phải viết hoa ở mọi vị trí trong câu.'
      });
    }

    // 3.4 Comma after opening academic connector
    const openConn = cleanUser.match(/^(Firstly|Secondly|Thirdly|Finally|However|Therefore|Moreover|Furthermore|In addition|On the one hand|On the other hand|In conclusion|To sum up|For example|For instance|In recent years|As a result|Consequently|Overall|Besides)\s+[a-zA-Z]/i);
    if (openConn) {
      grammarIssues.push({
        type: 'warning',
        title: 'Thiếu dấu phẩy sau từ nối đầu câu',
        message: `Sau cụm liên từ mở đầu "<code>${escapeHtml(openConn[1])}</code>" cần có dấu phẩy: hãy viết <code>${escapeHtml(openConn[1])}, ...</code>.`
      });
    }

    // 3.5 Academic contractions check (Task 2 Essay must avoid contractions)
    const contractionMap = {
      "don't": 'do not', "doesn't": 'does not', "didn't": 'did not', "can't": 'cannot',
      "couldn't": 'could not', "won't": 'will not', "wouldn't": 'would not', "shouldn't": 'should not',
      "isn't": 'is not', "aren't": 'are not', "wasn't": 'was not', "weren't": 'were not',
      "haven't": 'have not', "hasn't": 'has not', "it's": 'it is', "that's": 'that is',
      "they're": 'they are', "we're": 'we are', "i'm": 'I am'
    };
    Object.keys(contractionMap).forEach(contr => {
      const rx = new RegExp(`\\b${contr.replace("'", "['’]")}\\b`, 'i');
      if (rx.test(cleanUser)) {
        grammarBadWords.add(contr);
        grammarIssues.push({
          type: 'warning',
          title: 'Tránh viết tắt trong văn luận học thuật',
          message: `Bài luận VSTEP Task 2 yêu cầu văn phong trang trọng (Formal). Nên viết đầy đủ <code>${contractionMap[contr]}</code> thay vì <code>${contr}</code>.`
        });
      }
    });

    // 3.6 Modal + to V error
    const modalTo = cleanUser.match(/\b(can|could|should|will|would|may|might|must)\s+to\s+([a-z]+)\b/i);
    if (modalTo) {
      grammarBadWords.add(modalTo[1].toLowerCase());
      grammarIssues.push({
        type: 'warning',
        title: "Sau động từ khiếm khuyết không dùng 'to'",
        message: `Sau <code>${modalTo[1]}</code> luôn dùng động từ nguyên mẫu không 'to': sửa <code>${modalTo[0]}</code> thành <code>${modalTo[1]} ${modalTo[2]}</code>.`
      });
    }

    // 3.7 Missing 'to be' before common adjectives
    const adjList = 'important|convenient|popular|common|flexible|useful|harmful|beneficial|necessary|essential|easy|difficult|hard|expensive|cheap|affordable|effective|serious|dangerous|healthy|unhealthy|stressful|busy|good|bad';
    const missBe = cleanUser.match(new RegExp(`\\b(it|this|that|online learning|public transport|traffic|pollution)\\s+(${adjList})\\b`, 'i'));
    if (missBe) {
      grammarIssues.push({
        type: 'warning',
        title: "Thiếu động từ 'to be' (is)",
        message: `Trước tính từ <code>${missBe[2]}</code> cần có động từ liên kết 'to be': hãy sửa <code>${missBe[0]}</code> thành <code>${missBe[1]} is ${missBe[2]}</code>.`
      });
    }

    // 3.8 Subject-Verb Agreement quick patterns
    const svaSing = cleanUser.match(/\b(it|this|that|online learning|distance learning|technology|the internet|the government|society|pollution|public transport)\s+(help|make|allow|enable|provide|give|cause|create|affect|reduce|increase|have|bring|offer|lead)\b/i);
    if (svaSing) {
      const verb = svaSing[2].toLowerCase();
      const fixedVerb = verb === 'have' ? 'has' : (verb.endsWith('s') ? verb : verb + 's');
      grammarBadWords.add(verb);
      grammarIssues.push({
        type: 'warning',
        title: 'Hòa hợp chủ ngữ – động từ (số ít)',
        message: `Chủ ngữ số ít <code>${svaSing[1]}</code> ở thì hiện tại đơn cần chia động từ số ít: sửa <code>${svaSing[0]}</code> thành <code>${svaSing[1]} ${fixedVerb}</code>.`
      });
    }
    const svaPlur = cleanUser.match(/\b(students|learners|people|children|parents|individuals|employees|benefits|drawbacks|advantages|disadvantages|solutions|they|we)\s+(is|was|has|helps|makes|allows|provides|gives|causes|creates|affects|reduces|increases|brings|offers)\b/i);
    if (svaPlur) {
      const verb = svaPlur[2].toLowerCase();
      const mapPlur = { is: 'are', was: 'were', has: 'have' };
      const fixedVerb = mapPlur[verb] || verb.replace(/s$/, '');
      grammarBadWords.add(verb);
      grammarIssues.push({
        type: 'warning',
        title: 'Hòa hợp chủ ngữ – động từ (số nhiều)',
        message: `Chủ ngữ số nhiều <code>${svaPlur[1]}</code> cần động từ số nhiều: sửa <code>${svaPlur[0]}</code> thành <code>${svaPlur[1]} ${fixedVerb}</code>.`
      });
    }

    // 3.9 Prepositions & Academic Collocations
    const prepRules = [
      { rx: /\bspend\s+(?:a lot of\s+|much\s+|more\s+|less\s+|their\s+|our\s+)?(time|money|hours|days)\s+for\b/i, title: "Giới từ đi với 'spend'", msg: "Cấu trúc chuẩn là <code>spend time/money on [sth/V-ing]</code>, không dùng giới từ <code>for</code>." },
      { rx: /\bfocus\s+(to|in|at|for)\b/i, title: "Giới từ đi với 'focus'", msg: "Động từ <code>focus</code> luôn đi với giới từ <code>on</code> (<code>focus on something</code>)." },
      { rx: /\bparticipate\s+(on|to|for|at)\b/i, title: "Giới từ đi với 'participate'", msg: "Động từ <code>participate</code> đi với giới từ <code>in</code> (<code>participate in activities</code>)." },
      { rx: /\bdepend\s+(in|of|to|for)\b/i, title: "Giới từ đi với 'depend'", msg: "Động từ <code>depend</code> luôn đi với giới từ <code>on</code> (<code>depend on something</code>)." },
      { rx: /\b(impact|effect|influence)\s+(for|to|with)\b/i, title: "Giới từ đi với 'impact / effect'", msg: "Danh từ <code>impact / effect / influence</code> đi với giới từ <code>on</code> (ví dụ: <code>have a negative impact on...</code>)." },
      { rx: /\b(an\s+advice|advices|an\s+information|informations|knowledges)\b/i, title: 'Danh từ không đếm được', msg: 'Các danh từ <code>advice, information, knowledge</code> không đếm được (không dùng <code>an</code> hay thêm <code>-s</code>).' },
      { rx: /\b(many\s+(?:money|time|information|advice|knowledge|pollution|traffic)|much\s+(?:people|students|learners|children|cars|problems|reasons|benefits))\b/i, title: "Phân biệt 'many' và 'much'", msg: 'Dùng <code>many</code> cho danh từ đếm được số nhiều (<code>many students/problems</code>) và <code>much</code> cho danh từ không đếm được (<code>much time/money</code>).' }
    ];
    prepRules.forEach(r => {
      if (r.rx.test(cleanUser)) {
        grammarIssues.push({ type: 'warning', title: r.title, message: r.msg });
      }
    });

    // 3.10 Spelling Check (using app.js dictionary + topic/model vocabulary to prevent false positives)
    const validDict = (typeof getValidWordDictionary === 'function') ? new Set(getValidWordDictionary()) : new Set();
    const modelWordList = modelEn.toLowerCase().replace(/[^a-z0-9'\s-]/g, ' ').split(/\s+/).filter(Boolean);
    modelWordList.forEach(w => {
      validDict.add(w);
      validDict.add(w.replace(/[^a-z]/g, ''));
      validDict.add(stemEnWord(w));
    });
    ESSAY_SYNONYM_GROUPS.forEach(g => g.forEach(w => validDict.add(w)));
    if (topic && topic.details) {
      collectAllTopicVocabPool(topic).forEach(v => {
        v.en.toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/).forEach(w => { if (w) validDict.add(w); });
      });
    }

    const editDist = (a, b) => {
      if (typeof getLevenshteinDistance === 'function') return getLevenshteinDistance(a, b);
      const m = a.length, n = b.length;
      const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
      for (let i = 0; i <= m; i++) dp[i][0] = i;
      for (let j = 0; j <= n; j++) dp[0][j] = j;
      for (let i = 1; i <= m; i++) {
        for (let j = 1; j <= n; j++) {
          dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] : 1 + Math.min(dp[i - 1][j - 1], dp[i - 1][j], dp[i][j - 1]);
        }
      }
      return dp[m][n];
    };

    const rawTokens = cleanUser.split(/\s+/);
    rawTokens.forEach(rawTok => {
      const pure = rawTok.toLowerCase().replace(/[^a-z]/g, '');
      if (pure.length < 3 || /[0-9]/.test(rawTok)) return;
      if (contractionMap[rawTok.toLowerCase().replace(/[.,!?;:]+$/, '')]) return;
      if (validDict.has(pure) || validDict.has(stemEnWord(pure))) return;
      // Ignore likely proper nouns capitalized in middle
      if (/^[A-Z][a-z]+$/.test(rawTok.replace(/[.,!?;:]+$/, '')) && rawTokens.indexOf(rawTok) > 0) return;

      let best = '';
      let minD = 99;
      for (const mw of modelWordList) {
        const cmw = mw.replace(/[^a-z]/g, '');
        if (cmw.length >= 3 && Math.abs(cmw.length - pure.length) <= 2) {
          const d = editDist(pure, cmw);
          if (d < minD) { minD = d; best = cmw; }
        }
      }
      if (best && ((minD === 1 && best.length >= 4) || (minD === 2 && best.length >= 7))) {
        spellingBadWords.set(pure, best);
        if (!grammarIssues.some(g => g.title === 'Lỗi chính tả (Spelling)' && g.message.includes(pure))) {
          grammarIssues.push({
            type: 'warning',
            title: 'Lỗi chính tả (Spelling)',
            message: `Từ "<code>${escapeHtml(rawTok.replace(/[.,!?;:]+$/, ''))}</code>" có vẻ sai chính tả — bạn nên sửa thành "<code>${escapeHtml(best)}</code>".`
          });
        }
      }
    });

    // 3.11 Too-short check
    const modelLen = modelWordList.length;
    if (modelLen >= 8 && userTokensAll.length < Math.max(4, Math.floor(modelLen * 0.45))) {
      grammarIssues.push({
        type: 'warning',
        title: 'Câu dịch còn quá ngắn so với ý gốc',
        message: `Câu mẫu khoảng <strong>${modelLen} từ</strong>, trong khi bạn mới viết <strong>${userTokensAll.length} từ</strong>. Hãy kiểm tra các vế bị thiếu ở phần trên để bổ sung đầy đủ.`
      });
    }

    // 4. Composite Score Calculation (0 - 100%, truthful and fair)
    const warningCount = grammarIssues.filter(g => g.type === 'warning').length;
    let mechScore = 15;
    if (warningCount === 1) mechScore = 10;
    else if (warningCount === 2) mechScore = 5;
    else if (warningCount >= 3) mechScore = 0;

    let score = Math.round((clauseRatio * 55) + (Math.min(1, contentRatio) * 30) + mechScore);

    // Fair penalty caps so score always matches diagnosis honestly
    if (passedCount === 0) {
      score = Math.min(25, score);
    } else if (passedCount < totalCount) {
      score = Math.min(78, score);
    }
    if (warningCount >= 3) score = Math.min(62, score);
    else if (warningCount === 2) score = Math.min(74, score);
    else if (warningCount === 1) score = Math.min(88, score);

    // Exact or near-perfect boost when clean
    if (warningCount === 0 && passedCount === totalCount && contentRatio >= 0.85) {
      score = Math.max(92, Math.min(100, score));
    }
    score = Math.max(0, Math.min(100, score));

    let statusClass = 'score-review';
    let statusText = 'Chưa đạt • Cần bổ sung ý & sửa lỗi';
    let statusIcon = 'fa-circle-exclamation';

    if (score >= 85 && passedCount === totalCount && warningCount === 0) {
      statusClass = 'score-excellent';
      statusText = 'Xuất sắc • Chính xác & tự nhiên';
      statusIcon = 'fa-circle-check';
    } else if (score >= 70 && passedCount === totalCount) {
      statusClass = 'score-good';
      statusText = warningCount > 0 ? 'Khá tốt • Đủ ý, cần sửa lỗi nhỏ' : 'Khá tốt • Đạt ý chính';
      statusIcon = 'fa-circle-half-stroke';
    } else if (score >= 50) {
      statusClass = 'score-good';
      statusText = 'Cần cải thiện • Thiếu ý hoặc lỗi ngữ pháp';
      statusIcon = 'fa-circle-half-stroke';
    }

    // 5. Visual Word-by-Word Diff HTML
    const diffHtml = rawTokens.map(tok => {
      const pure = tok.toLowerCase().replace(/[^a-z0-9']/g, '');
      const pureAlpha = pure.replace(/[^a-z]/g, '');
      if (spellingBadWords.has(pureAlpha)) {
        return `<span class="wrong" title="Gợi ý sửa: ${escapeHtml(spellingBadWords.get(pureAlpha))}">${escapeHtml(tok)}</span>`;
      }
      if (grammarBadWords.has(pure) || (tok === 'i')) {
        return `<span class="warning-word" title="Cần kiểm tra ngữ pháp / văn phong">${escapeHtml(tok)}</span>`;
      }
      if (modelWordList.some(mw => areWordsSemanticallyEquivalent(pure, mw))) {
        return `<span class="correct">${escapeHtml(tok)}</span>`;
      }
      return `<span class="alt-diff">${escapeHtml(tok)}</span>`;
    }).join(' ');

    const isCorrect = score >= 70 && passedCount === totalCount && warningCount <= 1;

    return {
      score,
      isCorrect,
      statusClass,
      statusText,
      statusIcon,
      evaluatedClauses,
      passedCount,
      totalCount,
      grammarIssues,
      diffHtml
    };
  }

  function renderProDiagnosisHtml(diag, modelEn) {
    return `
      <div class="trans-feedback-container">
        <div class="trans-fb-header">
          <div class="trans-fb-header-title">
            <i class="fa-solid fa-graduation-cap" style="color: var(--accent-primary); font-size: 1.2rem;"></i>
            <span>NHẬN XÉT CHI TIẾT & CHẨN ĐOÁN CÂU DỊCH</span>
          </div>
          <div class="trans-score-pill ${diag.statusClass}">
            <i class="fa-solid ${diag.statusIcon}"></i>
            <span>${diag.score}% • ${diag.statusText}</span>
          </div>
        </div>

        <div class="trans-fb-section">
          <div class="trans-fb-section-title">
            <i class="fa-solid fa-code-compare" style="color: var(--accent-primary);"></i>
            ĐỐI CHIẾU CÂU CỦA BẠN VỚI ĐÁP ÁN GỢI Ý
          </div>
          <div class="trans-diff-card">
            <div style="margin-bottom: 0.65rem;">
              <strong style="color: var(--text-primary); font-size: 0.86rem; display: block; margin-bottom: 0.25rem;">
                <i class="fa-solid fa-pencil" style="font-size: 0.78rem; color: var(--text-muted);"></i> Câu bạn đã viết:
              </strong>
              <div class="trans-diff-view">${diag.diffHtml}</div>
            </div>
            <div class="trans-answer-model">
              <strong style="display: block; margin-bottom: 0.25rem; font-size: 0.86rem;">
                <i class="fa-solid fa-circle-check" style="color: #10b981;"></i> Đáp án chuẩn gợi ý:
              </strong>
              <div style="font-family: var(--font-reading); font-size: 0.98rem;">${escapeHtml(modelEn)}</div>
            </div>
          </div>
        </div>

        <div class="trans-fb-section">
          <div class="trans-fb-section-title">
            <i class="fa-solid fa-list-check" style="color: var(--accent-primary);"></i>
            PHÂN TÍCH CÁC VẾ Ý CỐT LÕI (${diag.passedCount}/${diag.totalCount} VẾ ĐẠT)
          </div>
          <div class="trans-checkpoints-card">
            ${diag.evaluatedClauses.map((cp, cIdx) => `
              <div class="trans-checkpoint-row ${cp.passed ? 'status-pass' : 'status-miss'}">
                <div class="trans-checkpoint-icon ${cp.passed ? 'icon-pass' : 'icon-miss'}">
                  <i class="fa-solid ${cp.passed ? 'fa-circle-check' : 'fa-triangle-exclamation'}"></i>
                </div>
                <div class="trans-checkpoint-content">
                  <div class="trans-checkpoint-title">
                    Vế ${cIdx + 1}: ${escapeHtml(cp.name)}
                    <span class="cp-status-tag ${cp.passed ? 'pass' : 'miss'}">${cp.passed ? '✓ ĐÃ ĐẠT' : '⚠ THIẾU Ý'}</span>
                  </div>
                  <div class="trans-checkpoint-desc">
                    ${cp.passed
                      ? `✓ <em>Bạn đã diễn đạt rõ ý này</em>${cp.viSeg ? `: <strong>${escapeHtml(cp.viSeg)}</strong>` : '.'}`
                      : `⚠️ <strong>Góp ý:</strong> Bạn chưa thể hiện đầy đủ vế ${cp.viSeg ? `"<em>${escapeHtml(cp.viSeg)}</em>"` : 'này'} (gợi ý tiếng Anh: <code>${escapeHtml(cp.enSeg)}</code>).`
                    }
                  </div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="trans-fb-section" style="margin-bottom: 0;">
          ${diag.grammarIssues.length > 0 ? `
            <div class="trans-fb-section-title">
              <i class="fa-solid fa-spell-check" style="color: #f59e0b;"></i>
              LƯU Ý NGỮ PHÁP, GIỚI TỪ & COLLOCATION (${diag.grammarIssues.length} ĐIỂM CẦN LƯU Ý)
            </div>
            <div class="trans-grammar-box">
              ${diag.grammarIssues.map(gi => `
                <div class="trans-grammar-item">
                  <strong style="color: ${gi.type === 'warning' ? '#b45309' : 'var(--accent-primary)'};">
                    <i class="fa-solid ${gi.type === 'warning' ? 'fa-triangle-exclamation' : 'fa-lightbulb'}"></i>
                    ${escapeHtml(gi.title)}:
                  </strong>
                  <span>${gi.message}</span>
                </div>
              `).join('')}
            </div>
          ` : `
            <div class="trans-grammar-box is-clean">
              <div class="trans-grammar-item" style="color: #047857;">
                <i class="fa-solid fa-circle-check" style="color: #10b981;"></i>
                <strong>Ngữ pháp, chính tả & dấu câu chuẩn xác:</strong> Câu dịch của bạn không mắc lỗi ngữ pháp, chính tả hay giới từ thường gặp!
              </div>
            </div>
          `}
        </div>
      </div>
    `;
  }

  function enhanceRenderedTranslationCards() {
    if (typeof currentTopic === 'undefined' || !currentTopic || !currentTopic.has_full_details || !currentTopic.details) return;
    if (typeof buildTranslationExercises !== 'function') return;

    const exercises = buildTranslationExercises(currentTopic, currentTransLevel, currentCategory);
    const cards = document.querySelectorAll('#ws-translation-list .translation-card');
    if (!cards.length || !exercises.length) return;

    cards.forEach((card, idx) => {
      const ex = exercises[idx];
      if (!ex) return;

      const richHints = buildRichSentenceVocabHints(ex, currentTopic);
      const safeHints = richHints.length > 0 ? richHints : [{ en: stripHtmlTags(ex.en).split(/\s+/).slice(0, 4).join(' '), vi: 'Cụm từ mở đầu câu mẫu', tag: 'Gợi ý' }];

      const dropdownHtml = `
        <div class="pro-vocab-dropdown-wrap">
          <button type="button" class="pro-vocab-dropdown-btn" id="vocab-dropdown-btn-${idx}" data-count="${safeHints.length}" onclick="toggleProVocabDropdown(${idx})">
            <span class="pro-vocab-btn-left">
              <i class="fa-solid fa-lightbulb" style="color: #f59e0b;"></i>
              <span class="vocab-btn-label">Gợi ý từ vựng & cụm từ (${safeHints.length} cụm)</span>
            </span>
            <i class="fa-solid fa-chevron-down pro-vocab-chevron"></i>
          </button>
          <div class="pro-vocab-dropdown-panel" id="trans-vocab-hints-${idx}">
            <div class="pro-vocab-dropdown-hint-bar">
              <span><i class="fa-solid fa-keyboard"></i> Tham khảo từ/cụm từ bên dưới và <strong>tự tay gõ</strong> vào ô dịch để ghi nhớ sâu hơn</span>
            </div>
            <ul class="pro-vocab-list">
              ${safeHints.map(h => {
                const escapedEn = escapeHtml(h.en);
                const escapedVi = escapeHtml(h.vi);
                return `
                  <li class="pro-vocab-item">
                    <div class="pro-vocab-item-main">
                      <span class="pro-vocab-tag">${escapeHtml(h.tag || 'Từ vựng')}</span>
                      <strong class="pro-vocab-en">${escapedEn}</strong>
                      <span class="pro-vocab-sep">—</span>
                      <span class="pro-vocab-vi">${escapedVi}</span>
                    </div>
                  </li>
                `;
              }).join('')}
            </ul>
          </div>
        </div>
      `;

      // Replace old vocab toggle wrapper or insert right after .trans-vi-prompt
      const oldWrap = card.querySelector('.trans-vocab-toggle-wrapper');
      if (oldWrap) {
        oldWrap.outerHTML = dropdownHtml;
      } else {
        const promptEl = card.querySelector('.trans-vi-prompt');
        if (promptEl) promptEl.insertAdjacentHTML('afterend', dropdownHtml);
      }

      // Upgrade action buttons: primary "Kiểm tra & Chẩn đoán câu dịch" + secondary collapse button
      const actionsEl = card.querySelector('.trans-actions');
      if (actionsEl) {
        actionsEl.innerHTML = `
          <button type="button" class="btn btn-primary pro-btn-diagnose" id="trans-check-btn-${idx}" onclick="checkTranslation(${idx})">
            <i class="fa-solid fa-magnifying-glass-chart"></i> Kiểm tra & Nhận xét chi tiết
          </button>
          <button type="button" class="btn btn-secondary pro-btn-collapse" id="trans-hide-btn-${idx}" style="display: none;" onclick="hideProTransAnswer(${idx})">
            <i class="fa-solid fa-chevron-up"></i> Thu gọn nhận xét
          </button>
        `;
      }

      // Clean duplicate raw answer title inside #trans-answer-box-${idx}
      const ansBox = card.querySelector(`#trans-answer-box-${idx}`);
      if (ansBox) {
        ansBox.innerHTML = `<div id="trans-eval-result-${idx}"></div>`;
      }
    });
  }

  window.hideProTransAnswer = function (idx) {
    const ansBox = document.getElementById(`trans-answer-box-${idx}`);
    const hideBtn = document.getElementById(`trans-hide-btn-${idx}`);
    if (ansBox) ansBox.classList.remove('active');
    if (hideBtn) hideBtn.style.display = 'none';
  };

  function installTranslationProUpgrade() {
    // 1. Wrap renderTranslationExercises to attach rich collapsible vocab dropdowns
    if (typeof window.renderTranslationExercises === 'function') {
      const origRenderTrans = window.renderTranslationExercises;
      window.renderTranslationExercises = function () {
        const res = origRenderTrans.apply(this, arguments);
        try { enhanceRenderedTranslationCards(); } catch (e) { console.error(e); }
        return res;
      };
    }

    // 2. Replace checkTranslation with accurate clause-by-clause diagnosis while preserving ALL tracking/gating logic
    window.checkTranslation = function (idx) {
      const ansBox = document.getElementById(`trans-answer-box-${idx}`);
      const evalDiv = document.getElementById(`trans-eval-result-${idx}`);
      const hideBtn = document.getElementById(`trans-hide-btn-${idx}`);
      const inputEl = document.getElementById(`trans-input-${idx}`);
      if (!ansBox || !evalDiv || !inputEl || typeof currentTopic === 'undefined' || !currentTopic) return;

      const exercises = buildTranslationExercises(currentTopic, currentTransLevel, currentCategory);
      const ex = exercises[idx];
      if (!ex) return;

      const userInput = inputEl.value || '';
      const modelEn = stripHtmlTags(ex.en || '');
      const diag = diagnoseEssaySentence(userInput, ex, currentTopic);

      evalDiv.innerHTML = renderProDiagnosisHtml(diag, modelEn);
      ansBox.classList.add('active');
      if (hideBtn) hideBtn.style.display = 'inline-flex';

      // Preserve exact progress/attempt/gating/cloud-sync behavior from app.js
      try {
        const checkedKey = getStudentTransKey('checked', currentCategory.id, currentTopic.id, currentTransLevel, idx);
        const inputKey = getStudentTransKey('input', currentCategory.id, currentTopic.id, currentTransLevel, idx);
        if (userInput.trim()) localStorage.setItem(inputKey, userInput);
        localStorage.setItem(checkedKey, 'true');

        const typedEnglishWords = userInput.trim().split(/\s+/).filter(w => /[a-zA-Z]/.test(w) && !/[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]/i.test(w)).length;
        const transKey = `${currentCategory.id}_${currentTopic.id}_${currentTransLevel}_${idx}`;

        if (typedEnglishWords >= 3) {
          localStorage.setItem(getStudentTransKey('attempted', currentCategory.id, currentTopic.id, currentTransLevel, idx), 'true');
          localStorage.setItem(getStudentTransKey('correct', currentCategory.id, currentTopic.id, currentTransLevel, idx), diag.isCorrect ? 'true' : 'false');
          if (typeof sessionTracking !== 'undefined' && sessionTracking.isLoggedIn) {
            sessionTracking.transResults[transKey] = { isCorrect: Boolean(diag.isCorrect) };
            const transStats = getTranslationSessionStats(currentTopic, currentCategory, currentTransLevel);
            if (transStats.topicTotal > 0 && transStats.topicAttempted === transStats.topicTotal && typeof reportTranslationProgressIfAny === 'function') {
              reportTranslationProgressIfAny();
            }
          }
          if (typeof checkAndNotifyWriteStepUnlocked === 'function') checkAndNotifyWriteStepUnlocked();
          if (window.StudentHistorySync && typeof window.StudentHistorySync.schedulePush === 'function') {
            window.StudentHistorySync.schedulePush(true);
          }
        } else if (typeof showToast === 'function') {
          showToast('⚠️ Bạn cần tự dịch bằng tiếng Anh (ít nhất 3 từ) rồi bấm Kiểm tra mới được tính hoàn thành câu này!', 'warning');
        }
      } catch (e) {}

      // Audio & XP feedback
      if (diag.score >= 85) {
        playSuccessChime();
        addXP(10);
      } else if (diag.score >= 70) {
        playPopSound();
        addXP(5, true);
      } else {
        playPopSound();
      }
    };
  }

  // --------------------------------------------------------------------------
  // 7. SAFE HOOKS INTO EXISTING APP.JS FUNCTIONS (ZERO BREAKAGE)
  // --------------------------------------------------------------------------
  function installAppHooks() {
    // Hook updateWordCount -> also update live checklist & gauge
    if (typeof window.updateWordCount === 'function') {
      const origUpdateWC = window.updateWordCount;
      window.updateWordCount = function () {
        const res = origUpdateWC.apply(this, arguments);
        updateEssayLiveChecklistAndGauge();
        return res;
      };
    }

    // Hook startPractice -> reset session flag & sync quick prompt + action bar
    if (typeof window.startPractice === 'function') {
      const origStart = window.startPractice;
      window.startPractice = function () {
        proState.reached250InSession = false;
        const res = origStart.apply(this, arguments);
        setTimeout(() => {
          updateWorkspaceProHeader();
          updateEssayLiveChecklistAndGauge();
        }, 30);
        return res;
      };
    }

    // Hook switchStep -> update Workspace Action Bar & exit Zen if leaving write
    if (typeof window.switchStep === 'function') {
      const origSwitch = window.switchStep;
      window.switchStep = function () {
        const res = origSwitch.apply(this, arguments);
        if (typeof currentStepKey !== 'undefined' && currentStepKey !== 'write' && document.body.classList.contains('zen-active')) {
          document.body.classList.remove('zen-active');
          const zBtn = document.getElementById('zenModeBtn');
          if (zBtn) zBtn.innerHTML = '<i class="fa-solid fa-expand"></i> Zen Mode';
        }
        setTimeout(() => {
          updateWorkspaceProHeader();
          if (typeof currentStepKey !== 'undefined' && currentStepKey === 'write') {
            updateEssayLiveChecklistAndGauge();
          }
        }, 30);
        return res;
      };
    }

    // Hook submitEssay -> reward XP & play fanfare/confetti on successful submission
    if (typeof window.submitEssay === 'function') {
      const origSubmit = window.submitEssay;
      window.submitEssay = function () {
        const prevHistLen = getSafeHistoryList().length;
        const res = origSubmit.apply(this, arguments);
        setTimeout(() => {
          const newHistLen = getSafeHistoryList().length;
          if (newHistLen > prevHistLen) {
            addXP(50);
            playSuccessChime();
          }
        }, 350);
        return res;
      };
    }

    // Hook openComparisonModal -> show 4-color highlighted model essay in modal too
    if (typeof window.openComparisonModal === 'function') {
      const origComp = window.openComparisonModal;
      window.openComparisonModal = function () {
        const res = origComp.apply(this, arguments);
        try {
          const modelEl = document.getElementById('compare-model-text');
          const topic = typeof currentTopic !== 'undefined' ? currentTopic : null;
          if (modelEl && topic && topic.details) {
            const activeLevel = PRO_IS_B2
              ? (typeof currentSampleLevel !== 'undefined' && currentSampleLevel === 'B1' ? 'B1' : 'B2')
              : 'B1';
            const raw = activeLevel === 'B2'
              ? (topic.details.sample_b2 || topic.details.sample_b1 || '')
              : (topic.details.sample_b1 || topic.details.sample_b2 || '');
            if (raw) {
              modelEl.classList.add('essay-text-content', 'pro-highlighted');
              modelEl.innerHTML = highlightEssayBilingual(raw, false);
            }
          }
        } catch (e) {}
        return res;
      };
    }

    installModelEssayUpgrade();
    installTranslationProUpgrade();
    installCatNewTopicAssistant();
  }

  // --------------------------------------------------------------------------
  // 9. CAT ASSISTANT NEW-TOPIC ANNOUNCER (AUTO-DIFF + CURATED RECENT FEED)
  // --------------------------------------------------------------------------
  const CAT_NEW_TOPICS_RELEASE_ID = '2026-12-16-c3t14-c3t12-c3t10-c3t13-c3t25-c1t70-c1t69-c1t63-c1t60-c1t55-c2t48-c2t50-c2t47-c2t41-c2t45-c2t43-c2t37-c3t6-c2t31-c2t25-c1t64-c1t57-c2t36-c2t60-c2t59-c2t58-c2t21-c3t23-c3t24-c3t15-c1t66-c1t68-c1t67-c1t56-c1t59-c1t58-c1t54-c1t50-c1t52-c2t42-c2t32-c2t33-c2t23-c2t24-c2t27-c4t20-c4t30-c4t18-c4t19-c4t3-c4t4-c4t23-c4t5-c4t24-c3t22-c1t51-c1t48-c1t47-c1t53-c1t44-c1t49-c1t10-c4t7-c4t10-c3t28-c3t7-c3t27-c3t20-c3t17-c3t9-c3t19-c3t8-c1t41-c2t26';
  const CAT_RECENT_NEW_TOPICS = [
    { catId: 3, topicId: 14, addedDate: '16/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 3, topicId: 12, addedDate: '16/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 3, topicId: 10, addedDate: '16/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 3, topicId: 13, addedDate: '16/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 3, topicId: 25, addedDate: '16/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 1, topicId: 70, addedDate: '16/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 1, topicId: 69, addedDate: '16/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 1, topicId: 63, addedDate: '16/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 1, topicId: 60, addedDate: '16/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 1, topicId: 55, addedDate: '16/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 2, topicId: 48, addedDate: '16/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 2, topicId: 50, addedDate: '16/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 2, topicId: 47, addedDate: '16/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 2, topicId: 41, addedDate: '16/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 2, topicId: 45, addedDate: '16/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 2, topicId: 43, addedDate: '16/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 2, topicId: 37, addedDate: '16/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 3, topicId: 6, addedDate: '13/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 2, topicId: 31, addedDate: '13/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 2, topicId: 25, addedDate: '13/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 1, topicId: 64, addedDate: '11/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 1, topicId: 57, addedDate: '11/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 2, topicId: 36, addedDate: '11/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 2, topicId: 60, addedDate: '10/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 2, topicId: 59, addedDate: '10/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 2, topicId: 58, addedDate: '10/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 2, topicId: 21, addedDate: '10/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 3, topicId: 23, addedDate: '10/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 3, topicId: 24, addedDate: '10/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 3, topicId: 15, addedDate: '10/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 1, topicId: 66, addedDate: '10/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 1, topicId: 68, addedDate: '10/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 1, topicId: 67, addedDate: '10/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 1, topicId: 56, addedDate: '10/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 1, topicId: 59, addedDate: '10/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 1, topicId: 58, addedDate: '10/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 1, topicId: 54, addedDate: '10/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 1, topicId: 50, addedDate: '10/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 1, topicId: 52, addedDate: '10/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 2, topicId: 42, addedDate: '10/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 2, topicId: 32, addedDate: '10/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 2, topicId: 33, addedDate: '10/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 2, topicId: 23, addedDate: '10/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 2, topicId: 24, addedDate: '10/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 2, topicId: 27, addedDate: '10/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 4, topicId: 20, addedDate: '09/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 4, topicId: 30, addedDate: '09/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 4, topicId: 18, addedDate: '09/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 4, topicId: 19, addedDate: '09/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 4, topicId: 3, addedDate: '09/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 4, topicId: 4, addedDate: '09/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 4, topicId: 23, addedDate: '09/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 4, topicId: 5, addedDate: '09/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 4, topicId: 24, addedDate: '09/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 3, topicId: 22, addedDate: '09/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 1, topicId: 51, addedDate: '09/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 1, topicId: 48, addedDate: '09/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 1, topicId: 47, addedDate: '09/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 1, topicId: 53, addedDate: '09/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 1, topicId: 44, addedDate: '09/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 1, topicId: 49, addedDate: '09/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 1, topicId: 10, addedDate: '09/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 4, topicId: 7, addedDate: '09/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 4, topicId: 10, addedDate: '09/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 3, topicId: 28, addedDate: '09/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 3, topicId: 7, addedDate: '09/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 3, topicId: 27, addedDate: '09/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 3, topicId: 20, addedDate: '08/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 3, topicId: 17, addedDate: '08/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 3, topicId: 9, addedDate: '08/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 3, topicId: 19, addedDate: '08/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 3, topicId: 8, addedDate: '08/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 1, topicId: 41, addedDate: '08/12/2026', badge: 'Mới nhất', isLatest: true },
    { catId: 2, topicId: 26, addedDate: '08/12/2026', badge: 'Mới nhất', isLatest: true }
  ];

  const CAT_ROOM_TAG = PRO_IS_B2 ? 'b2' : 'b1';
  const CAT_KNOWN_TOPICS_KEY = `vstep_cat_known_full_topics_${CAT_ROOM_TAG}_v1`;
  const CAT_SEEN_RELEASE_KEY = `vstep_cat_seen_release_${CAT_ROOM_TAG}_v1`;
  const CAT_TOASTED_SESSION_KEY = `vstep_cat_toasted_release_${CAT_ROOM_TAG}`;

  function getCatShortLabel(catId) {
    const map = {
      1: 'Dạng 01',
      2: 'Dạng 02',
      3: 'Dạng 03',
      4: 'Dạng 04'
    };
    return map[Number(catId)] || `Dạng 0${catId}`;
  }

  function isCatTopicAccessible(catId, topicId, topicObj) {
    const loggedIn = Boolean(sessionStorage.getItem('current_user_name'));
    if (!loggedIn) return true;
    try {
      if (typeof isCategoryAllowedForUser === 'function' && !isCategoryAllowedForUser(catId)) return false;
      if (typeof isTopicAllowedForUser === 'function' && !isTopicAllowedForUser(catId, topicId, topicObj)) return false;
    } catch (e) {}
    return true;
  }

  function findTopicInEssayData(catId, topicId) {
    if (typeof ESSAY_DATA === 'undefined' || !Array.isArray(ESSAY_DATA)) return null;
    const cat = ESSAY_DATA.find(c => Number(c.id) === Number(catId));
    if (!cat || !Array.isArray(cat.topics)) return null;
    const topic = cat.topics.find(t => Number(t.id) === Number(topicId));
    if (!topic || !topic.has_full_details) return null;
    return { cat, topic };
  }

  function getAllCurrentFullTopicKeys() {
    const keys = [];
    if (typeof ESSAY_DATA === 'undefined' || !Array.isArray(ESSAY_DATA)) return keys;
    ESSAY_DATA.forEach(cat => {
      (cat.topics || []).forEach(t => {
        if (t && t.has_full_details) keys.push(`${cat.id}_${t.id}`);
      });
    });
    return keys;
  }

  function getCatNewTopicsState() {
    const allKeys = getAllCurrentFullTopicKeys();
    const seenRelease = localStorage.getItem(CAT_SEEN_RELEASE_KEY) || '';
    let knownKeys = null;
    try {
      const raw = localStorage.getItem(CAT_KNOWN_TOPICS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) knownKeys = new Set(parsed);
      }
    } catch (e) {}

    const unreadMap = new Map();
    const recentList = [];
    const recentKeySet = new Set();

    // 1. Auto-detected brand-new topics added since student's last saved snapshot
    if (knownKeys) {
      allKeys.forEach(key => {
        if (!knownKeys.has(key)) {
          const [cid, tid] = key.split('_').map(Number);
          const found = findTopicInEssayData(cid, tid);
          if (found && isCatTopicAccessible(cid, tid, found.topic)) {
            const entry = {
              key,
              catId: cid,
              topicId: tid,
              title_en: found.topic.title_en || '',
              title_vi: found.topic.title_vi || '',
              addedDate: 'Vừa cập nhật',
              badge: 'Vừa thêm',
              isFresh: true
            };
            unreadMap.set(key, entry);
          }
        }
      });
    }

    // 2. Curated recent feed (guarantees first-time visitors also see teacher's newest topics)
    CAT_RECENT_NEW_TOPICS.forEach(item => {
      const key = `${item.catId}_${item.topicId}`;
      const found = findTopicInEssayData(item.catId, item.topicId);
      if (!found || !isCatTopicAccessible(item.catId, item.topicId, found.topic)) return;
      const isFresh = Boolean(unreadMap.has(key) || (item.isLatest && seenRelease !== CAT_NEW_TOPICS_RELEASE_ID));
      const entry = {
        key,
        catId: item.catId,
        topicId: item.topicId,
        title_en: found.topic.title_en || '',
        title_vi: found.topic.title_vi || '',
        addedDate: item.addedDate || '',
        badge: isFresh ? (item.badge || 'Mới nhất') : 'Gần đây',
        isFresh
      };
      if (isFresh) unreadMap.set(key, entry);
      recentList.push(entry);
      recentKeySet.add(key);
    });

    // Include any auto-detected topics not yet in CAT_RECENT_NEW_TOPICS at the very top
    const autoOnly = [];
    unreadMap.forEach((entry, key) => {
      if (!recentKeySet.has(key)) autoOnly.push(entry);
    });

    const unreadList = [...unreadMap.values()];
    const fullRecent = [...autoOnly, ...recentList];
    return { unreadList, recentList: fullRecent, allKeys };
  }

  function markCatNewTopicsSeen() {
    try {
      const allKeys = getAllCurrentFullTopicKeys();
      localStorage.setItem(CAT_KNOWN_TOPICS_KEY, JSON.stringify(allKeys));
      localStorage.setItem(CAT_SEEN_RELEASE_KEY, CAT_NEW_TOPICS_RELEASE_ID);
    } catch (e) {}
    refreshSidebarCatNewTopicAlert(false);
  }

  function closeCatNewTopicsModal() {
    const existing = document.getElementById('cat-new-topics-overlay');
    if (existing) existing.remove();
  }

  function openCatNewTopicsModal() {
    closeCatNewTopicsModal();
    const state = getCatNewTopicsState();
    const unreadKeys = new Set(state.unreadList.map(x => x.key));
    const freshItems = state.recentList.filter(x => unreadKeys.has(x.key));
    const olderItems = state.recentList.filter(x => !unreadKeys.has(x.key));

    const esc = typeof escapeHtml === 'function'
      ? escapeHtml
      : (s => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'));

    const renderItemCard = (item, isFresh) => `
      <button type="button" class="cat-news-item ${isFresh ? 'is-fresh' : ''}" data-cat-id="${item.catId}" data-topic-id="${item.topicId}">
        <div style="min-width: 0; flex: 1;">
          <div class="cat-news-item-meta">
            <span class="cat-news-cat-pill">${esc(getCatShortLabel(item.catId))} • Đề #${item.topicId}</span>
            ${isFresh ? `<span class="cat-news-fresh-pill">✨ ${esc(item.badge || 'MỚI THÊM')}</span>` : ''}
            ${item.addedDate ? `<span class="cat-news-date">${esc(item.addedDate)}</span>` : ''}
          </div>
          <div class="cat-news-item-en">${esc(item.title_en)}</div>
          ${item.title_vi ? `<div class="cat-news-item-vi">${esc(item.title_vi)}</div>` : ''}
        </div>
        <span class="cat-news-go-btn">Luyện ngay →</span>
      </button>
    `;

    let bodyHtml = '';
    if (freshItems.length > 0) {
      bodyHtml += `<div class="cat-news-section-label">🔔 Cô Nguyệt vừa thêm mới (${freshItems.length} đề)</div>`;
      bodyHtml += freshItems.map(it => renderItemCard(it, true)).join('');
    }
    if (olderItems.length > 0) {
      bodyHtml += `<div class="cat-news-section-label" style="${freshItems.length > 0 ? 'margin-top: 0.45rem;' : ''}">📚 Các đề mới cập nhật gần đây</div>`;
      bodyHtml += olderItems.map(it => renderItemCard(it, false)).join('');
    }
    if (!bodyHtml) {
      bodyHtml = `<div style="text-align:center; padding: 1.5rem 0.5rem; color: var(--text-secondary);">Meow~ Hiện chưa có đề mới nào cho lớp của bạn. Hãy tiếp tục luyện các đề đang mở nhé! 🐾</div>`;
    }

    const overlay = document.createElement('div');
    overlay.id = 'cat-new-topics-overlay';
    overlay.className = 'cat-news-overlay';
    overlay.innerHTML = `
      <div class="cat-news-modal" role="dialog" aria-modal="true" aria-label="Thông báo đề mới từ Mèo trợ lý">
        <div class="cat-news-header">
          <img src="cat_study_desk.png" alt="Mèo trợ lý" class="cat-news-avatar">
          <div style="padding-right: 1.5rem;">
            <h3 class="cat-news-title">🐾 MÈO TRỢ LÝ BÁO TIN VUI!</h3>
            <p class="cat-news-subtitle">Cô Nguyệt vừa cập nhật đề luận mới đầy đủ 5 bước (Paraphrase, Từ vựng, Dịch câu & Bài mẫu chuẩn)!</p>
          </div>
          <button type="button" class="cat-news-close" id="cat-news-close-btn" title="Đóng">×</button>
        </div>
        <div class="cat-news-body">
          ${bodyHtml}
        </div>
        <div class="cat-news-footer">
          <span class="cat-news-footer-note">💡 Bấm trực tiếp vào đề để vào luyện ngay!</span>
          <button type="button" class="cat-news-dismiss-btn" id="cat-news-dismiss-btn">✓ Đã xem, để sau nhé</button>
        </div>
      </div>
    `;

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) {
        markCatNewTopicsSeen();
        closeCatNewTopicsModal();
      }
    });

    document.body.appendChild(overlay);

    const closeBtn = document.getElementById('cat-news-close-btn');
    const dismissBtn = document.getElementById('cat-news-dismiss-btn');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        markCatNewTopicsSeen();
        closeCatNewTopicsModal();
      });
    }
    if (dismissBtn) {
      dismissBtn.addEventListener('click', () => {
        markCatNewTopicsSeen();
        closeCatNewTopicsModal();
      });
    }

    overlay.querySelectorAll('.cat-news-item').forEach(btn => {
      btn.addEventListener('click', () => {
        const cid = Number(btn.getAttribute('data-cat-id'));
        const tid = Number(btn.getAttribute('data-topic-id'));
        markCatNewTopicsSeen();
        closeCatNewTopicsModal();
        if (typeof closeMobileSidebar === 'function') closeMobileSidebar();
        if (typeof startPractice === 'function') {
          startPractice(cid, tid);
        } else if (typeof switchCategory === 'function') {
          switchCategory(cid);
        }
      });
    });
  }

  function refreshSidebarCatNewTopicAlert(allowToast) {
    const buddy = document.getElementById('sidebar-cat-buddy');
    const bubble = document.getElementById('sidebar-cat-bubble');
    const img = document.getElementById('sidebar-cat-img');
    const hint = buddy ? buddy.querySelector('.sidebar-cat-hint') : null;
    const mobileBtn = document.getElementById('mobile-menu-btn');
    if (!buddy) return;

    const state = getCatNewTopicsState();
    const unread = state.unreadList;
    const existingBadge = buddy.querySelector('.cat-new-badge');

    if (unread.length > 0) {
      buddy.classList.add('has-new-topic-alert');
      if (mobileBtn) mobileBtn.classList.add('has-cat-alert');

      const badgeText = unread.length === 1 ? '🔔 ĐỀ MỚI' : `🔔 ${unread.length} ĐỀ MỚI`;
      if (existingBadge) {
        existingBadge.textContent = badgeText;
      } else {
        const badgeEl = document.createElement('span');
        badgeEl.className = 'cat-new-badge';
        badgeEl.textContent = badgeText;
        buddy.appendChild(badgeEl);
      }

      const first = unread[0];
      if (bubble) {
        if (unread.length === 1) {
          bubble.textContent = `Meow! 🎉 Cô vừa thêm đề mới: "${first.title_en}" (${getCatShortLabel(first.catId)})! Bấm vào mèo để mở ngay nha! 🐾`;
        } else {
          bubble.textContent = `Meow! 🎉 Cô vừa thêm ${unread.length} đề mới (mới nhất: "${first.title_en}")! Bấm vào mèo để xem ngay nha! 🐾`;
        }
      }

      if (hint) {
        hint.innerHTML = `<button type="button" class="sidebar-cat-hint-btn" id="btn-cat-open-news">🔔 Xem ${unread.length} đề mới ngay!</button>`;
        const openBtn = hint.querySelector('#btn-cat-open-news');
        if (openBtn) {
          openBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            openCatNewTopicsModal();
          });
        }
      }

      if (allowToast && img) {
        img.classList.remove('is-bouncing');
        void img.offsetWidth;
        img.classList.add('is-bouncing');
      }

      // Friendly one-time toast right after student enters workspace
      const gateway = document.getElementById('access-gateway');
      const isUnlocked = gateway && (gateway.classList.contains('hidden-gateway') || gateway.style.display === 'none');
      const toastSig = `${CAT_NEW_TOPICS_RELEASE_ID}:${unread.map(u => u.key).join(',')}`;
      if (allowToast && isUnlocked && sessionStorage.getItem(CAT_TOASTED_SESSION_KEY) !== toastSig) {
        sessionStorage.setItem(CAT_TOASTED_SESSION_KEY, toastSig);
        setTimeout(() => {
          if (typeof showToast === 'function') {
            const msg = unread.length === 1
              ? `🐾 Mèo trợ lý: Cô Nguyệt vừa thêm đề mới "${first.title_en}" (${getCatShortLabel(first.catId)})! Bấm vào chú mèo bên trái để luyện ngay nhé!`
              : `🐾 Mèo trợ lý: Cô Nguyệt vừa thêm ${unread.length} đề mới! Bấm vào chú mèo bên trái để xem ngay nhé!`;
            showToast(msg, 'info');
          }
        }, 1200);
      }
    } else {
      buddy.classList.remove('has-new-topic-alert');
      if (mobileBtn) mobileBtn.classList.remove('has-cat-alert');
      if (existingBadge) existingBadge.remove();

      if (hint) {
        hint.innerHTML = `✨ Bấm mèo cổ vũ • <button type="button" class="sidebar-cat-hint-btn" id="btn-cat-open-news">📢 Đề mới thêm</button>`;
        const openBtn = hint.querySelector('#btn-cat-open-news');
        if (openBtn) {
          openBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            openCatNewTopicsModal();
          });
        }
      }
    }
  }

  function installCatNewTopicAssistant() {
    // Wrap pokeSidebarCat so clicking the cat while an unread alert is active opens the announcement modal
    if (typeof window.pokeSidebarCat === 'function' && !window.__catNewsWrappedPoke) {
      window.__catNewsWrappedPoke = true;
      const origPoke = window.pokeSidebarCat;
      window.pokeSidebarCat = function () {
        const state = getCatNewTopicsState();
        if (state.unreadList.length > 0) {
          openCatNewTopicsModal();
          return;
        }
        return origPoke.apply(this, arguments);
      };
    }

    // Hook renderDashboard so right after login / dashboard return, the cat refreshes with student class permissions
    if (typeof window.renderDashboard === 'function' && !window.__catNewsWrappedDash) {
      window.__catNewsWrappedDash = true;
      const origDash = window.renderDashboard;
      window.renderDashboard = function () {
        const res = origDash.apply(this, arguments);
        try {
          refreshSidebarCatNewTopicAlert(true);
        } catch (e) {}
        return res;
      };
    }

    // Initial render
    try {
      refreshSidebarCatNewTopicAlert(false);
    } catch (e) {}
  }

  // Expose helper for automated testing if needed
  window.__proRedesign = {
    highlightEssayBilingual,
    updateEssayLiveChecklistAndGauge,
    updateWorkspaceProHeader,
    buildRichSentenceVocabHints,
    diagnoseEssaySentence,
    openCatNewTopicsModal,
    refreshSidebarCatNewTopicAlert
  };

  // Boot cleanly
  function bootProRedesign() {
    initGamification();
    installAppHooks();
    updateWorkspaceProHeader();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootProRedesign);
  } else {
    bootProRedesign();
  }
})();
