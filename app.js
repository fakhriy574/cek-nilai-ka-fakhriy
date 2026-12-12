(() => {
  const STORAGE_KEY = "cek_nilai_data_v2";
  const MESSAGES_KEY = "cek_nilai_pesan_v1";
  const LOCKED_STUDENT_KEY = "cek_nilai_locked_student_v1";
  const CHARACTER_KEY = "cek_nilai_character_v1";
  const SHEETS_URL_KEY = "cek_nilai_sheets_url_v1";
  const THEME_KEY = "cek_nilai_food_theme_v1";

  const CHAR_BASE_LABELS = {
    donat: "Koki Donat",
    burger: "Kapten Burger",
    eskrim: "Pangeran Es Krim",
    boba: "Ksatria Boba"
  };

  const CHAR_FLAVOR_LABELS = {
    stroberi: "Stroberi",
    cokelat: "Cokelat",
    matcha: "Matcha",
    blueberry: "Bluberi",
    mangga: "Mangga",
    taro: "Taro"
  };

  const CHAR_HAT_LABELS = {
    koki: "Topi Koki",
    mahkota: "Mahkota",
    ceri: "Ceri Krim",
    bintang: "Bintang",
    polos: "Polos"
  };

  const DEFAULT_CHARACTER = {
    base: "donat",
    flavor: "stroberi",
    hat: "koki",
    accessory: "dasi",
    mood: "ceria",
    nickname: ""
  };
  const SFX_KEY = "cek_nilai_sfx_v1";
  const MOTION_KEY = "cek_nilai_motion_v1";
  const GAUGE_CIRCUMFERENCE = 2 * Math.PI * 74;
  const HOLD_DURATION_MS = 1400;
  const GAME_STAR_TARGET = 5;

  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  const DEFAULT_SUBJECTS_BY_CLASS = {
    "Kelas 6": ["Bahasa Arab", "Fiqih", "PJOK"],
    "Kelas 5": ["Bahasa Arab"],
    "Kelas 4": ["Bahasa Arab"]
  };

  const MASCOT_LINES = [
    "Donat & burger 3D siap menyambut!",
    "Tulis namamu sendiri ya!",
    "Tulis sifat & pesan untuk Ka Fakhriy dulu ya!",
    "Kotak bento 3D nilaimu menunggu!"
  ];

  const state = {
    config: {
      namaKelas: "Kelas Ka Fakhriy",
      subjudul: "Demi menjaga privasi, setiap perangkat hanya bisa membuka nilai milikmu sendiri.",
      kkmDefault: 75,
      passwordGuru: "fakhriy123",
      laguUrl: "bgm.mp3",
      googleSheetUrl: "",
      mapelPerKelas: DEFAULT_SUBJECTS_BY_CLASS
    },
    sheetUrl: "",
    sheetBusy: false,
    students: [],
    messages: [],
    activeView: "murid",
    teacherUnlocked: false,
    activeTeacherTab: "single",
    teacherClassFilter: "ALL",
    teacherSubjectFilter: "Bahasa Arab",
    teacherSearchQuery: "",
    pickedClass: "Kelas 6",
    pendingCandidateIndex: -1,
    lockedStudentKey: "",
    selectedStudentIndex: -1,
    selectedSubject: "",
    currentIsland: 1,
    character: { ...DEFAULT_CHARACTER },
    characterReturnTo: 0,
    studioReady: false,
    chestOpened: false,
    celebrateCount: 0,
    sfxEnabled: true,
    musicPlaying: false,
    motionPaused: false,
    audioCtx: null,
    secretTapCount: 0,
    secretTapTimer: 0,
    mascotLineIdx: 0,
    mascotTimer: 0,
    scoreAnimFrame: 0,
    confettiFrame: 0,
    fxParticles: [],
    fxFrame: 0,
    starTimers: [],
    lastFocusedBeforeModal: null
  };

  const els = {
    html: document.documentElement,
    bgmAudio: document.getElementById("bgm-audio"),
    world3d: document.getElementById("world-3d"),
    fxCanvas: document.getElementById("fx-canvas"),

    openingOverlay: document.getElementById("opening-overlay"),
    startWithMusicBtn: document.getElementById("start-with-music-btn"),
    startSilentBtn: document.getElementById("start-silent-btn"),
    replayOpeningBtn: document.getElementById("replay-opening-btn"),

    brandTrigger: document.getElementById("brand-trigger"),
    brandName: document.getElementById("brand-name"),
    panelMurid: document.getElementById("panel-murid"),
    panelGuru: document.getElementById("panel-guru"),
    musicToggle: document.getElementById("music-toggle"),
    musicLabel: document.getElementById("music-label"),
    motionToggle: document.getElementById("motion-toggle"),
    sfxToggle: document.getElementById("sfx-toggle"),
    sfxLabel: document.getElementById("sfx-label"),
    themeToggle: document.getElementById("theme-toggle"),
    themeLabel: document.getElementById("theme-label"),

    journeyHud: document.getElementById("journey-hud"),
    journeyNodes: document.querySelectorAll(".journey-node"),
    lockedPilotPill: document.getElementById("locked-pilot-pill"),
    lockedPilotText: document.getElementById("locked-pilot-text"),

    stateLoading: document.getElementById("state-loading"),
    stateError: document.getElementById("state-error"),
    errorMessage: document.getElementById("error-message"),
    retryLoadBtn: document.getElementById("retry-load-btn"),
    stateEmptyData: document.getElementById("state-empty-data"),
    emptyOpenCharBtn: document.getElementById("empty-open-char-btn"),

    islandCharacter: document.getElementById("island-character"),
    charStudioKicker: document.getElementById("char-studio-kicker"),
    char3dCanvas: document.getElementById("char-3d-canvas"),
    charLiveBadge: document.getElementById("char-live-badge"),
    charPoseBtn: document.getElementById("char-pose-btn"),
    charRandomBtn: document.getElementById("char-random-btn"),
    charBaseBtns: document.querySelectorAll("[data-char-base]"),
    charFlavorBtns: document.querySelectorAll("[data-char-flavor]"),
    charHatBtns: document.querySelectorAll("[data-char-hat]"),
    charAccBtns: document.querySelectorAll("[data-char-acc]"),
    charMoodBtns: document.querySelectorAll("[data-char-mood]"),
    charNicknameInput: document.getElementById("char-nickname-input"),
    charConfirmBtn: document.getElementById("char-confirm-btn"),

    islandIdentity: document.getElementById("island-identity"),
    heroMascotBtn: document.getElementById("hero-mascot-btn"),
    heroMascotBubble: document.getElementById("hero-mascot-bubble"),
    identityForm: document.getElementById("identity-form"),
    pickClassPills: document.querySelectorAll("[data-pick-class]"),
    searchInput: document.getElementById("search-student"),
    identityError: document.getElementById("identity-error"),
    identityConfirmBox: document.getElementById("identity-confirm-box"),
    confirmStudentTitle: document.getElementById("confirm-student-title"),
    confirmStudentDesc: document.getElementById("confirm-student-desc"),
    confirmLockBtn: document.getElementById("confirm-lock-btn"),
    cancelLockBtn: document.getElementById("cancel-lock-btn"),

    islandMessage: document.getElementById("island-message"),
    island2Pilot: document.getElementById("island2-pilot"),
    subjectMeta: document.getElementById("subject-meta"),
    subjectChips: document.getElementById("subject-chips"),
    messageGateBox: document.getElementById("message-gate-box"),
    padlockBadge: document.getElementById("padlock-badge"),
    unlockProgressLabel: document.getElementById("unlock-progress-label"),
    unlockProgressPct: document.getElementById("unlock-progress-pct"),
    unlockBar: document.getElementById("unlock-bar"),
    messageGateForm: document.getElementById("message-gate-form"),
    traitChips: document.querySelectorAll(".trait-chip"),
    inputKesan: document.getElementById("input-kesan"),
    inputPesan: document.getElementById("input-pesan"),
    gateFormError: document.getElementById("gate-form-error"),
    alreadyMessagedBox: document.getElementById("already-messaged-box"),
    directTreasureBtn: document.getElementById("direct-treasure-btn"),
    rewriteMsgBtn: document.getElementById("rewrite-msg-btn"),

    islandTreasure: document.getElementById("island-treasure"),
    chestPromptCard: document.getElementById("chest-prompt-card"),
    chestKicker: document.getElementById("chest-kicker"),
    chestHeading: document.getElementById("chest-heading"),
    chestSub: document.getElementById("chest-sub"),
    openChestBtn: document.getElementById("open-chest-btn"),

    reportSheet: document.getElementById("report-sheet"),
    celebrationCanvas: document.getElementById("celebration-canvas"),
    sheetClass: document.getElementById("sheet-class"),
    sheetCharPill: document.getElementById("sheet-char-pill"),
    sheetStudentName: document.getElementById("sheet-student-name"),
    printSheetBtn: document.getElementById("print-sheet-btn"),
    reportSubjectSwitcher: document.getElementById("report-subject-switcher"),
    sheetSingleView: document.getElementById("sheet-single-view"),
    starMeter: document.getElementById("star-meter"),
    gaugeFill: document.getElementById("gauge-fill"),
    scoreNumber: document.getElementById("score-number"),
    singleSubjectIcon: document.getElementById("single-subject-icon"),
    singleSubjectName: document.getElementById("single-subject-name"),
    predicateStamp: document.getElementById("predicate-stamp"),
    statusLabel: document.getElementById("status-label"),
    cheerMessage: document.getElementById("cheer-message"),
    kkmText: document.getElementById("kkm-text"),
    kkmDelta: document.getElementById("kkm-delta"),
    kkmBar: document.getElementById("kkm-bar"),
    kkmMarker: document.getElementById("kkm-marker"),
    teacherNoteBox: document.getElementById("teacher-note-box"),
    teacherNoteText: document.getElementById("teacher-note-text"),
    sentMessageRecap: document.getElementById("sent-message-recap"),
    recapKesan: document.getElementById("recap-kesan"),
    recapPesan: document.getElementById("recap-pesan"),
    cheerBtn: document.getElementById("cheer-btn"),
    cheerBtnLabel: document.getElementById("cheer-btn-label"),
    replayChestBtn: document.getElementById("replay-chest-btn"),
    editCharBtn: document.getElementById("edit-char-btn"),

    sheetAllView: document.getElementById("sheet-all-view"),
    summaryAverage: document.getElementById("summary-average"),
    summaryStars: document.getElementById("summary-stars"),
    summaryPassed: document.getElementById("summary-passed"),
    allSubjectsList: document.getElementById("all-subjects-list"),

    downloadDataBtn: document.getElementById("download-data-btn"),
    openGuideBtn: document.getElementById("open-guide-btn"),
    lockTeacherBtn: document.getElementById("lock-teacher-btn"),
    sheetsStatusText: document.getElementById("sheets-status-text"),
    sheetsStatusPill: document.getElementById("sheets-status-pill"),
    sheetsConfigForm: document.getElementById("sheets-config-form"),
    sheetsUrlInput: document.getElementById("sheets-url-input"),
    saveSheetsBtn: document.getElementById("save-sheets-btn"),
    syncSheetsBtn: document.getElementById("sync-sheets-btn"),
    pushAllSheetsBtn: document.getElementById("push-all-sheets-btn"),
    disconnectSheetsBtn: document.getElementById("disconnect-sheets-btn"),
    sheetsFormError: document.getElementById("sheets-form-error"),
    deviceLockStatus: document.getElementById("device-lock-status"),
    resetDeviceLockBtn: document.getElementById("reset-device-lock-btn"),

    teacherClassTabs: document.querySelectorAll("[data-teacher-class]"),
    teacherSubjectBar: document.getElementById("teacher-subject-bar"),
    teacherSearchInput: document.getElementById("teacher-search-input"),
    teacherSearchClear: document.getElementById("teacher-search-clear"),
    rosterFilterInfo: document.getElementById("roster-filter-info"),
    teacherRosterList: document.getElementById("teacher-roster-list"),

    subtabSingle: document.getElementById("subtab-single"),
    subtabBulk: document.getElementById("subtab-bulk"),
    subtabMessages: document.getElementById("subtab-messages"),
    messagesCountBadge: document.getElementById("messages-count-badge"),
    paneSingle: document.getElementById("pane-single"),
    paneBulk: document.getElementById("pane-bulk"),
    paneMessages: document.getElementById("pane-messages"),

    addGradeForm: document.getElementById("add-grade-form"),
    inputNama: document.getElementById("input-nama"),
    inputKelas: document.getElementById("input-kelas"),
    teacherQuickSubjects: document.getElementById("teacher-quick-subjects"),
    inputMapel: document.getElementById("input-mapel"),
    inputNilai: document.getElementById("input-nilai"),
    inputKkm: document.getElementById("input-kkm"),
    inputCatatan: document.getElementById("input-catatan"),
    datalistMurid: document.getElementById("datalist-murid"),
    datalistMapel: document.getElementById("datalist-mapel"),
    singleFormError: document.getElementById("single-form-error"),
    saveGradeBtn: document.getElementById("save-grade-btn"),

    bulkForm: document.getElementById("bulk-form"),
    bulkTextarea: document.getElementById("bulk-textarea"),
    bulkFormError: document.getElementById("bulk-form-error"),
    bulkImportBtn: document.getElementById("bulk-import-btn"),

    messagesSummaryText: document.getElementById("messages-summary-text"),
    exportMessagesBtn: document.getElementById("export-messages-btn"),
    messagesList: document.getElementById("messages-list"),

    teacherTableSummary: document.getElementById("teacher-table-summary"),
    holdClearBtn: document.getElementById("hold-clear-btn"),
    teacherEmpty: document.getElementById("teacher-empty"),

    passwordModalBackdrop: document.getElementById("password-modal-backdrop"),
    passwordForm: document.getElementById("password-form"),
    teacherPasswordInput: document.getElementById("teacher-password-input"),
    passwordFormError: document.getElementById("password-form-error"),
    closePasswordBtn: document.getElementById("close-password-btn"),

    guideModalBackdrop: document.getElementById("guide-modal-backdrop"),
    closeGuideBtn: document.getElementById("close-guide-btn"),
    confirmGuideBtn: document.getElementById("confirm-guide-btn")
  };

  function prefersReducedMotion() {
    return reducedMotionQuery.matches;
  }

  function normalizeText(value) {
    return String(value || "").trim().toLowerCase();
  }

  function clampScore(value) {
    const num = Number(value);
    if (!Number.isFinite(num)) return null;
    if (num < 0 || num > 100) return null;
    return Math.round(num * 10) / 10;
  }

  function studentKey(student) {
    return `${normalizeText(student.nama)}|${normalizeText(student.kelas)}`;
  }

  function getLatestMessageFor(student) {
    const key = studentKey(student);
    for (let i = state.messages.length - 1; i >= 0; i -= 1) {
      if (state.messages[i].studentKey === key) return state.messages[i];
    }
    return null;
  }

  function updateMusicButtonUi(playing) {
    state.musicPlaying = playing;
    els.musicToggle.setAttribute("aria-pressed", String(playing));
    els.musicToggle.setAttribute("aria-label", playing ? "Jeda lagu latar" : "Putar lagu latar");
    els.musicLabel.textContent = playing ? "Lagu Nyala" : "Putar Lagu";
  }

  function startBackgroundMusic() {
    const audio = els.bgmAudio;
    if (!audio) return;
    audio.volume = 0.05;
    const p = audio.play();
    if (p && typeof p.then === "function") {
      p.then(() => {
        updateMusicButtonUi(true);
        const fade = window.setInterval(() => {
          if (audio.paused || audio.volume >= 0.44) {
            clearInterval(fade);
            return;
          }
          audio.volume = Math.min(0.45, audio.volume + 0.05);
        }, 80);
      }).catch(() => updateMusicButtonUi(false));
    } else {
      audio.volume = 0.45;
      updateMusicButtonUi(true);
    }
  }

  function toggleBackgroundMusic() {
    const audio = els.bgmAudio;
    if (!audio) return;
    if (audio.paused) startBackgroundMusic();
    else {
      audio.pause();
      updateMusicButtonUi(false);
    }
  }

  function unlockAudio() {
    if (!state.sfxEnabled) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!state.audioCtx) state.audioCtx = new AudioCtx();
    if (state.audioCtx.state === "suspended") state.audioCtx.resume().catch(() => {});
  }

  function playTone(freq, startOffset, duration, gainPeak = 0.08, type = "triangle") {
    if (!state.audioCtx || state.audioCtx.state !== "running") return;
    const now = state.audioCtx.currentTime + startOffset;
    const osc = state.audioCtx.createOscillator();
    const gain = state.audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(state.audioCtx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playSfx(kind) {
    if (!state.sfxEnabled || prefersReducedMotion()) return;
    unlockAudio();
    if (!state.audioCtx || state.audioCtx.state !== "running") return;

    if (kind === "pop") {
      playTone(540, 0, 0.07, 0.08, "sine");
      playTone(740, 0.03, 0.06, 0.06, "triangle");
    } else if (kind === "warp") {
      playTone(330, 0, 0.1, 0.07, "sine");
      playTone(523.25, 0.07, 0.12, 0.08, "triangle");
      playTone(783.99, 0.15, 0.18, 0.09, "triangle");
    } else if (kind === "unlock") {
      playTone(440, 0, 0.08, 0.08, "triangle");
      playTone(554.37, 0.07, 0.08, 0.08, "triangle");
      playTone(659.25, 0.14, 0.09, 0.09, "triangle");
      playTone(880, 0.22, 0.18, 0.1, "triangle");
    } else if (kind === "star1") {
      playTone(523.25, 0, 0.14, 0.08, "triangle");
    } else if (kind === "star2") {
      playTone(659.25, 0, 0.14, 0.08, "triangle");
    } else if (kind === "star3") {
      playTone(783.99, 0, 0.18, 0.09, "triangle");
    } else if (kind === "celebrate") {
      playTone(523.25, 0, 0.11, 0.08, "triangle");
      playTone(659.25, 0.08, 0.11, 0.08, "triangle");
      playTone(783.99, 0.16, 0.13, 0.09, "triangle");
      playTone(1046.5, 0.25, 0.24, 0.1, "triangle");
    } else if (kind === "encourage") {
      playTone(392, 0, 0.14, 0.07, "sine");
      playTone(493.88, 0.1, 0.18, 0.07, "sine");
    }
  }

  function spawnFxBurst(x, y, mode = "stars", count = 14) {
    if (prefersReducedMotion()) return;
    const canvas = els.fxCanvas;
    if (!canvas) return;
    if (canvas.width !== window.innerWidth || canvas.height !== window.innerHeight) {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }

    const palettes = {
      stars: ["#FFE066", "#266BE3", "#D93E22", "#1B8754"],
      hearts: ["#FF5C77", "#D93E22", "#FFE066", "#FF8FA3"],
      gold: ["#FFE066", "#F5B800", "#FFF3B0", "#FF9F1C"],
      opening: ["#FFE066", "#266BE3", "#D93E22", "#1B8754", "#FFFFFF"]
    };
    const colors = palettes[mode] || palettes.stars;

    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const speed = mode === "opening" ? 4 + Math.random() * 7 : 2.2 + Math.random() * 4.2;
      state.fxParticles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (mode === "hearts" ? 2.4 : 1.2),
        size: mode === "opening" ? 8 + Math.random() * 6 : 6 + Math.random() * 5,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.22,
        color: colors[i % colors.length],
        shape: mode === "hearts" ? "heart" : i % 2 === 0 ? "star" : "circle",
        alpha: 1,
        decay: mode === "opening" ? 0.015 : 0.022
      });
    }

    if (!state.fxFrame) state.fxFrame = requestAnimationFrame(renderFxCanvas);
  }

  function spawnBurstAtElement(element, mode = "stars", count = 14) {
    if (!element) return;
    const rect = element.getBoundingClientRect();
    spawnFxBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, mode, count);
  }

  function drawStarPath(ctx, r) {
    ctx.beginPath();
    for (let i = 0; i < 5; i += 1) {
      const a = (i * 4 * Math.PI) / 5 - Math.PI / 2;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }

  function drawHeartPath(ctx, s) {
    ctx.beginPath();
    ctx.moveTo(0, s * 0.35);
    ctx.bezierCurveTo(-s, -s * 0.35, -s * 0.6, -s, 0, -s * 0.35);
    ctx.bezierCurveTo(s * 0.6, -s, s, -s * 0.35, 0, s * 0.35);
    ctx.closePath();
    ctx.fill();
  }

  function renderFxCanvas() {
    const canvas = els.fxCanvas;
    const ctx = canvas.getContext("2d");
    if (!ctx) { state.fxFrame = 0; return; }
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (let i = state.fxParticles.length - 1; i >= 0; i -= 1) {
      const p = state.fxParticles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.shape === "heart" ? 0.05 : 0.14;
      p.vx *= 0.985;
      p.rot += p.vrot;
      p.alpha -= p.decay;

      if (p.alpha <= 0.02) {
        state.fxParticles.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.shape === "star") drawStarPath(ctx, p.size * 0.72);
      else if (p.shape === "heart") drawHeartPath(ctx, p.size * 0.85);
      else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.42, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (state.fxParticles.length > 0) state.fxFrame = requestAnimationFrame(renderFxCanvas);
    else { ctx.clearRect(0, 0, canvas.width, canvas.height); state.fxFrame = 0; }
  }

  function dismissOpening(withMusic) {
    if (withMusic) startBackgroundMusic();
    else playSfx("warp");

    if (window.World3D) {
      window.World3D.setSceneMode("cruise");
      window.World3D.triggerWarp(1050);
    }
    spawnFxBurst(window.innerWidth * 0.5, window.innerHeight * 0.42, "opening", 44);
    els.openingOverlay.classList.add("is-parting");

    const waitMs = prefersReducedMotion() ? 140 : 840;
    window.setTimeout(() => {
      els.openingOverlay.hidden = true;
      els.openingOverlay.classList.remove("is-parting");
    }, waitMs);
  }

  function replayOpening() {
    els.openingOverlay.hidden = false;
    els.openingOverlay.classList.remove("is-parting");
    if (window.World3D) window.World3D.setSceneMode("opening");
    els.startWithMusicBtn.focus();
  }

  // Secret Teacher Access (5 quick clicks on brand or Ctrl+Shift+G).
  function openPasswordModal() {
    if (state.teacherUnlocked) {
      switchView("guru");
      return;
    }
    state.lastFocusedBeforeModal = document.activeElement;
    els.teacherPasswordInput.value = "";
    els.passwordFormError.hidden = true;
    els.passwordModalBackdrop.hidden = false;
    els.passwordModalBackdrop.classList.add("is-entering");
    requestAnimationFrame(() => els.passwordModalBackdrop.classList.remove("is-entering"));
    els.teacherPasswordInput.focus();
  }

  function closePasswordModal() {
    if (els.passwordModalBackdrop.hidden) return;
    els.passwordModalBackdrop.classList.add("is-entering");
    const finish = () => {
      els.passwordModalBackdrop.hidden = true;
      els.passwordModalBackdrop.classList.remove("is-entering");
      if (state.lastFocusedBeforeModal instanceof HTMLElement) {
        state.lastFocusedBeforeModal.focus();
      }
    };
    if (prefersReducedMotion()) { finish(); return; }
    window.setTimeout(finish, 220);
  }

  function lockTeacherPanel() {
    state.teacherUnlocked = false;
    playSfx("pop");
    switchView("murid");
  }

  function getStarsForScore(score, kkm) {
    if (score >= 85) return 3;
    if (score >= kkm) return 2;
    return 1;
  }

  function getPredicate(score, kkm) {
    if (score >= 90) {
      return { grade: "Mumtaz (3 Bintang)", label: "Luar Biasa!", cheer: "MasyaAllah, nilaimu keren sekali! Pertahankan semangat belajarmu bersama Ka Fakhriy ya!", tone: "high" };
    }
    if (score >= 85) {
      return { grade: "Jayyid Jiddan (3 Bintang)", label: "Hebat Sekali!", cheer: "Hebat banget! Usaha belajarmu menghasilkan nilai yang membanggakan.", tone: "high" };
    }
    if (score >= kkm) {
      return { grade: "Jayyid (2 Bintang)", label: "Sudah Tuntas!", cheer: "Bagus! Nilaimu sudah melewati KKM. Sedikit lagi meraih 3 bintang penuh!", tone: "pass" };
    }
    return { grade: "Semangat (1 Bintang)", label: "Ayo Latihan Lagi", cheer: "Jangan menyerah ya! Terus berlatih pelan-pelan bersama Ka Fakhriy, kamu pasti bisa naik!", tone: "remedial" };
  }

  function getSubjectIconSvg(subjectName) {
    const key = normalizeText(subjectName);
    if (key.includes("arab")) {
      return '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path><path d="M14.5 7.5a3.5 3.5 0 1 0 0 6 2.6 2.6 0 1 1 0-6z"></path></svg>';
    }
    if (key.includes("fiqih") || key.includes("fikih") || key.includes("agama")) {
      return '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3c-3 3-6 5.5-6 9v8h12v-8c0-3.5-3-6-6-9z"></path><path d="M9.5 20v-4.5a2.5 2.5 0 0 1 5 0V20"></path></svg>';
    }
    if (key.includes("pjok") || key.includes("olahraga")) {
      return '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"></circle><polygon points="12 7.5 15.8 10.3 14.3 14.8 9.7 14.8 8.2 10.3"></polygon></svg>';
    }
    return '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16v14H4z"></path><path d="M8 9h8M8 13h6"></path></svg>';
  }

  function sanitizeStudents(rawList) {
    if (!Array.isArray(rawList)) throw new Error("DATA_NILAI harus berupa array daftar murid.");
    const result = [];
    for (let i = 0; i < rawList.length; i += 1) {
      const entry = rawList[i];
      if (!entry || typeof entry !== "object") throw new Error(`Entri ke-${i + 1} tidak valid.`);
      const nama = String(entry.nama || "").trim();
      if (!nama) throw new Error(`Entri ke-${i + 1} tidak memiliki nama murid.`);
      const kelas = String(entry.kelas || "").trim();
      const rawNilai = entry.nilai;
      if (!rawNilai || typeof rawNilai !== "object" || Array.isArray(rawNilai)) {
        throw new Error(`Data nilai untuk ${nama} tidak valid.`);
      }
      const nilai = {};
      for (const [rawMapel, detail] of Object.entries(rawNilai)) {
        const mapel = String(rawMapel || "").trim();
        if (!mapel) continue;
        const skor = clampScore(typeof detail === "number" ? detail : detail?.skor);
        if (skor === null) throw new Error(`Nilai ${mapel} milik ${nama} harus 0 sampai 100.`);
        const rawKkm = typeof detail === "object" && detail !== null ? detail.kkm : state.config.kkmDefault;
        const kkm = clampScore(rawKkm ?? state.config.kkmDefault) ?? state.config.kkmDefault;
        const catatan = typeof detail === "object" && detail !== null ? String(detail.catatan || "").trim() : "";
        nilai[mapel] = { skor, kkm, catatan };
      }
      result.push({ nama, kelas, nilai });
    }
    return result;
  }

  function persistStudents() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state.students)); } catch { /* ignore */ }
  }

  function persistMessages() {
    try { localStorage.setItem(MESSAGES_KEY, JSON.stringify(state.messages)); } catch { /* ignore */ }
  }

  function persistLockedStudent() {
    try {
      if (state.lockedStudentKey) localStorage.setItem(LOCKED_STUDENT_KEY, state.lockedStudentKey);
      else localStorage.removeItem(LOCKED_STUDENT_KEY);
    } catch { /* ignore */ }
  }

  // ---- Live Google Sheets (Apps Script Web App) Sync ----
  function getActiveSheetUrl() {
    return String(state.sheetUrl || state.config.googleSheetUrl || "").trim();
  }

  function mergeStudentRosters(baseList, overlayList) {
    const map = new Map();
    const put = (student) => {
      const k = studentKey(student);
      if (!map.has(k)) {
        map.set(k, { nama: student.nama, kelas: student.kelas, nilai: { ...student.nilai } });
      } else {
        const target = map.get(k);
        if (student.kelas) target.kelas = student.kelas;
        Object.entries(student.nilai || {}).forEach(([m, detail]) => {
          target.nilai[m] = { ...detail };
        });
      }
    };
    (baseList || []).forEach(put);
    (overlayList || []).forEach(put);
    return Array.from(map.values()).sort((a, b) => a.nama.localeCompare(b.nama, "id"));
  }

  function getBaseRosterFromDataJs() {
    if (Array.isArray(window.DATA_NILAI)) {
      try { return sanitizeStudents(window.DATA_NILAI); } catch { return []; }
    }
    return [];
  }

  function getFlatGradeRows(studentsList) {
    const rows = [];
    (studentsList || []).forEach((s) => {
      Object.entries(s.nilai || {}).forEach(([mapel, d]) => {
        rows.push({ nama: s.nama, kelas: s.kelas, mapel, skor: d.skor, kkm: d.kkm, catatan: d.catatan || "" });
      });
    });
    return rows;
  }

  function setSheetStatus(connected, message) {
    if (!els.sheetsStatusPill || !els.sheetsStatusText) return;
    els.sheetsStatusPill.textContent = connected ? "Terhubung Sheets" : "Mode Lokal";
    els.sheetsStatusPill.classList.toggle("is-connected", Boolean(connected));
    els.sheetsStatusText.textContent = message;
    els.syncSheetsBtn.disabled = !connected || state.sheetBusy;
    if (els.pushAllSheetsBtn) els.pushAllSheetsBtn.disabled = !connected || state.sheetBusy;
    els.disconnectSheetsBtn.hidden = !connected;
  }

  function renderSheetsSyncUi() {
    const url = getActiveSheetUrl();
    if (els.sheetsUrlInput && document.activeElement !== els.sheetsUrlInput) {
      els.sheetsUrlInput.value = url;
    }
    if (url) {
      setSheetStatus(true, "Terhubung ke Google Sheets. Nilai & pesan murid otomatis tersimpan ke spreadsheet.");
    } else {
      setSheetStatus(false, "Belum terhubung. Saat ini memakai penyimpanan lokal browser (localStorage & data.js).");
    }
  }

  async function sheetsGet(url, action) {
    const sep = url.includes("?") ? "&" : "?";
    const resp = await fetch(`${url}${sep}action=${encodeURIComponent(action)}`, {
      method: "GET",
      redirect: "follow"
    });
    if (!resp.ok) throw new Error(`Server merespons status ${resp.status}`);
    const data = await resp.json();
    if (!data || !data.ok) throw new Error((data && data.error) || "Gagal membaca Google Sheets.");
    return data;
  }

  async function sheetsPost(url, payload) {
    // Use text/plain to keep CORS simple (no preflight OPTIONS blocked by Apps Script).
    const resp = await fetch(url, {
      method: "POST",
      redirect: "follow",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload)
    });
    if (!resp.ok) throw new Error(`Server merespons status ${resp.status}`);
    const data = await resp.json();
    if (!data || !data.ok) throw new Error((data && data.error) || "Gagal menulis ke Google Sheets.");
    return data;
  }

  async function fetchGradesFromSheets() {
    const url = getActiveSheetUrl();
    if (!url) return;
    try {
      const data = await sheetsGet(url, "getGrades");
      if (Array.isArray(data.students)) {
        const remote = sanitizeStudents(data.students);
        // Merge remote Sheets grades on top of roster so students without grades yet stay listed.
        state.students = mergeStudentRosters(state.students.length > 0 ? state.students : getBaseRosterFromDataJs(), remote);
        persistStudents();
        syncAllViews();
      }
    } catch {
      // Offline or unreachable: keep local cached data silently for students.
    }
  }

  async function syncTeacherBundleFromSheets(pushLocalIfEmpty = false) {
    const url = getActiveSheetUrl();
    if (!url) return false;
    state.sheetBusy = true;
    setSheetStatus(true, "Menyinkronkan data nilai & pesan dengan Google Sheets...");
    try {
      const password = String(state.config.passwordGuru || "fakhriy123");
      const data = await sheetsPost(url, { action: "getTeacherBundle", password });
      const remoteStudents = Array.isArray(data.students) ? sanitizeStudents(data.students) : [];
      const remoteMessages = Array.isArray(data.messages) ? data.messages : [];

      const localRows = getFlatGradeRows(state.students);
      if (pushLocalIfEmpty && remoteStudents.length === 0 && localRows.length > 0) {
        await sheetsPost(url, { action: "bulkImport", password, rows: localRows });
      } else {
        const baseRoster = state.students.length > 0 ? state.students : getBaseRosterFromDataJs();
        state.students = mergeStudentRosters(baseRoster, remoteStudents);
        persistStudents();
      }

      state.messages = remoteMessages;
      persistMessages();
      syncAllViews();
      state.sheetBusy = false;
      const totalGrades = getFlatGradeRows(state.students).length;
      setSheetStatus(true, `Tersinkron dengan Google Sheets (${state.students.length} murid, ${totalGrades} nilai, ${state.messages.length} pesan).`);
      return true;
    } catch (err) {
      state.sheetBusy = false;
      const msg = err instanceof Error ? err.message : "Gagal menyinkronkan ke Google Sheets.";
      setSheetStatus(Boolean(getActiveSheetUrl()), `Sinkronisasi gagal: ${msg}`);
      return false;
    }
  }

  async function pushAllGradesToSheets() {
    const url = getActiveSheetUrl();
    if (!url) return false;
    const rows = getFlatGradeRows(state.students);
    if (rows.length === 0) {
      setSheetStatus(true, "Belum ada entri nilai untuk diupload ke Google Sheets.");
      return false;
    }
    state.sheetBusy = true;
    setSheetStatus(true, `Mengupload ${rows.length} nilai ke Google Sheets...`);
    try {
      const password = String(state.config.passwordGuru || "fakhriy123");
      await sheetsPost(url, { action: "bulkImport", password, rows });
      state.sheetBusy = false;
      setSheetStatus(true, `${rows.length} nilai berhasil diupload ke tab Nilai_Murid di Google Sheets!`);
      return true;
    } catch (err) {
      state.sheetBusy = false;
      const msg = err instanceof Error ? err.message : "Gagal mengupload ke Google Sheets.";
      setSheetStatus(true, `Upload gagal: ${msg}`);
      return false;
    }
  }

  async function pushSheetsMutation(payload, successLabel) {
    const url = getActiveSheetUrl();
    if (!url) return;
    try {
      setSheetStatus(true, "Menyimpan perubahan ke Google Sheets...");
      await sheetsPost(url, { ...payload, password: String(state.config.passwordGuru || "fakhriy123") });
      setSheetStatus(true, successLabel || "Tersimpan langsung ke Google Sheets.");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Gagal mengirim ke Google Sheets.";
      setSheetStatus(true, `Tersimpan lokal, tapi gagal kirim ke Sheets: ${msg}`);
    }
  }

  function loadInitialData() {
    hideAllIslandsAndStates();
    els.stateLoading.hidden = false;

    if (window.CEK_NILAI_CONFIG && typeof window.CEK_NILAI_CONFIG === "object") {
      state.config = { ...state.config, ...window.CEK_NILAI_CONFIG };
    }

    try {
      const savedSheetUrl = localStorage.getItem(SHEETS_URL_KEY);
      if (savedSheetUrl !== null) {
        state.sheetUrl = savedSheetUrl.trim();
        state.config.googleSheetUrl = state.sheetUrl;
      } else {
        state.sheetUrl = String(state.config.googleSheetUrl || "").trim();
      }
    } catch {
      state.sheetUrl = String(state.config.googleSheetUrl || "").trim();
    }

    els.brandName.textContent = state.config.namaKelas || "Kelas Ka Fakhriy";
    els.inputKkm.value = String(state.config.kkmDefault || 75);
    if (state.config.laguUrl && els.bgmAudio) els.bgmAudio.src = state.config.laguUrl;

    try {
      const savedMessages = localStorage.getItem(MESSAGES_KEY);
      if (savedMessages) {
        const parsedMsg = JSON.parse(savedMessages);
        if (Array.isArray(parsedMsg)) state.messages = parsedMsg;
      }

      state.lockedStudentKey = localStorage.getItem(LOCKED_STUDENT_KEY) || "";

      const baseRoster = getBaseRosterFromDataJs();
      const savedRaw = localStorage.getItem(STORAGE_KEY);
      if (savedRaw !== null) {
        const savedList = sanitizeStudents(JSON.parse(savedRaw));
        state.students = savedList.length > 0 ? mergeStudentRosters(baseRoster, savedList) : baseRoster;
      } else {
        state.students = baseRoster;
      }

      els.stateLoading.hidden = true;
      renderTeacherQuickSubjects();
      renderSheetsSyncUi();
      syncAllViews();
      if (getActiveSheetUrl()) fetchGradesFromSheets();
    } catch (err) {
      els.stateLoading.hidden = true;
      els.errorMessage.textContent = err instanceof Error ? err.message : "Format data nilai tidak dikenali.";
      els.stateError.hidden = false;
    }
  }

  function applyTheme(theme, suppressTransitions) {
    const nextTheme = theme === "dark" ? "dark" : "light";
    if (suppressTransitions) els.html.setAttribute("data-theme-switching", "");
    els.html.setAttribute("data-theme", nextTheme);
    els.themeToggle.setAttribute("aria-pressed", String(nextTheme === "dark"));
    els.themeToggle.setAttribute("aria-label", nextTheme === "dark" ? "Ganti ke kafe siang terang" : "Ganti ke kafe malam");
    els.themeLabel.textContent = nextTheme === "dark" ? "Siang" : "Malam";
    if (window.World3D) window.World3D.setTheme(nextTheme);

    if (suppressTransitions) {
      void document.body.offsetHeight;
      requestAnimationFrame(() => els.html.removeAttribute("data-theme-switching"));
    }
    try { localStorage.setItem(THEME_KEY, nextTheme); } catch { /* ignore */ }
  }

  function applySfxPreference(enabled) {
    state.sfxEnabled = Boolean(enabled);
    els.sfxToggle.setAttribute("aria-pressed", String(state.sfxEnabled));
    els.sfxToggle.setAttribute("aria-label", state.sfxEnabled ? "Matikan efek suara" : "Nyalakan efek suara");
    els.sfxLabel.textContent = state.sfxEnabled ? "Efek" : "Bisukan";
    try { localStorage.setItem(SFX_KEY, state.sfxEnabled ? "on" : "off"); } catch { /* ignore */ }
  }

  function applyMotionPreference(paused) {
    state.motionPaused = Boolean(paused);
    els.html.setAttribute("data-motion", state.motionPaused ? "pause" : "play");
    els.motionToggle.setAttribute("aria-pressed", String(state.motionPaused));
    els.motionToggle.setAttribute("aria-label", state.motionPaused ? "Lanjutkan animasi 3D" : "Jeda animasi 3D");
    if (window.World3D) window.World3D.setPaused(state.motionPaused || prefersReducedMotion());
    try { localStorage.setItem(MOTION_KEY, state.motionPaused ? "pause" : "play"); } catch { /* ignore */ }
  }

  function initPreferences() {
    let savedTheme = "light", savedSfx = "on", savedMotion = "play";
    try {
      savedTheme = localStorage.getItem(THEME_KEY) || "light";
      savedSfx = localStorage.getItem(SFX_KEY) || "on";
      savedMotion = localStorage.getItem(MOTION_KEY) || "play";
    } catch { /* defaults */ }
    applyTheme(savedTheme, false);
    applySfxPreference(savedSfx !== "off");
    applyMotionPreference(savedMotion === "pause");
  }

  function switchView(targetView) {
    const view = targetView === "guru" && state.teacherUnlocked ? "guru" : "murid";
    state.activeView = view;
    const isGuru = view === "guru";

    if (isGuru && window.World3D) {
      window.World3D.stopStarGame();
      window.World3D.setSceneMode("cruise");
    }

    const outgoing = isGuru ? els.panelMurid : els.panelGuru;
    const incoming = isGuru ? els.panelGuru : els.panelMurid;
    outgoing.hidden = true;
    incoming.hidden = false;
    incoming.classList.add("is-entering");

    requestAnimationFrame(() => {
      requestAnimationFrame(() => incoming.classList.remove("is-entering"));
    });

    if (isGuru) {
      renderTeacherTable();
      renderMessagesInbox();
      renderDeviceLockUi();
      renderSheetsSyncUi();
      if (getActiveSheetUrl()) syncTeacherBundleFromSheets(true);
      els.teacherSearchInput.focus();
    } else {
      syncAllViews();
    }
  }

  function switchTeacherSubtab(tab) {
    state.activeTeacherTab = tab;
    els.subtabSingle.setAttribute("aria-selected", String(tab === "single"));
    els.subtabBulk.setAttribute("aria-selected", String(tab === "bulk"));
    els.subtabMessages.setAttribute("aria-selected", String(tab === "messages"));
    els.paneSingle.hidden = tab !== "single";
    els.paneBulk.hidden = tab !== "bulk";
    els.paneMessages.hidden = tab !== "messages";
    if (tab === "messages") renderMessagesInbox();
  }

  function getCharacterTitle(cfg = state.character) {
    const nick = String(cfg.nickname || "").trim();
    if (nick) return nick;
    const baseName = CHAR_BASE_LABELS[cfg.base] || "Koki Donat";
    const flavorName = CHAR_FLAVOR_LABELS[cfg.flavor] || "Stroberi";
    return `${baseName} ${flavorName}`;
  }

  function loadSavedCharacter() {
    try {
      const raw = localStorage.getItem(CHARACTER_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          state.character = { ...DEFAULT_CHARACTER, ...parsed };
        }
      }
    } catch {
      state.character = { ...DEFAULT_CHARACTER };
    }
    if (window.World3D) window.World3D.setCharacter(state.character);
  }

  function persistCharacter() {
    try { localStorage.setItem(CHARACTER_KEY, JSON.stringify(state.character)); } catch { /* ignore */ }
    if (window.World3D) window.World3D.setCharacter(state.character);
  }

  function syncCharacterControlsUi(withPop = true) {
    const c = state.character;
    els.charBaseBtns.forEach((b) => b.setAttribute("aria-checked", String(b.getAttribute("data-char-base") === c.base)));
    els.charFlavorBtns.forEach((b) => b.setAttribute("aria-checked", String(b.getAttribute("data-char-flavor") === c.flavor)));
    els.charHatBtns.forEach((b) => b.setAttribute("aria-checked", String(b.getAttribute("data-char-hat") === c.hat)));
    els.charAccBtns.forEach((b) => b.setAttribute("aria-checked", String(b.getAttribute("data-char-acc") === c.accessory)));
    els.charMoodBtns.forEach((b) => b.setAttribute("aria-checked", String(b.getAttribute("data-char-mood") === c.mood)));
    if (els.charNicknameInput.value !== (c.nickname || "")) {
      els.charNicknameInput.value = c.nickname || "";
    }
    const hatLbl = CHAR_HAT_LABELS[c.hat] || "";
    const badgeBase = getCharacterTitle(c);
    els.charLiveBadge.textContent = c.hat && c.hat !== "polos" ? `${badgeBase} (${hatLbl})` : badgeBase;

    if (window.CharacterStudio3D) {
      if (!state.studioReady) {
        state.studioReady = window.CharacterStudio3D.init(els.char3dCanvas, c);
      } else {
        window.CharacterStudio3D.setConfig(c, withPop);
      }
    }
    persistCharacter();
  }

  function hideAllIslandsAndStates() {
    els.stateLoading.hidden = true;
    els.stateError.hidden = true;
    els.stateEmptyData.hidden = true;
    els.journeyHud.hidden = true;
    els.islandIdentity.hidden = true;
    els.islandCharacter.hidden = true;
    els.islandMessage.hidden = true;
    els.islandTreasure.hidden = true;
  }

  function updateJourneyHud(stepNum) {
    state.currentIsland = stepNum;
    els.journeyHud.hidden = state.students.length === 0;
    els.journeyNodes.forEach((node) => {
      const n = Number(node.getAttribute("data-step"));
      node.classList.remove("is-active", "is-done");
      if (n < stepNum) node.classList.add("is-done");
      else if (n === stepNum) node.classList.add("is-active");
    });

    if (state.selectedStudentIndex >= 0 && state.students[state.selectedStudentIndex]) {
      const s = state.students[state.selectedStudentIndex];
      els.lockedPilotText.textContent = `${s.nama} (${s.kelas || "Murid"})`;
      els.lockedPilotPill.hidden = false;
    } else {
      els.lockedPilotPill.hidden = true;
    }
  }

  function showIsland(islandNum, withWarp = false) {
    els.stateEmptyData.hidden = true;
    els.islandIdentity.hidden = true;
    els.islandCharacter.hidden = true;
    els.islandMessage.hidden = true;
    els.islandTreasure.hidden = true;

    if (window.World3D && withWarp) {
      window.World3D.triggerWarp(850);
      playSfx("warp");
    }

    if (islandNum === 2) {
      updateJourneyHud(2);
      els.islandCharacter.hidden = false;
      els.islandCharacter.classList.add("is-entering");
      requestAnimationFrame(() => els.islandCharacter.classList.remove("is-entering"));
      const hasGrades = state.students.length > 0 && state.selectedStudentIndex >= 0;
      els.charStudioKicker.textContent = hasGrades ? "Stasiun 2: Studio Karakter 3D" : "Studio Karakter Makanan 3D";
      els.charConfirmBtn.textContent = state.characterReturnTo === 4
        ? "Simpan Gaya & Kembali ke Rapor!"
        : hasGrades
          ? "Pakai Karakter 3D Ini & Lanjut!"
          : "Simpan Karakter 3D & Kembali!";
      if (window.World3D) window.World3D.setSceneMode("character");
      syncCharacterControlsUi(false);
      return;
    }

    if (islandNum === 1) {
      updateJourneyHud(1);
      els.islandIdentity.hidden = false;
      els.islandIdentity.classList.add("is-entering");
      requestAnimationFrame(() => els.islandIdentity.classList.remove("is-entering"));
      if (window.World3D) window.World3D.setSceneMode("cruise");
      return;
    }

    const student = state.students[state.selectedStudentIndex];
    if (!student) {
      showIsland(1, false);
      return;
    }

    // Hard mandatory gate: student MUST submit Ka Fakhriy's traits & message before viewing grades!
    if (islandNum === 4 && !getLatestMessageFor(student)) {
      islandNum = 3;
    }

    updateJourneyHud(islandNum);

    if (islandNum === 3) {
      els.islandMessage.hidden = false;
      els.islandMessage.classList.add("is-entering");
      requestAnimationFrame(() => els.islandMessage.classList.remove("is-entering"));
      if (window.World3D) window.World3D.setSceneMode("cruise");
      renderIsland2(student);
      return;
    }

    if (islandNum === 4) {
      els.islandTreasure.hidden = false;
      renderIsland4(student);
    }
  }

  function renderDeviceLockUi() {
    if (!state.lockedStudentKey) {
      els.deviceLockStatus.textContent = "Belum ada murid yang mengunci perangkat ini.";
      els.resetDeviceLockBtn.disabled = true;
      return;
    }
    const found = state.students.find((s) => studentKey(s) === state.lockedStudentKey);
    els.deviceLockStatus.textContent = found
      ? `Perangkat ini terkunci khusus untuk: ${found.nama} (${found.kelas}).`
      : "Perangkat ini terkunci pada satu murid.";
    els.resetDeviceLockBtn.disabled = false;
  }

  function syncAllViews() {
    els.messagesCountBadge.textContent = String(state.messages.length);
    renderTeacherDatalists();
    renderTeacherTable();
    renderMessagesInbox();
    renderDeviceLockUi();

    if (state.students.length === 0) {
      state.selectedStudentIndex = -1;
      state.selectedSubject = "";
      state.pendingCandidateIndex = -1;
      hideAllIslandsAndStates();
      els.stateEmptyData.hidden = false;
      return;
    }

    hideAllIslandsAndStates();

    // Enforce 1-student privacy lock if this device was already claimed.
    if (state.lockedStudentKey) {
      const lockedIdx = state.students.findIndex((s) => studentKey(s) === state.lockedStudentKey);
      if (lockedIdx >= 0) {
        state.selectedStudentIndex = lockedIdx;
        const student = state.students[lockedIdx];
        const subjects = Object.keys(student.nilai);
        if (!state.selectedSubject || (state.selectedSubject !== "__ALL__" && !student.nilai[state.selectedSubject])) {
          state.selectedSubject = subjects[0] || "";
        }
        if (state.currentIsland >= 2 && state.currentIsland <= 4) {
          showIsland(state.currentIsland, false);
        } else {
          showIsland(2, false);
        }
        return;
      }
      state.lockedStudentKey = "";
      persistLockedStudent();
    }

    state.selectedStudentIndex = -1;
    state.pendingCandidateIndex = -1;
    els.identityConfirmBox.hidden = true;
    els.identityError.hidden = true;
    showIsland(1, false);
  }

  function renderIsland2(student) {
    const subjects = Object.keys(student.nilai);
    els.island2Pilot.textContent = `Stasiun 3: Koki ${student.nama} (${student.kelas || "Kelas Ka Fakhriy"})`;
    els.subjectMeta.textContent = subjects.length > 0
      ? `Pilih mata pelajaran milikmu (${subjects.length} mapel tersedia), lalu isi sifat & pesan untuk Ka Fakhriy.`
      : "Nilai mapelmu sedang disiapkan Ka Fakhriy! Kamu tetap bisa tulis sifat & pesan untuk Ka Fakhriy dulu ya.";

    els.subjectChips.innerHTML = "";
    const fragment = document.createDocumentFragment();
    subjects.forEach((subject) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "subject-card";
      btn.setAttribute("role", "radio");
      btn.setAttribute("aria-checked", String(state.selectedSubject === subject));

      const iconWrap = document.createElement("span");
      iconWrap.className = "subject-icon-wrap";
      iconWrap.setAttribute("aria-hidden", "true");
      iconWrap.innerHTML = getSubjectIconSvg(subject);

      const label = document.createElement("span");
      label.textContent = subject;

      btn.append(iconWrap, label);
      btn.addEventListener("click", () => {
        playSfx("pop");
        spawnBurstAtElement(btn, "stars", 12);
        state.selectedSubject = subject;
        renderIsland2(student);
      });
      fragment.appendChild(btn);
    });

    if (subjects.length > 1) {
      const allBtn = document.createElement("button");
      allBtn.type = "button";
      allBtn.className = "subject-card is-all-card";
      allBtn.setAttribute("role", "radio");
      allBtn.setAttribute("aria-checked", String(state.selectedSubject === "__ALL__"));

      const iconWrap = document.createElement("span");
      iconWrap.className = "subject-icon-wrap";
      iconWrap.setAttribute("aria-hidden", "true");
      iconWrap.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"></rect><rect x="14" y="3" width="7" height="7" rx="1.5"></rect><rect x="3" y="14" width="7" height="7" rx="1.5"></rect><rect x="14" y="14" width="7" height="7" rx="1.5"></rect></svg>';

      const label = document.createElement("span");
      label.textContent = "Semua Mapel";

      allBtn.append(iconWrap, label);
      allBtn.addEventListener("click", () => {
        playSfx("pop");
        spawnBurstAtElement(allBtn, "stars", 12);
        state.selectedSubject = "__ALL__";
        renderIsland2(student);
      });
      fragment.appendChild(allBtn);
    }

    els.subjectChips.appendChild(fragment);

    const existingMsg = getLatestMessageFor(student);
    if (existingMsg) {
      els.messageGateBox.hidden = true;
      els.alreadyMessagedBox.hidden = false;
    } else {
      els.alreadyMessagedBox.hidden = true;
      els.messageGateBox.hidden = false;
      updateUnlockProgress();
    }
  }

  function updateUnlockProgress() {
    const hasKesan = els.inputKesan.value.trim().length > 0;
    const hasPesan = els.inputPesan.value.trim().length > 0;
    const done = (hasKesan ? 1 : 0) + (hasPesan ? 1 : 0);
    els.unlockProgressLabel.textContent = done === 2
      ? "Siap buka Kotak Bento Nilai 3D!"
      : `${done} dari 2 kolom wajib terisi`;
    els.unlockProgressPct.textContent = `${done * 50}%`;
    els.unlockBar.style.transform = `scaleX(${done / 2})`;
    if (done === 2) {
      els.padlockBadge.classList.remove("is-ready");
      void els.padlockBadge.offsetWidth;
      els.padlockBadge.classList.add("is-ready");
    }
  }

  function renderIsland4(student) {
    if (!getLatestMessageFor(student)) {
      showIsland(3, false);
      return;
    }
    const subjects = Object.keys(student.nilai || {});
    if (subjects.length === 0) {
      els.reportSheet.hidden = true;
      els.chestPromptCard.hidden = false;
      els.chestKicker.textContent = `Stasiun 4: Kotak Bento ${student.nama}`;
      els.chestHeading.textContent = "Nilaimu Sedang Disiapkan Ka Fakhriy!";
      els.chestSub.textContent = "Sifat & pesanmu sudah terkirim ke Ka Fakhriy. Cek kembali nanti saat nilaimu sudah dimasukkan ya!";
      els.openChestBtn.hidden = true;
      if (window.World3D) {
        window.World3D.setSceneMode("chest");
        window.World3D.resetTreasureChest();
      }
      return;
    }
    els.openChestBtn.hidden = false;
    if (!state.selectedSubject || (state.selectedSubject !== "__ALL__" && !student.nilai[state.selectedSubject])) {
      state.selectedSubject = subjects[0];
    }
    if (!state.chestOpened && state.selectedSubject !== "__ALL__") {
      els.reportSheet.hidden = true;
      els.chestPromptCard.hidden = false;
      els.chestKicker.textContent = `Stasiun 4: Kotak Bento ${student.nama}`;
      els.chestHeading.textContent = `Kotak Bento ${state.selectedSubject} Sudah Siap!`;
      els.chestSub.textContent = "Pencet tombol emas di bawah untuk membuka kotak bento 3D dan melihat nilaimu!";
      if (window.World3D) {
        window.World3D.setSceneMode("chest");
        window.World3D.resetTreasureChest();
      }
      return;
    }

    els.chestPromptCard.hidden = true;
    els.reportSheet.hidden = false;
    els.sheetClass.textContent = student.kelas || "Kelas Ka Fakhriy";
    els.sheetCharPill.textContent = `Karakter 3D: ${getCharacterTitle(state.character)}`;
    els.sheetCharPill.hidden = false;
    els.sheetStudentName.textContent = student.nama;
    renderReportSubjectSwitcher(student);

    if (window.World3D) window.World3D.setSceneMode("celebrate");

    els.reportSheet.classList.add("is-entering");
    requestAnimationFrame(() => {
      requestAnimationFrame(() => els.reportSheet.classList.remove("is-entering"));
    });

    if (state.selectedSubject === "__ALL__") {
      els.sheetSingleView.hidden = true;
      els.sheetAllView.hidden = false;
      populateAllSubjectsView(student);
    } else {
      els.sheetAllView.hidden = true;
      els.sheetSingleView.hidden = false;
      populateSingleSubjectView(student, state.selectedSubject);
    }
  }

  function renderReportSubjectSwitcher(student) {
    els.reportSubjectSwitcher.innerHTML = "";
    const subjects = Object.keys(student.nilai);
    if (subjects.length <= 1) return;

    const fragment = document.createDocumentFragment();
    subjects.forEach((subject) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "filter-pill";
      btn.setAttribute("role", "radio");
      btn.setAttribute("aria-checked", String(state.selectedSubject === subject));
      btn.textContent = subject;
      btn.addEventListener("click", () => {
        playSfx("pop");
        state.selectedSubject = subject;
        state.chestOpened = true;
        renderIsland4(student);
      });
      fragment.appendChild(btn);
    });

    const allBtn = document.createElement("button");
    allBtn.type = "button";
    allBtn.className = "filter-pill";
    allBtn.setAttribute("role", "radio");
    allBtn.setAttribute("aria-checked", String(state.selectedSubject === "__ALL__"));
    allBtn.textContent = "Semua Mapel";
    allBtn.addEventListener("click", () => {
      playSfx("pop");
      state.selectedSubject = "__ALL__";
      state.chestOpened = true;
      renderIsland4(student);
    });
    fragment.appendChild(allBtn);

    els.reportSubjectSwitcher.appendChild(fragment);
  }

  function clearStarTimers() {
    state.starTimers.forEach((id) => clearTimeout(id));
    state.starTimers = [];
  }

  function animateStars(earnedCount) {
    clearStarTimers();
    const slots = els.starMeter.querySelectorAll(".star-slot");
    slots.forEach((slot) => slot.classList.remove("is-earned"));

    if (prefersReducedMotion()) {
      slots.forEach((slot, idx) => { if (idx < earnedCount) slot.classList.add("is-earned"); });
      return;
    }

    slots.forEach((slot, idx) => {
      if (idx < earnedCount) {
        const timerId = window.setTimeout(() => {
          slot.classList.add("is-earned");
          playSfx(`star${idx + 1}`);
          spawnBurstAtElement(slot, "gold", 10);
        }, 140 + idx * 150);
        state.starTimers.push(timerId);
      }
    });
  }

  function animateScoreNumber(targetScore) {
    if (state.scoreAnimFrame) {
      cancelAnimationFrame(state.scoreAnimFrame);
      state.scoreAnimFrame = 0;
    }
    if (prefersReducedMotion()) {
      els.scoreNumber.textContent = String(targetScore);
      return;
    }

    const duration = 580;
    const startTime = performance.now();
    const hasDecimal = !Number.isInteger(targetScore);

    function step(now) {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = targetScore * eased;
      els.scoreNumber.textContent = hasDecimal ? current.toFixed(1) : String(Math.round(current));
      if (progress < 1) state.scoreAnimFrame = requestAnimationFrame(step);
      else { els.scoreNumber.textContent = String(targetScore); state.scoreAnimFrame = 0; }
    }
    state.scoreAnimFrame = requestAnimationFrame(step);
  }

  function triggerCelebrationBurst() {
    if (prefersReducedMotion()) return;
    if (state.confettiFrame) {
      cancelAnimationFrame(state.confettiFrame);
      state.confettiFrame = 0;
    }
    const canvas = els.celebrationCanvas;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rect = els.reportSheet.getBoundingClientRect();
    const width = Math.max(300, Math.round(rect.width));
    const height = Math.max(280, Math.round(rect.height));
    canvas.width = width;
    canvas.height = height;

    const colors = ["#D93E22", "#266BE3", "#1B8754", "#FFD84D", "#FF7849"];
    const particles = [];
    for (let i = 0; i < 64; i += 1) {
      const originX = i % 3 === 0 ? width * 0.16 : i % 3 === 1 ? width * 0.5 : width * 0.84;
      const originY = height * 0.28;
      const angle = -Math.PI * 0.5 + (Math.random() - 0.5) * 2.2;
      const speed = 3.4 + Math.random() * 6;
      particles.push({
        x: originX, y: originY,
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 1.5,
        size: 6 + Math.random() * 6, rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.28, color: colors[i % colors.length],
        shape: i % 3 === 0 ? "star" : i % 3 === 1 ? "circle" : "rect", life: 1
      });
    }

    const start = performance.now();
    const maxDuration = 1300;
    function draw(now) {
      const elapsed = now - start;
      ctx.clearRect(0, 0, width, height);
      let alive = false;
      for (const p of particles) {
        p.x += p.vx; p.y += p.vy; p.vy += 0.15; p.vx *= 0.99; p.rot += p.vrot;
        p.life = Math.max(0, 1 - elapsed / maxDuration);
        if (p.life > 0.02) {
          alive = true;
          ctx.save();
          ctx.globalAlpha = p.life;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          if (p.shape === "star") drawStarPath(ctx, p.size * 0.65);
          else if (p.shape === "circle") { ctx.beginPath(); ctx.arc(0, 0, p.size * 0.42, 0, Math.PI * 2); ctx.fill(); }
          else ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.62);
          ctx.restore();
        }
      }
      if (alive && elapsed < maxDuration) state.confettiFrame = requestAnimationFrame(draw);
      else { ctx.clearRect(0, 0, width, height); state.confettiFrame = 0; }
    }
    state.confettiFrame = requestAnimationFrame(draw);
  }

  function populateSingleSubjectView(student, subjectName) {
    const entry = student.nilai[subjectName];
    if (!entry) return;
    const { skor, kkm, catatan } = entry;
    const predicate = getPredicate(skor, kkm);
    const stars = getStarsForScore(skor, kkm);
    const diff = Math.round((skor - kkm) * 10) / 10;

    els.singleSubjectIcon.innerHTML = getSubjectIconSvg(subjectName);
    els.singleSubjectName.textContent = subjectName;
    els.predicateStamp.textContent = predicate.grade;
    els.statusLabel.textContent = predicate.label;
    els.cheerMessage.textContent = predicate.cheer;
    els.kkmText.textContent = `Target KKM ${kkm}`;
    els.kkmDelta.textContent = diff >= 0 ? `+${diff} di atas KKM` : `${Math.abs(diff)} poin lagi ke KKM`;

    els.gaugeFill.classList.remove("is-remedial", "is-high");
    els.predicateStamp.classList.remove("is-remedial", "is-high");
    els.kkmBar.classList.remove("is-remedial", "is-high");
    if (predicate.tone === "remedial") {
      els.gaugeFill.classList.add("is-remedial");
      els.predicateStamp.classList.add("is-remedial");
      els.kkmBar.classList.add("is-remedial");
    } else if (predicate.tone === "high") {
      els.gaugeFill.classList.add("is-high");
      els.predicateStamp.classList.add("is-high");
      els.kkmBar.classList.add("is-high");
    }

    if (catatan) {
      els.teacherNoteText.textContent = catatan;
      els.teacherNoteBox.hidden = false;
    } else {
      els.teacherNoteBox.hidden = true;
    }

    const latestMsg = getLatestMessageFor(student);
    if (latestMsg) {
      els.recapKesan.textContent = `Ka Fakhriy menurutmu: ${latestMsg.kesan}`;
      els.recapPesan.textContent = `"${latestMsg.pesan}"`;
      els.sentMessageRecap.hidden = false;
    } else {
      els.sentMessageRecap.hidden = true;
    }

    const trackWidth = els.kkmBar.parentElement.clientWidth || 240;
    els.kkmMarker.style.transform = `translateX(${Math.round((kkm / 100) * trackWidth)}px)`;
    const targetOffset = GAUGE_CIRCUMFERENCE * (1 - skor / 100);

    animateStars(stars);

    if (prefersReducedMotion()) {
      els.gaugeFill.style.strokeDashoffset = String(targetOffset);
      els.kkmBar.style.transform = `scaleX(${skor / 100})`;
      els.predicateStamp.classList.remove("is-stamping");
      els.scoreNumber.textContent = String(skor);
      return;
    }

    els.gaugeFill.style.strokeDashoffset = String(GAUGE_CIRCUMFERENCE);
    els.kkmBar.style.transform = "scaleX(0)";
    els.predicateStamp.classList.add("is-stamping");
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        els.gaugeFill.style.strokeDashoffset = String(targetOffset);
        els.kkmBar.style.transform = `scaleX(${skor / 100})`;
        els.predicateStamp.classList.remove("is-stamping");
      });
    });

    animateScoreNumber(skor);
    if (skor >= 85) {
      triggerCelebrationBurst();
      if (window.World3D) window.World3D.launchFireworks(2);
      playSfx("celebrate");
    } else if (skor < kkm) {
      playSfx("encourage");
    }
  }

  function populateAllSubjectsView(student) {
    const entries = Object.entries(student.nilai);
    const totalScore = entries.reduce((sum, [, item]) => sum + item.skor, 0);
    const average = entries.length > 0 ? Math.round((totalScore / entries.length) * 10) / 10 : 0;
    const totalStars = entries.reduce((sum, [, item]) => sum + getStarsForScore(item.skor, item.kkm), 0);
    const passed = entries.filter(([, item]) => item.skor >= item.kkm).length;

    els.summaryAverage.textContent = String(average);
    els.summaryStars.textContent = `${totalStars} / ${entries.length * 3}`;
    els.summaryPassed.textContent = `${passed} / ${entries.length}`;

    els.allSubjectsList.innerHTML = "";
    const fragment = document.createDocumentFragment();
    entries.forEach(([subject, item]) => {
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "subject-sticker-btn";

      const left = document.createElement("span");
      const name = document.createElement("span");
      name.className = "sticker-name";
      name.textContent = subject;

      const isPass = item.skor >= item.kkm;
      const status = document.createElement("span");
      status.className = `sticker-status ${isPass ? "is-pass" : "is-remedial"}`;
      status.textContent = isPass ? `Tuntas (${getStarsForScore(item.skor, item.kkm)} Bintang)` : "Ayo Latihan Lagi";
      left.append(name, status);

      const score = document.createElement("span");
      score.className = "sticker-score";
      score.textContent = String(item.skor);

      btn.append(left, score);
      btn.addEventListener("click", () => {
        playSfx("pop");
        state.selectedSubject = subject;
        state.chestOpened = true;
        renderIsland4(student);
      });
      li.appendChild(btn);
      fragment.appendChild(li);
    });
    els.allSubjectsList.appendChild(fragment);
  }

  function triggerMascotGreeting() {
    playSfx("pop");
    spawnBurstAtElement(els.heroMascotBtn, "hearts", 12);
    els.heroMascotBtn.classList.remove("is-hopping");
    void els.heroMascotBtn.offsetWidth;
    els.heroMascotBtn.classList.add("is-hopping");

    els.heroMascotBubble.textContent = MASCOT_LINES[state.mascotLineIdx % MASCOT_LINES.length];
    state.mascotLineIdx += 1;
    els.heroMascotBubble.hidden = false;
    clearTimeout(state.mascotTimer);
    state.mascotTimer = window.setTimeout(() => { els.heroMascotBubble.hidden = true; }, 2400);
  }

  function showFormError(el, message, shakeTarget) {
    el.textContent = message;
    el.hidden = false;
    if (!prefersReducedMotion() && shakeTarget) {
      shakeTarget.classList.remove("is-shaking");
      void shakeTarget.offsetWidth;
      shakeTarget.classList.add("is-shaking");
    }
  }

  function confirmButtonInPlace(button, confirmedText, defaultText) {
    const labelTarget = button.querySelector(".btn-label") || button;
    labelTarget.textContent = confirmedText;
    button.classList.add("is-confirmed");
    window.setTimeout(() => {
      labelTarget.textContent = defaultText;
      button.classList.remove("is-confirmed");
    }, 1400);
  }

  function renderTeacherQuickSubjects() {
    const selectedClass = els.inputKelas.value || "Kelas 6";
    const mapelMap = state.config.mapelPerKelas || DEFAULT_SUBJECTS_BY_CLASS;
    const subjects = mapelMap[selectedClass] || ["Bahasa Arab"];

    els.teacherQuickSubjects.innerHTML = "";
    const label = document.createElement("span");
    label.className = "quick-subject-label";
    label.textContent = `Mapel ${selectedClass}:`;
    els.teacherQuickSubjects.appendChild(label);

    subjects.forEach((mapel) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "quick-subject-chip";
      if (normalizeText(els.inputMapel.value) === normalizeText(mapel)) chip.classList.add("is-active");
      chip.textContent = mapel;
      chip.addEventListener("click", () => {
        playSfx("pop");
        els.inputMapel.value = mapel;
        renderTeacherQuickSubjects();
        els.inputNilai.focus();
      });
      els.teacherQuickSubjects.appendChild(chip);
    });
  }

  function upsertGrade({ nama, kelas, mapel, skor, kkm, catatan }) {
    const cleanName = nama.trim();
    const cleanClass = kelas.trim();
    const cleanMapel = mapel.trim();
    const existingIndex = state.students.findIndex((item) => normalizeText(item.nama) === normalizeText(cleanName));

    if (existingIndex >= 0) {
      const existing = state.students[existingIndex];
      if (cleanClass) existing.kelas = cleanClass;
      existing.nilai[cleanMapel] = { skor, kkm, catatan: catatan.trim() };
    } else {
      state.students.push({
        nama: cleanName,
        kelas: cleanClass,
        nilai: { [cleanMapel]: { skor, kkm, catatan: catatan.trim() } }
      });
    }
    state.students.sort((a, b) => a.nama.localeCompare(b.nama, "id"));
  }

  function renderTeacherDatalists() {
    els.datalistMurid.innerHTML = "";
    els.datalistMapel.innerHTML = "";
    const subjectSet = new Set(["Bahasa Arab", "Fiqih", "PJOK"]);
    const sFrag = document.createDocumentFragment();
    state.students.forEach((student) => {
      const opt = document.createElement("option");
      opt.value = student.nama;
      sFrag.appendChild(opt);
      Object.keys(student.nilai).forEach((m) => subjectSet.add(m));
    });
    els.datalistMurid.appendChild(sFrag);

    const mFrag = document.createDocumentFragment();
    Array.from(subjectSet).sort((a, b) => a.localeCompare(b, "id")).forEach((mapel) => {
      const opt = document.createElement("option");
      opt.value = mapel;
      mFrag.appendChild(opt);
    });
    els.datalistMapel.appendChild(mFrag);
  }

  function renderMessagesInbox() {
    els.messagesCountBadge.textContent = String(state.messages.length);
    els.exportMessagesBtn.disabled = state.messages.length === 0;
    els.messagesList.innerHTML = "";

    if (state.messages.length === 0) {
      els.messagesSummaryText.textContent = "Belum ada pesan masuk dari murid.";
      return;
    }

    els.messagesSummaryText.textContent = `${state.messages.length} pesan tersimpan dari murid untuk Ka Fakhriy.`;
    const fragment = document.createDocumentFragment();
    state.messages.slice().reverse().forEach((msg) => {
      const card = document.createElement("article");
      card.className = "msg-card";
      const head = document.createElement("div");
      head.className = "msg-card-head";
      const sender = document.createElement("strong");
      sender.className = "msg-sender";
      sender.textContent = msg.nama;
      const meta = document.createElement("span");
      meta.className = "msg-meta";
      meta.textContent = msg.kelas ? `${msg.kelas} | ${msg.waktu}` : msg.waktu;
      head.append(sender, meta);

      const kesan = document.createElement("p");
      kesan.className = "msg-kesan";
      kesan.textContent = `Ka Fakhriy itu: ${msg.kesan}`;
      const body = document.createElement("p");
      body.className = "msg-body";
      body.textContent = `"${msg.pesan}"`;

      card.append(head, kesan, body);
      fragment.appendChild(card);
    });
    els.messagesList.appendChild(fragment);
  }

  function exportMessagesTxt() {
    if (state.messages.length === 0) return;
    const lines = ["PESAN MURID UNTUK KA FAKHRIY", ""];
    state.messages.forEach((msg, idx) => {
      lines.push(`${idx + 1}. ${msg.nama} (${msg.kelas || "-"}) [${msg.waktu}]`);
      lines.push(`   Ka Fakhriy menurut murid: ${msg.kesan}`);
      lines.push(`   Pesan: ${msg.pesan}`);
      lines.push("");
    });
    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "pesan-untuk-ka-fakhriy.txt";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    playSfx("pop");
    confirmButtonInPlace(els.exportMessagesBtn, "Pesan Diunduh", "Unduh Pesan (.txt)");
  }

  function getSubjectsForClass(kelasName) {
    const mapelMap = state.config.mapelPerKelas || DEFAULT_SUBJECTS_BY_CLASS;
    if (kelasName && kelasName !== "ALL" && Array.isArray(mapelMap[kelasName])) {
      return mapelMap[kelasName];
    }
    const all = new Set(["Bahasa Arab", "Fiqih", "PJOK"]);
    Object.values(mapelMap).forEach((arr) => {
      if (Array.isArray(arr)) arr.forEach((m) => all.add(m));
    });
    return Array.from(all);
  }

  function renderTeacherSubjectBar() {
    if (!els.teacherSubjectBar) return;
    const subjects = getSubjectsForClass(state.teacherClassFilter);
    if (!subjects.includes(state.teacherSubjectFilter)) {
      state.teacherSubjectFilter = subjects[0] || "Bahasa Arab";
    }
    els.teacherSubjectBar.innerHTML = "";
    const lbl = document.createElement("span");
    lbl.className = "quick-subject-label";
    lbl.textContent = "Mapel input cepat:";
    els.teacherSubjectBar.appendChild(lbl);

    subjects.forEach((mapel) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "quick-subject-chip";
      if (state.teacherSubjectFilter === mapel) btn.classList.add("is-active");
      btn.textContent = mapel;
      btn.addEventListener("click", () => {
        playSfx("pop");
        state.teacherSubjectFilter = mapel;
        renderTeacherTable();
      });
      els.teacherSubjectBar.appendChild(btn);
    });
  }

  function renderTeacherTable() {
    let totalGrades = 0;
    const classCounts = { ALL: state.students.length, "Kelas 6": 0, "Kelas 5": 0, "Kelas 4": 0 };
    state.students.forEach((student) => {
      if (student.kelas && classCounts[student.kelas] !== undefined) {
        classCounts[student.kelas] += 1;
      }
      totalGrades += Object.keys(student.nilai || {}).length;
    });

    els.teacherTableSummary.textContent = `${state.students.length} murid (${classCounts["Kelas 6"]} Kls 6, ${classCounts["Kelas 5"]} Kls 5, ${classCounts["Kelas 4"]} Kls 4) | ${totalGrades} entri nilai`;
    els.holdClearBtn.disabled = state.students.length === 0 && state.messages.length === 0 && !state.lockedStudentKey;

    els.teacherClassTabs.forEach((tab) => {
      const cls = tab.getAttribute("data-teacher-class") || "ALL";
      tab.setAttribute("aria-selected", String(state.teacherClassFilter === cls));
      const baseLabel = cls === "ALL" ? "Semua Kelas" : cls;
      const cnt = classCounts[cls] ?? 0;
      tab.textContent = `${baseLabel} (${cnt})`;
    });

    renderTeacherSubjectBar();

    const query = normalizeText(state.teacherSearchQuery);
    if (els.teacherSearchClear) els.teacherSearchClear.hidden = query.length === 0;

    const filtered = [];
    state.students.forEach((student, studentIndex) => {
      if (state.teacherClassFilter !== "ALL" && normalizeText(student.kelas) !== normalizeText(state.teacherClassFilter)) {
        return;
      }
      if (query && !normalizeText(student.nama).includes(query)) {
        return;
      }
      filtered.push({ student, studentIndex });
    });

    if (els.rosterFilterInfo) {
      const clsTxt = state.teacherClassFilter === "ALL" ? "semua kelas" : state.teacherClassFilter;
      els.rosterFilterInfo.textContent = query
        ? `Ditemukan ${filtered.length} murid untuk "${state.teacherSearchQuery.trim()}" di ${clsTxt}. Langsung ketik nilai & klik Simpan.`
        : `Menampilkan ${filtered.length} murid di ${clsTxt}. Ketik nama di kolom pencarian untuk input nilai super cepat.`;
    }

    if (filtered.length === 0) {
      els.teacherEmpty.hidden = false;
      els.teacherRosterList.hidden = true;
      els.teacherRosterList.innerHTML = "";
      return;
    }

    els.teacherEmpty.hidden = true;
    els.teacherRosterList.hidden = false;
    els.teacherRosterList.innerHTML = "";

    const fragment = document.createDocumentFragment();
    filtered.forEach(({ student, studentIndex }) => {
      const card = document.createElement("article");
      card.className = "roster-card";

      const top = document.createElement("div");
      top.className = "roster-card-top";

      const titleWrap = document.createElement("div");
      titleWrap.className = "roster-student-title";
      const nameEl = document.createElement("strong");
      nameEl.className = "roster-student-name";
      nameEl.textContent = student.nama;
      const clsBadge = document.createElement("span");
      clsBadge.className = "roster-class-badge";
      clsBadge.textContent = student.kelas || "Kelas";
      titleWrap.append(nameEl, clsBadge);

      const badgesWrap = document.createElement("div");
      badgesWrap.className = "roster-badges";
      const gradeEntries = Object.entries(student.nilai || {});
      if (gradeEntries.length === 0) {
        const pendingPill = document.createElement("span");
        pendingPill.className = "grade-pill is-pending";
        pendingPill.textContent = "Nilai menyusul";
        badgesWrap.appendChild(pendingPill);
      } else {
        gradeEntries.forEach(([mapel, detail]) => {
          const pill = document.createElement("span");
          const isPass = detail.skor >= detail.kkm;
          pill.className = `grade-pill ${isPass ? "" : "is-remedial"}`;
          const txt = document.createElement("span");
          txt.textContent = `${mapel}: ${detail.skor}`;
          const delBtn = document.createElement("button");
          delBtn.type = "button";
          delBtn.className = "grade-pill-del";
          delBtn.setAttribute("aria-label", `Hapus nilai ${mapel} milik ${student.nama}`);
          delBtn.title = `Hapus nilai ${mapel}`;
          delBtn.textContent = "×";
          delBtn.addEventListener("click", () => deleteGradeEntry(studentIndex, mapel));
          pill.append(txt, delBtn);
          badgesWrap.appendChild(pill);
        });
      }

      top.append(titleWrap, badgesWrap);

      // Direct inline grade input form right inside every search result!
      const inlineForm = document.createElement("form");
      inlineForm.className = "roster-inline-form";
      inlineForm.noValidate = true;

      const classSubjects = getSubjectsForClass(student.kelas);
      const activeMapel = classSubjects.includes(state.teacherSubjectFilter)
        ? state.teacherSubjectFilter
        : (classSubjects[0] || "Bahasa Arab");

      const mapelSelect = document.createElement("select");
      mapelSelect.className = "toy-input";
      mapelSelect.setAttribute("aria-label", `Pilih mapel untuk ${student.nama}`);
      classSubjects.forEach((m) => {
        const opt = document.createElement("option");
        opt.value = m;
        opt.textContent = m;
        if (m === activeMapel) opt.selected = true;
        mapelSelect.appendChild(opt);
      });

      const existingDetail = (student.nilai || {})[activeMapel];
      const scoreInput = document.createElement("input");
      scoreInput.type = "number";
      scoreInput.min = "0";
      scoreInput.max = "100";
      scoreInput.step = "0.5";
      scoreInput.className = "toy-input inline-score-input";
      scoreInput.placeholder = "Nilai";
      scoreInput.setAttribute("aria-label", `Nilai ${activeMapel} untuk ${student.nama}`);
      scoreInput.value = existingDetail ? String(existingDetail.skor) : "";

      const noteInput = document.createElement("input");
      noteInput.type = "text";
      noteInput.className = "toy-input inline-note-input";
      noteInput.placeholder = "Catatan (opsional)";
      noteInput.setAttribute("aria-label", `Catatan untuk ${student.nama}`);
      noteInput.value = existingDetail ? String(existingDetail.catatan || "") : "";

      mapelSelect.addEventListener("change", () => {
        const chosen = mapelSelect.value;
        const det = (student.nilai || {})[chosen];
        scoreInput.value = det ? String(det.skor) : "";
        noteInput.value = det ? String(det.catatan || "") : "";
        scoreInput.setAttribute("aria-label", `Nilai ${chosen} untuk ${student.nama}`);
      });

      const saveBtn = document.createElement("button");
      saveBtn.type = "submit";
      saveBtn.className = "toy-btn toy-btn-green toy-btn-sm roster-save-btn";
      const btnSpan = document.createElement("span");
      btnSpan.className = "btn-label";
      btnSpan.textContent = "Simpan";
      saveBtn.appendChild(btnSpan);

      inlineForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const chosenMapel = mapelSelect.value;
        const skor = clampScore(scoreInput.value);
        if (skor === null) {
          scoreInput.focus();
          scoreInput.classList.remove("is-shaking");
          void scoreInput.offsetWidth;
          scoreInput.classList.add("is-shaking");
          return;
        }
        const kkm = Number(state.config.kkmDefault) || 75;
        const catatan = noteInput.value.trim();
        upsertGrade({ nama: student.nama, kelas: student.kelas, mapel: chosenMapel, skor, kkm, catatan });
        persistStudents();
        playSfx("pop");
        spawnBurstAtElement(saveBtn, "stars", 10);
        pushSheetsMutation(
          { action: "saveGrade", entry: { nama: student.nama, kelas: student.kelas, mapel: chosenMapel, skor, kkm, catatan } },
          `Nilai ${chosenMapel} (${student.nama}: ${skor}) tersimpan ke Google Sheets.`
        );
        renderTeacherTable();
      });

      inlineForm.append(mapelSelect, scoreInput, noteInput, saveBtn);
      card.append(top, inlineForm);
      fragment.appendChild(card);
    });

    els.teacherRosterList.appendChild(fragment);
  }

  function deleteGradeEntry(studentIndex, mapel) {
    const student = state.students[studentIndex];
    if (!student) return;
    const deletedNama = student.nama;
    const deletedKelas = student.kelas;
    delete student.nilai[mapel];
    // Keep student in the class roster even if all grades are removed!
    persistStudents();
    syncAllViews();
    pushSheetsMutation(
      { action: "deleteGrade", nama: deletedNama, kelas: deletedKelas, mapel },
      `Nilai ${mapel} milik ${deletedNama} dihapus dari Google Sheets.`
    );
  }

  function downloadDataJsFile() {
    const content = [
      "// File data nilai untuk Petualangan 3D Kelas Ka Fakhriy.",
      "// Ganti file data.js di folder proyek dengan file ini agar nilai tampil permanen.",
      "",
      `window.CEK_NILAI_CONFIG = ${JSON.stringify(state.config, null, 2)};`,
      "",
      `window.DATA_NILAI = ${JSON.stringify(state.students, null, 2)};`,
      ""
    ].join("\n");

    const blob = new Blob([content], { type: "application/javascript;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "data.js";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    playSfx("pop");
    confirmButtonInPlace(els.downloadDataBtn, "data.js Diunduh", "Unduh data.js");
  }

  function openGuideModal() {
    state.lastFocusedBeforeModal = document.activeElement;
    els.guideModalBackdrop.hidden = false;
    els.guideModalBackdrop.classList.add("is-entering");
    requestAnimationFrame(() => els.guideModalBackdrop.classList.remove("is-entering"));
    els.closeGuideBtn.focus();
  }

  function closeGuideModal() {
    if (els.guideModalBackdrop.hidden) return;
    els.guideModalBackdrop.classList.add("is-entering");
    const finish = () => {
      els.guideModalBackdrop.hidden = true;
      els.guideModalBackdrop.classList.remove("is-entering");
      if (state.lastFocusedBeforeModal instanceof HTMLElement) state.lastFocusedBeforeModal.focus();
    };
    if (prefersReducedMotion()) { finish(); return; }
    window.setTimeout(finish, 220);
  }

  function bindHoldToClear() {
    let holdTimer = 0;
    function startHold() {
      if (els.holdClearBtn.disabled || holdTimer) return;
      els.holdClearBtn.classList.add("is-holding");
      holdTimer = window.setTimeout(() => {
        holdTimer = 0;
        els.holdClearBtn.classList.remove("is-holding");
        state.students = [];
        state.messages = [];
        state.lockedStudentKey = "";
        state.selectedStudentIndex = -1;
        state.currentIsland = 1;
        persistStudents();
        persistMessages();
        persistLockedStudent();
        syncAllViews();
        pushSheetsMutation({ action: "clearAll" }, "Semua data nilai & pesan dikosongkan di Google Sheets.");
      }, HOLD_DURATION_MS);
    }
    function cancelHold() {
      if (holdTimer) { clearTimeout(holdTimer); holdTimer = 0; }
      els.holdClearBtn.classList.remove("is-holding");
    }
    els.holdClearBtn.addEventListener("pointerdown", (e) => { if (e.button === 0) startHold(); });
    els.holdClearBtn.addEventListener("pointerup", cancelHold);
    els.holdClearBtn.addEventListener("pointerleave", cancelHold);
    els.holdClearBtn.addEventListener("pointercancel", cancelHold);
    els.holdClearBtn.addEventListener("keydown", (e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); startHold(); } });
    els.holdClearBtn.addEventListener("keyup", (e) => { if (e.key === " " || e.key === "Enter") cancelHold(); });
    els.holdClearBtn.addEventListener("blur", cancelHold);
  }

  function bindEvents() {
    els.startWithMusicBtn.addEventListener("click", () => dismissOpening(true));
    els.startSilentBtn.addEventListener("click", () => dismissOpening(false));
    els.replayOpeningBtn.addEventListener("click", replayOpening);

    els.musicToggle.addEventListener("click", toggleBackgroundMusic);
    els.motionToggle.addEventListener("click", () => applyMotionPreference(!state.motionPaused));
    els.sfxToggle.addEventListener("click", () => {
      applySfxPreference(!state.sfxEnabled);
      if (state.sfxEnabled) playSfx("pop");
    });
    els.themeToggle.addEventListener("click", () => {
      applyTheme(els.html.getAttribute("data-theme") === "dark" ? "light" : "dark", true);
    });

    // Secret 5-tap trigger on brand to open Ka Fakhriy's password modal.
    els.brandTrigger.addEventListener("click", () => {
      if (state.activeView === "guru") { switchView("murid"); return; }
      state.secretTapCount += 1;
      clearTimeout(state.secretTapTimer);
      if (state.secretTapCount >= 5) {
        state.secretTapCount = 0;
        openPasswordModal();
        return;
      }
      state.secretTapTimer = window.setTimeout(() => { state.secretTapCount = 0; }, 2500);
    });

    document.addEventListener("keydown", (e) => {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "g") {
        e.preventDefault();
        if (!els.openingOverlay.hidden) els.openingOverlay.hidden = true;
        openPasswordModal();
      } else if (e.key === "Escape") {
        if (!els.passwordModalBackdrop.hidden) closePasswordModal();
        else if (!els.guideModalBackdrop.hidden) closeGuideModal();
      }
    });

    els.passwordForm.addEventListener("submit", (e) => {
      e.preventDefault();
      els.passwordFormError.hidden = true;
      const expected = String(state.config.passwordGuru || "fakhriy123");
      if (els.teacherPasswordInput.value !== expected) {
        showFormError(els.passwordFormError, "Kata sandi salah. Coba lagi.", els.passwordForm);
        els.teacherPasswordInput.value = "";
        els.teacherPasswordInput.focus();
        return;
      }
      playSfx("unlock");
      state.teacherUnlocked = true;
      closePasswordModal();
      switchView("guru");
    });

    els.closePasswordBtn.addEventListener("click", closePasswordModal);
    els.passwordModalBackdrop.addEventListener("click", (e) => { if (e.target === els.passwordModalBackdrop) closePasswordModal(); });
    els.lockTeacherBtn.addEventListener("click", lockTeacherPanel);

    els.resetDeviceLockBtn.addEventListener("click", () => {
      state.lockedStudentKey = "";
      state.selectedStudentIndex = -1;
      state.currentIsland = 1;
      state.chestOpened = false;
      persistLockedStudent();
      renderDeviceLockUi();
      playSfx("pop");
      confirmButtonInPlace(els.resetDeviceLockBtn, "Kunci Direset", "Reset Kunci Murid");
    });

    // Island 1: Privacy-preserving student lookup.
    els.heroMascotBtn.addEventListener("click", triggerMascotGreeting);
    els.retryLoadBtn.addEventListener("click", loadInitialData);

    els.pickClassPills.forEach((pill) => {
      pill.addEventListener("click", () => {
        playSfx("pop");
        state.pickedClass = pill.getAttribute("data-pick-class") || "Kelas 6";
        els.pickClassPills.forEach((p) => p.setAttribute("aria-checked", String(p === pill)));
        els.identityConfirmBox.hidden = true;
        els.identityError.hidden = true;
      });
    });

    els.identityForm.addEventListener("submit", (e) => {
      e.preventDefault();
      els.identityError.hidden = true;
      els.identityConfirmBox.hidden = true;

      const rawQuery = normalizeText(els.searchInput.value);
      if (rawQuery.length < 2) {
        showFormError(els.identityError, "Ketik namamu minimal 2 huruf ya.", els.identityForm);
        els.searchInput.focus();
        return;
      }

      const inClass = state.students
        .map((student, index) => ({ student, index }))
        .filter(({ student }) => normalizeText(student.kelas) === normalizeText(state.pickedClass));

      const exact = inClass.filter(({ student }) => normalizeText(student.nama) === rawQuery);
      const partial = exact.length > 0
        ? exact
        : inClass.filter(({ student }) => normalizeText(student.nama).includes(rawQuery));

      if (partial.length === 0) {
        showFormError(els.identityError, `Nama "${els.searchInput.value.trim()}" tidak ditemukan di ${state.pickedClass}. Cek ejaan atau pilihan kelasmu ya.`, els.identityForm);
        return;
      }
      if (partial.length > 1) {
        showFormError(els.identityError, "Ada lebih dari satu murid dengan nama mirip. Ketik nama lengkapmu ya agar tepat!", els.identityForm);
        return;
      }

      const match = partial[0];
      state.pendingCandidateIndex = match.index;
      els.confirmStudentTitle.textContent = `Halo, ${match.student.nama} (${match.student.kelas})!`;
      els.identityConfirmBox.hidden = false;
      playSfx("pop");
    });

    els.confirmLockBtn.addEventListener("click", () => {
      if (state.pendingCandidateIndex < 0) return;
      const student = state.students[state.pendingCandidateIndex];
      if (!student) return;

      state.selectedStudentIndex = state.pendingCandidateIndex;
      state.lockedStudentKey = studentKey(student);
      state.selectedSubject = Object.keys(student.nilai)[0] || "";
      state.chestOpened = false;
      persistLockedStudent();
      renderDeviceLockUi();

      spawnBurstAtElement(els.confirmLockBtn, "gold", 24);
      showIsland(2, true);
    });

    els.cancelLockBtn.addEventListener("click", () => {
      state.pendingCandidateIndex = -1;
      els.identityConfirmBox.hidden = true;
      els.searchInput.value = "";
      els.searchInput.focus();
    });

    // Station 2: 3D Choose Your Character & Customizer Studio.
    if (els.emptyOpenCharBtn) {
      els.emptyOpenCharBtn.addEventListener("click", () => {
        playSfx("pop");
        state.characterReturnTo = 0;
        showIsland(2, true);
      });
    }

    els.charBaseBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        state.character.base = btn.getAttribute("data-char-base") || "donat";
        playSfx("pop");
        spawnBurstAtElement(btn, "stars", 12);
        syncCharacterControlsUi(true);
      });
    });

    els.charFlavorBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        state.character.flavor = btn.getAttribute("data-char-flavor") || "stroberi";
        playSfx("pop");
        spawnBurstAtElement(btn, "gold", 10);
        syncCharacterControlsUi(true);
      });
    });

    els.charHatBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        state.character.hat = btn.getAttribute("data-char-hat") || "koki";
        playSfx("pop");
        spawnBurstAtElement(btn, "stars", 10);
        syncCharacterControlsUi(true);
      });
    });

    els.charAccBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        state.character.accessory = btn.getAttribute("data-char-acc") || "dasi";
        playSfx("pop");
        spawnBurstAtElement(btn, "stars", 10);
        syncCharacterControlsUi(true);
      });
    });

    els.charMoodBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        state.character.mood = btn.getAttribute("data-char-mood") || "ceria";
        playSfx("pop");
        syncCharacterControlsUi(true);
      });
    });

    els.charNicknameInput.addEventListener("input", () => {
      state.character.nickname = els.charNicknameInput.value.trim();
      const hatLbl = CHAR_HAT_LABELS[state.character.hat] || "";
      const badgeBase = getCharacterTitle(state.character);
      els.charLiveBadge.textContent = state.character.hat && state.character.hat !== "polos" ? `${badgeBase} (${hatLbl})` : badgeBase;
      persistCharacter();
    });

    els.charPoseBtn.addEventListener("click", () => {
      playSfx("celebrate");
      spawnBurstAtElement(els.charPoseBtn, "opening", 20);
      if (window.CharacterStudio3D) window.CharacterStudio3D.triggerPose();
    });

    els.charRandomBtn.addEventListener("click", () => {
      const bases = ["donat", "burger", "eskrim", "boba"];
      const flavors = ["stroberi", "cokelat", "matcha", "blueberry", "mangga", "taro"];
      const hats = ["koki", "mahkota", "ceri", "bintang", "polos"];
      const accs = ["dasi", "kacamata", "sayap", "polos"];
      const moods = ["ceria", "keren", "imut"];
      state.character.base = bases[Math.floor(Math.random() * bases.length)];
      state.character.flavor = flavors[Math.floor(Math.random() * flavors.length)];
      state.character.hat = hats[Math.floor(Math.random() * hats.length)];
      state.character.accessory = accs[Math.floor(Math.random() * accs.length)];
      state.character.mood = moods[Math.floor(Math.random() * moods.length)];
      playSfx("unlock");
      spawnBurstAtElement(els.charRandomBtn, "opening", 20);
      syncCharacterControlsUi(true);
      if (window.CharacterStudio3D) window.CharacterStudio3D.triggerPose();
    });

    els.charConfirmBtn.addEventListener("click", () => {
      persistCharacter();
      playSfx("unlock");
      spawnBurstAtElement(els.charConfirmBtn, "gold", 24);
      const returnTo = state.characterReturnTo;
      state.characterReturnTo = 0;

      if (returnTo === 4 && state.selectedStudentIndex >= 0) {
        showIsland(4, true);
        return;
      }
      if (state.students.length === 0 || state.selectedStudentIndex < 0) {
        hideAllIslandsAndStates();
        if (state.students.length === 0) {
          els.stateEmptyData.hidden = false;
          if (window.World3D) window.World3D.setSceneMode("cruise");
        } else {
          showIsland(1, true);
        }
        return;
      }
      showIsland(3, true);
    });

    // Station 3: Message for Ka Fakhriy & Launch 3D Quiz.
    els.traitChips.forEach((chip) => {
      chip.addEventListener("click", () => {
        playSfx("pop");
        chip.classList.toggle("is-picked");
        if (chip.classList.contains("is-picked")) spawnBurstAtElement(chip, "hearts", 10);
        const picked = Array.from(els.traitChips)
          .filter((c) => c.classList.contains("is-picked"))
          .map((c) => c.getAttribute("data-trait"));
        els.inputKesan.value = picked.join(", ");
        els.gateFormError.hidden = true;
        updateUnlockProgress();
      });
    });

    els.inputKesan.addEventListener("input", updateUnlockProgress);
    els.inputPesan.addEventListener("input", updateUnlockProgress);

    els.messageGateForm.addEventListener("submit", (e) => {
      e.preventDefault();
      els.gateFormError.hidden = true;
      if (state.selectedStudentIndex < 0) return;

      const kesan = els.inputKesan.value.trim();
      const pesan = els.inputPesan.value.trim();
      if (!kesan) {
        showFormError(els.gateFormError, "Tulis atau pilih dulu Ka Fakhriy itu orangnya seperti apa ya.", els.messageGateForm);
        els.inputKesan.focus();
        return;
      }
      if (!pesan) {
        showFormError(els.gateFormError, "Tulis dulu pesanmu untuk Ka Fakhriy ya.", els.messageGateForm);
        els.inputPesan.focus();
        return;
      }

      const student = state.students[state.selectedStudentIndex];
      const nowStr = new Date().toLocaleString("id-ID", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
      const karakter = getCharacterTitle(state.character);
      state.messages.push({ studentKey: studentKey(student), nama: student.nama, kelas: student.kelas, kesan, pesan, karakter, waktu: nowStr });
      persistMessages();
      els.messagesCountBadge.textContent = String(state.messages.length);

      const sheetUrl = getActiveSheetUrl();
      if (sheetUrl) {
        sheetsPost(sheetUrl, {
          action: "submitMessage",
          nama: student.nama,
          kelas: student.kelas,
          kesan,
          pesan,
          karakter,
          waktu: nowStr
        }).catch(() => { /* saved locally as fallback */ });
      }

      els.padlockBadge.classList.add("is-unlocked");
      playSfx("unlock");
      spawnBurstAtElement(els.padlockBadge, "gold", 28);
      state.chestOpened = false;

      const delay = prefersReducedMotion() ? 60 : 480;
      window.setTimeout(() => showIsland(4, true), delay);
    });

    els.directTreasureBtn.addEventListener("click", () => {
      state.chestOpened = false;
      showIsland(4, true);
    });
    els.rewriteMsgBtn.addEventListener("click", () => {
      els.alreadyMessagedBox.hidden = true;
      els.messageGateBox.hidden = false;
      els.inputKesan.value = "";
      els.inputPesan.value = "";
      els.padlockBadge.classList.remove("is-unlocked", "is-ready");
      els.traitChips.forEach((c) => c.classList.remove("is-picked"));
      updateUnlockProgress();
      els.inputKesan.focus();
    });

    // Station 4: 3D Bento Treasure Box Open & Celebrations.
    els.openChestBtn.addEventListener("click", () => {
      playSfx("celebrate");
      spawnBurstAtElement(els.openChestBtn, "opening", 34);
      if (window.World3D) window.World3D.openTreasureChest();

      const delay = prefersReducedMotion() ? 60 : 720;
      window.setTimeout(() => {
        state.chestOpened = true;
        if (state.selectedStudentIndex >= 0) renderIsland4(state.students[state.selectedStudentIndex]);
      }, delay);
    });

    els.cheerBtn.addEventListener("click", () => {
      state.celebrateCount += 1;
      els.cheerBtnLabel.textContent = `Dirayakan ${state.celebrateCount}x!`;
      playSfx("celebrate");
      triggerCelebrationBurst();
      if (window.World3D) window.World3D.launchFireworks(2);
      spawnBurstAtElement(els.cheerBtn, "opening", 26);
      if (state.selectedStudentIndex >= 0 && state.selectedSubject && state.selectedSubject !== "__ALL__") {
        const entry = state.students[state.selectedStudentIndex].nilai[state.selectedSubject];
        if (entry) animateStars(getStarsForScore(entry.skor, entry.kkm));
      }
    });

    els.replayChestBtn.addEventListener("click", () => {
      state.chestOpened = false;
      showIsland(4, false);
    });
    if (els.editCharBtn) {
      els.editCharBtn.addEventListener("click", () => {
        playSfx("pop");
        state.characterReturnTo = 4;
        showIsland(2, true);
      });
    }
    els.printSheetBtn.addEventListener("click", () => window.print());

    // Panel Ka Fakhriy class filter & instant search-to-grade workbench.
    els.teacherClassTabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        playSfx("pop");
        state.teacherClassFilter = tab.getAttribute("data-teacher-class") || "ALL";
        renderTeacherTable();
      });
    });

    if (els.teacherSearchInput) {
      els.teacherSearchInput.addEventListener("input", () => {
        state.teacherSearchQuery = els.teacherSearchInput.value;
        renderTeacherTable();
      });
    }

    if (els.teacherSearchClear) {
      els.teacherSearchClear.addEventListener("click", () => {
        state.teacherSearchQuery = "";
        els.teacherSearchInput.value = "";
        renderTeacherTable();
        els.teacherSearchInput.focus();
      });
    }

    // Panel Ka Fakhriy controls.
    els.subtabSingle.addEventListener("click", () => switchTeacherSubtab("single"));
    els.subtabBulk.addEventListener("click", () => switchTeacherSubtab("bulk"));
    els.subtabMessages.addEventListener("click", () => switchTeacherSubtab("messages"));
    els.exportMessagesBtn.addEventListener("click", exportMessagesTxt);

    els.inputKelas.addEventListener("change", () => {
      const mapelMap = state.config.mapelPerKelas || DEFAULT_SUBJECTS_BY_CLASS;
      const defaults = mapelMap[els.inputKelas.value] || ["Bahasa Arab"];
      els.inputMapel.value = defaults[0];
      renderTeacherQuickSubjects();
    });
    els.inputMapel.addEventListener("input", renderTeacherQuickSubjects);

    els.addGradeForm.addEventListener("submit", (e) => {
      e.preventDefault();
      els.singleFormError.hidden = true;
      const nama = els.inputNama.value.trim();
      const kelas = els.inputKelas.value.trim();
      const mapel = els.inputMapel.value.trim();
      const rawNilai = els.inputNilai.value.trim();
      const skor = rawNilai === "" ? null : clampScore(rawNilai);
      const kkm = clampScore(els.inputKkm.value || state.config.kkmDefault);
      const catatan = els.inputCatatan.value.trim();

      if (!nama) { showFormError(els.singleFormError, "Nama murid wajib diisi.", els.addGradeForm); els.inputNama.focus(); return; }
      if (rawNilai === "") {
        // Allow registering a new student name without a grade yet ("nilai menyusul").
        const exists = state.students.some((s) => normalizeText(s.nama) === normalizeText(nama));
        if (!exists) {
          state.students.push({ nama, kelas, nilai: {} });
          state.students.sort((a, b) => a.nama.localeCompare(b.nama, "id"));
        }
        persistStudents();
        syncAllViews();
        els.inputNama.value = "";
        els.inputCatatan.value = "";
        playSfx("pop");
        confirmButtonInPlace(els.saveGradeBtn, "Nama Masuk", "Simpan Nilai");
        return;
      }
      if (!mapel) { showFormError(els.singleFormError, "Mata pelajaran wajib diisi.", els.addGradeForm); els.inputMapel.focus(); return; }
      if (skor === null) { showFormError(els.singleFormError, "Nilai harus 0 sampai 100.", els.addGradeForm); els.inputNilai.focus(); return; }
      if (kkm === null) { showFormError(els.singleFormError, "KKM harus 0 sampai 100.", els.addGradeForm); els.inputKkm.focus(); return; }

      upsertGrade({ nama, kelas, mapel, skor, kkm, catatan });
      persistStudents();
      syncAllViews();
      pushSheetsMutation(
        { action: "saveGrade", entry: { nama, kelas, mapel, skor, kkm, catatan } },
        `Nilai ${mapel} (${nama}) tersimpan ke Google Sheets.`
      );
      els.inputNilai.value = "";
      els.inputCatatan.value = "";
      els.inputNilai.focus();
      playSfx("pop");
      confirmButtonInPlace(els.saveGradeBtn, "Tersimpan", "Simpan Nilai");
    });

    els.bulkForm.addEventListener("submit", (e) => {
      e.preventDefault();
      els.bulkFormError.hidden = true;
      const raw = els.bulkTextarea.value.trim();
      if (!raw) { showFormError(els.bulkFormError, "Tempel minimal satu baris data nilai terlebih dahulu.", els.bulkForm); return; }

      const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      const parsedRows = [];
      for (let i = 0; i < lines.length; i += 1) {
        const sep = lines[i].includes("\t") ? "\t" : lines[i].includes(";") ? ";" : ",";
        const [nama, mapel, rawScore, kelas = "Kelas 6", catatan = ""] = lines[i].split(sep).map((c) => c.trim());
        const skor = clampScore(rawScore);
        if (!nama || !mapel || skor === null) {
          showFormError(els.bulkFormError, `Baris ${i + 1} tidak valid. Format: Nama, Mapel, Nilai, Kelas (opsional).`, els.bulkForm);
          return;
        }
        parsedRows.push({ nama, mapel, skor, kelas, catatan, kkm: state.config.kkmDefault });
      }
      parsedRows.forEach(upsertGrade);
      persistStudents();
      syncAllViews();
      pushSheetsMutation(
        { action: "bulkImport", rows: parsedRows },
        `${parsedRows.length} nilai berhasil dikirim ke Google Sheets.`
      );
      els.bulkTextarea.value = "";
      playSfx("pop");
      confirmButtonInPlace(els.bulkImportBtn, `${parsedRows.length} Nilai Masuk`, "Masukkan Semua Baris");
    });

    // Google Sheets database connection handlers.
    if (els.sheetsConfigForm) {
      els.sheetsConfigForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        els.sheetsFormError.hidden = true;
        const rawUrl = els.sheetsUrlInput.value.trim();
        if (!rawUrl || !/^https:\/\/script\.google\.com\/macros\/s\/.+\/exec(\?.*)?$/i.test(rawUrl)) {
          showFormError(
            els.sheetsFormError,
            "Tempel URL Web App Google Apps Script yang valid (berawalan https://script.google.com/macros/s/ dan berakhiran /exec).",
            els.sheetsConfigForm
          );
          els.sheetsUrlInput.focus();
          return;
        }

        state.sheetBusy = true;
        els.saveSheetsBtn.disabled = true;
        setSheetStatus(false, "Menguji koneksi ke Google Sheets...");
        try {
          await sheetsGet(rawUrl, "ping");
          state.sheetUrl = rawUrl;
          state.config.googleSheetUrl = rawUrl;
          try { localStorage.setItem(SHEETS_URL_KEY, rawUrl); } catch { /* ignore */ }
          playSfx("unlock");
          const ok = await syncTeacherBundleFromSheets(true);
          if (ok) confirmButtonInPlace(els.saveSheetsBtn, "Terhubung!", "Hubungkan");
        } catch (err) {
          state.sheetBusy = false;
          const msg = err instanceof Error ? err.message : "Tidak bisa menghubungi URL Apps Script.";
          setSheetStatus(Boolean(getActiveSheetUrl()), "Koneksi gagal. Periksa deployment Web App (Akses: Siapa saja).");
          showFormError(els.sheetsFormError, `Gagal terhubung: ${msg}`, els.sheetsConfigForm);
        } finally {
          state.sheetBusy = false;
          els.saveSheetsBtn.disabled = false;
        }
      });
    }

    if (els.syncSheetsBtn) {
      els.syncSheetsBtn.addEventListener("click", async () => {
        playSfx("pop");
        const ok = await syncTeacherBundleFromSheets(false);
        if (ok) confirmButtonInPlace(els.syncSheetsBtn, "Tersinkron", "Sinkronkan");
      });
    }

    if (els.pushAllSheetsBtn) {
      els.pushAllSheetsBtn.addEventListener("click", async () => {
        playSfx("pop");
        const ok = await pushAllGradesToSheets();
        if (ok) confirmButtonInPlace(els.pushAllSheetsBtn, "Semua Terkirim!", "Upload Semua ke Sheets");
      });
    }

    if (els.disconnectSheetsBtn) {
      els.disconnectSheetsBtn.addEventListener("click", () => {
        state.sheetUrl = "";
        state.config.googleSheetUrl = "";
        els.sheetsUrlInput.value = "";
        els.sheetsFormError.hidden = true;
        try { localStorage.setItem(SHEETS_URL_KEY, ""); } catch { /* ignore */ }
        playSfx("pop");
        renderSheetsSyncUi();
      });
    }

    els.downloadDataBtn.addEventListener("click", downloadDataJsFile);
    els.openGuideBtn.addEventListener("click", openGuideModal);
    els.closeGuideBtn.addEventListener("click", closeGuideModal);
    els.confirmGuideBtn.addEventListener("click", closeGuideModal);
    els.guideModalBackdrop.addEventListener("click", (e) => { if (e.target === els.guideModalBackdrop) closeGuideModal(); });

    bindHoldToClear();
  }

  if (window.World3D) window.World3D.init(els.world3d);
  loadSavedCharacter();
  initPreferences();
  bindEvents();
  loadInitialData();
})();
