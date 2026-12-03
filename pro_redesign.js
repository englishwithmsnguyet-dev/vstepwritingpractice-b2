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

    bodyEl.innerHTML = `
      <div class="master-outline-block" style="border-left-color: #6366f1;">
        <h4><i class="fa-solid fa-earth-americas"></i> Đề bài Tiếng Anh (VSTEP Task 2)</h4>
        <div style="white-space: pre-line; font-family: var(--font-reading); font-size: 0.98rem; line-height: 1.75; color: var(--text-primary);">${escapeHtml(promptEn)}</div>
      </div>
      ${promptVi ? `
        <div class="master-outline-block" style="border-left-color: #10b981;">
          <h4 style="color: #059669;"><i class="fa-solid fa-language"></i> Bản dịch Tiếng Việt tham khảo</h4>
          <div style="white-space: pre-line; font-size: 0.94rem; line-height: 1.7; color: var(--text-secondary);">${escapeHtml(promptVi)}</div>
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

  const MASTER_ESSAY_OUTLINES = {
    1: {
      title: 'DẠNG 1: ADVANTAGES & DISADVANTAGES (LỢI ÍCH & TÁC HẠI)',
      blocks: [
        {
          heading: '1. Introduction (Mở bài — 2 đến 3 câu)',
          items: [
            'Giới thiệu chung về xu hướng/chủ đề: <span class="master-outline-phrase">In recent years, [Chủ đề] has become increasingly popular in modern society.</span>',
            'Nêu khái quát hai mặt: <span class="master-outline-phrase">Although it brings several clear benefits, there are also some noticeable drawbacks.</span>',
            'Câu định hướng bài viết: <span class="master-outline-phrase">This essay will discuss both the advantages and disadvantages of this trend.</span>'
          ]
        },
        {
          heading: '2. Body Paragraph 1 — Advantages (Lợi ích — 5 đến 6 câu)',
          items: [
            'Câu chủ đề đoạn 1: <span class="master-outline-phrase">On the one hand, [Chủ đề] offers several significant advantages.</span>',
            'Lợi ích 1 + Giải thích/Ví dụ: <span class="master-outline-phrase">One major benefit is that ... This is because ... / For example, ...</span>',
            'Lợi ích 2 + Giải thích: <span class="master-outline-phrase">Another important advantage is that ... As a result, ...</span>'
          ]
        },
        {
          heading: '3. Body Paragraph 2 — Disadvantages (Tác hại/Hạn chế — 5 đến 6 câu)',
          items: [
            'Câu chủ đề đoạn 2: <span class="master-outline-phrase">On the other hand, there are also some disadvantages that need to be considered.</span>',
            'Hạn chế 1 + Giải thích/Ví dụ: <span class="master-outline-phrase">The first drawback is that ... For instance, ...</span>',
            'Hạn chế 2 + Giải thích: <span class="master-outline-phrase">In addition, another concern is that ... Consequently, ...</span>'
          ]
        },
        {
          heading: '4. Conclusion (Kết bài — 2 câu)',
          items: [
            'Tóm tắt 2 mặt & khẳng định lại: <span class="master-outline-phrase">In conclusion, [Chủ đề] has both positive and negative effects.</span>',
            'Khuyến nghị/Nhận định chung: <span class="master-outline-phrase">Therefore, people should make good use of its benefits while taking steps to minimize its drawbacks.</span>'
          ]
        }
      ]
    },
    2: {
      title: 'DẠNG 2: CAUSES, EFFECTS & SOLUTIONS (NGUYÊN NHÂN – HỆ QUẢ – GIẢI PHÁP)',
      blocks: [
        {
          heading: '1. Introduction (Mở bài — 2 đến 3 câu)',
          items: [
            'Giới thiệu vấn đề: <span class="master-outline-phrase">In recent years, [Vấn đề] has become a growing concern in many parts of the world.</span>',
            'Nêu tác động chung: <span class="master-outline-phrase">This issue affects both individuals and society in various ways.</span>',
            'Câu định hướng: <span class="master-outline-phrase">This essay will examine the main causes/effects of this problem and suggest some practical solutions.</span>'
          ]
        },
        {
          heading: '2. Body Paragraph 1 — Causes / Effects (Nguyên nhân hoặc Hệ quả)',
          items: [
            'Câu chủ đề đoạn 1: <span class="master-outline-phrase">There are several major reasons for [Vấn đề] / [Vấn đề] leads to several serious consequences.</span>',
            'Ý 1 + Giải thích: <span class="master-outline-phrase">One primary cause/effect is that ... This is mainly because ...</span>',
            'Ý 2 + Ví dụ: <span class="master-outline-phrase">Another significant factor/impact is that ... For example, ...</span>'
          ]
        },
        {
          heading: '3. Body Paragraph 2 — Solutions / Effects (Giải pháp hoặc Hệ quả)',
          items: [
            'Câu chủ đề đoạn 2: <span class="master-outline-phrase">To tackle this issue effectively, several practical measures should be taken.</span>',
            'Giải pháp 1 (Chính phủ/Nhà trường): <span class="master-outline-phrase">Firstly, the government / schools should ... This would help ...</span>',
            'Giải pháp 2 (Cá nhân/Gia đình): <span class="master-outline-phrase">Secondly, individuals also need to ... By doing so, ...</span>'
          ]
        },
        {
          heading: '4. Conclusion (Kết bài — 2 câu)',
          items: [
            'Tóm tắt: <span class="master-outline-phrase">In conclusion, [Vấn đề] is caused by several factors and has serious impacts on society.</span>',
            'Kêu gọi hành động: <span class="master-outline-phrase">However, if both authorities and individuals take timely action, this problem can be effectively reduced.</span>'
          ]
        }
      ]
    },
    3: {
      title: 'DẠNG 3: OPINION ESSAYS (ĐỒNG Ý HAY KHÔNG ĐỒNG Ý)',
      blocks: [
        {
          heading: '1. Introduction (Mở bài — 2 đến 3 câu)',
          items: [
            'Dẫn nhập chủ đề: <span class="master-outline-phrase">In recent years, the question of whether [Vấn đề] has attracted considerable attention.</span>',
            'Nêu rõ quan điểm cá nhân: <span class="master-outline-phrase">From my perspective, I completely/partly agree (or disagree) with this opinion for several important reasons.</span>'
          ]
        },
        {
          heading: '2. Body Paragraph 1 — Lý do ủng hộ quan điểm thứ nhất',
          items: [
            'Câu chủ đề đoạn 1: <span class="master-outline-phrase">The first reason why I support this view is that ...</span>',
            'Giải thích & Ví dụ cụ thể: <span class="master-outline-phrase">Specifically, ... For example, ... As a result, ...</span>'
          ]
        },
        {
          heading: '3. Body Paragraph 2 — Lý do thứ hai (hoặc Nhượng bộ & Phản biện)',
          items: [
            'Hướng 1 chiều (Hoàn toàn đồng ý/phản đối): <span class="master-outline-phrase">Another convincing reason is that ... Furthermore, ...</span>',
            'Hướng cân bằng (Partly agree): <span class="master-outline-phrase">On the other hand, I also acknowledge that ... However, ...</span>'
          ]
        },
        {
          heading: '4. Conclusion (Kết bài — 2 câu)',
          items: [
            'Khẳng định lại quan điểm: <span class="master-outline-phrase">In conclusion, for the reasons mentioned above, I firmly believe that ...</span>',
            'Câu chốt: <span class="master-outline-phrase">It is important to maintain a balanced and practical approach to this issue.</span>'
          ]
        }
      ]
    },
    4: {
      title: 'DẠNG 4: DISCUSSION ESSAYS (THẢO LUẬN HAI QUAN ĐIỂM)',
      blocks: [
        {
          heading: '1. Introduction (Mở bài — 2 đến 3 câu)',
          items: [
            'Paraphrase 2 luồng ý kiến: <span class="master-outline-phrase">Some people believe that [Quan điểm A], while others argue that [Quan điểm B].</span>',
            'Câu định hướng & quan điểm: <span class="master-outline-phrase">This essay will discuss both perspectives before explaining why I lean towards [Quan điểm bạn chọn].</span>'
          ]
        },
        {
          heading: '2. Body Paragraph 1 — Phân tích Quan điểm A',
          items: [
            'Câu chủ đề đoạn 1: <span class="master-outline-phrase">On the one hand, there are understandable reasons why some people support [Quan điểm A].</span>',
            'Lập luận 1 & 2: <span class="master-outline-phrase">Firstly, ... In addition, ... For instance, ...</span>'
          ]
        },
        {
          heading: '3. Body Paragraph 2 — Phân tích Quan điểm B (+ Quan điểm cá nhân)',
          items: [
            'Câu chủ đề đoạn 2: <span class="master-outline-phrase">On the other hand, I agree with those who argue that [Quan điểm B].</span>',
            'Lập luận 1 & 2: <span class="master-outline-phrase">The main reason is that ... Moreover, ... Therefore, ...</span>'
          ]
        },
        {
          heading: '4. Conclusion (Kết bài — 2 câu)',
          items: [
            'Tóm tắt 2 quan điểm & chốt ý kiến cá nhân: <span class="master-outline-phrase">In conclusion, although both viewpoints have their own merits, I believe that [Quan điểm bạn chọn] is more reasonable/beneficial.</span>'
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
    const outline = MASTER_ESSAY_OUTLINES[catId] || MASTER_ESSAY_OUTLINES[1];

    if (titleEl) {
      titleEl.innerHTML = `<i class="fa-solid fa-graduation-cap" style="color: var(--accent-primary);"></i> ${outline.title}`;
    }

    bodyEl.innerHTML = `
      <div style="background: rgba(99, 102, 241, 0.08); border-left: 4px solid #6366f1; padding: 0.75rem 1rem; border-radius: 8px; margin-bottom: 1rem; font-size: 0.86rem; line-height: 1.55;">
        <strong><i class="fa-solid fa-lightbulb" style="color: #f59e0b;"></i> Quy tắc vàng viết Essay VSTEP (${PRO_LEVEL_LABEL}):</strong>
        Chia bài thành đúng <strong>4 đoạn văn rõ ràng</strong> (Mở bài – Thân bài 1 – Thân bài 2 – Kết bài), tổng độ dài từ <strong>250 đến 320 từ</strong>, mỗi đoạn thân bài triển khai 2 luận điểm có giải thích hoặc ví dụ cụ thể.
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

    // Hook checkTranslation -> award small XP + pop sound
    if (typeof window.checkTranslation === 'function') {
      const origCheckTrans = window.checkTranslation;
      window.checkTranslation = function () {
        const res = origCheckTrans.apply(this, arguments);
        playPopSound();
        addXP(5, true);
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
  }

  // Expose helper for automated testing if needed
  window.__proRedesign = {
    highlightEssayBilingual,
    updateEssayLiveChecklistAndGauge,
    updateWorkspaceProHeader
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
