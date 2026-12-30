(function () {
  const TOTAL_TIME_SECONDS = 20 * 60;
  const QUESTIONS_PER_TEST = 30;
  const MAX_VIOLATIONS = 3;
  const SESSION_KEY = "iq_active_session_v1";
  const OPTION_LETTERS = ["א", "ב", "ג", "ד"];

  const startScreen = document.getElementById("startScreen");
  const quizScreen = document.getElementById("quizScreen");
  const resultsScreen = document.getElementById("resultsScreen");

  const themeToggle = document.getElementById("themeToggle");
  const themeLabel = themeToggle.querySelector(".theme-label");

  const profileForm = document.getElementById("profileForm");
  const firstNameInput = document.getElementById("firstName");
  const lastNameInput = document.getElementById("lastName");
  const userAgeInput = document.getElementById("userAge");
  const pinGroup = document.getElementById("pinGroup");
  const entryPinInput = document.getElementById("entryPin");
  const yeshivaClassGroup = document.getElementById("yeshivaClassGroup");
  const yeshivaClassSelect = document.getElementById("yeshivaClass");
  const publicYeshivaBoard = document.getElementById("publicYeshivaBoard");
  const publicClassCards = document.getElementById("publicClassCards");
  const publicClassDetail = document.getElementById("publicClassDetail");
  const isYeshivaMode = window.location.pathname.startsWith("/yeshiva");
  let isAdminDevice = localStorage.getItem("iq_is_admin_device") === "1";

  function showAdminFloatingButton() {
    if (document.getElementById("adminFloatBtn")) return;
    const btn = document.createElement("a");
    btn.id = "adminFloatBtn";
    btn.href = "/admin";
    btn.textContent = "🛡️ לוח בקרה / ניהול";
    btn.style.cssText =
      "position:fixed;bottom:16px;left:16px;z-index:9999;padding:8px 14px;border-radius:999px;background:#0f172a;color:#60a5fa;border:1px solid #3b66f5;font-weight:700;font-size:0.85rem;text-decoration:none;box-shadow:0 6px 20px rgba(0,0,0,0.35);";
    document.body.appendChild(btn);
  }

  // One-time secret activation via ?admin_key=...
  const urlParams = new URLSearchParams(window.location.search);
  const adminKeyParam = urlParams.get("admin_key");
  if (adminKeyParam) {
    fetch(`/api/admin-activate?key=${encodeURIComponent(adminKeyParam)}`)
      .then((r) => r.json())
      .then((d) => {
        if (d && d.ok) {
          isAdminDevice = true;
          localStorage.setItem("iq_is_admin_device", "1");
          showAdminFloatingButton();
          history.replaceState({}, "", window.location.pathname);
        }
      })
      .catch(() => {});
  } else if (isAdminDevice) {
    showAdminFloatingButton();
  }
  let yeshivaGenderCheck = true;
  let lastPublicBoard = [];
  let selectedBoardGrade = null;

  function renderPublicYeshivaBoard(board) {
    if (!isYeshivaMode || !publicYeshivaBoard || !publicClassCards) return;
    lastPublicBoard = Array.isArray(board) ? board : [];
    publicYeshivaBoard.hidden = false;
    publicClassCards.innerHTML = "";

    lastPublicBoard.forEach((row) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "info-item";
      card.style.cursor = "pointer";
      card.style.border = selectedBoardGrade === row.grade ? "2px solid var(--primary)" : "1px solid var(--border)";
      card.innerHTML = `<div class="info-value" style="font-size:1.25rem;">כיתה ${row.grade}</div><div class="info-label">ממוצע: ${row.avgIq ?? "—"} | נבחנים: ${row.count}</div>`;
      card.addEventListener("click", () => {
        selectedBoardGrade = row.grade;
        renderPublicYeshivaBoard(lastPublicBoard);
      });
      publicClassCards.appendChild(card);
    });

    if (selectedBoardGrade && publicClassDetail) {
      const row = lastPublicBoard.find((r) => r.grade === selectedBoardGrade);
      if (row) {
        publicClassDetail.hidden = false;
        const rowsHtml = row.students.length
          ? row.students
              .map(
                (s, i) =>
                  `<div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--border);font-size:0.93rem;"><span><strong>#${i + 1}</strong> ${s.fullName}</span><span><strong>${s.iq} IQ</strong> (${s.tests || 1} מבחנים)</span></div>`
              )
              .join("")
          : `<p class="scan-status" style="text-align:center;">אין עדיין ציונים בכיתה ${row.grade}.</p>`;
        publicClassDetail.innerHTML = `<div style="text-align:center;margin-bottom:10px;"><strong style="font-size:1.1rem;color:var(--primary);">כיתה ${row.grade} — ממוצע כיתתי: ${row.avgIq ?? "—"} IQ</strong></div>${rowsHtml}`;
      }
    }
  }
  if (isYeshivaMode && yeshivaClassGroup) {
    yeshivaClassGroup.hidden = false;
    userAgeInput.min = "13";
    userAgeInput.max = "20";
    const startTitle = document.getElementById("startTitle");
    if (startTitle) startTitle.textContent = "תחרות IQ — ישיבה (כיתות ט׳–יב׳)";
    const startBadge = document.querySelector("#startScreen .badge");
    if (startBadge) startBadge.textContent = "מצב ישיבה • 30 שאלות • 20 דקות";
  }
  const formError = document.getElementById("formError");
  const downloadCertBtn = document.getElementById("downloadCertBtn");
  const startScanBtn = document.getElementById("startScanBtn");
  const scanStatus = document.getElementById("scanStatus");
  const cameraWrapper = document.getElementById("cameraWrapper");
  const scanVideo = document.getElementById("scanVideo");
  const overlayCanvas = document.getElementById("overlayCanvas");
  const captureAgeBtn = document.getElementById("captureAgeBtn");

  const livenessModal = document.getElementById("livenessModal");
  const livenessVideo = document.getElementById("livenessVideo");
  const livenessRing = document.getElementById("livenessRing");
  const livenessCheck = document.getElementById("livenessCheck");
  const livenessPrompt = document.getElementById("livenessPrompt");
  const closeLivenessBtn = document.getElementById("closeLivenessBtn");
  const RING_CIRCUMFERENCE = 926;

  const startBtn = document.getElementById("startBtn");
  const prevBtn = document.getElementById("prevBtn");
  const nextBtn = document.getElementById("nextBtn");
  const finishBtn = document.getElementById("finishBtn");
  const restartBtn = document.getElementById("restartBtn");
  const exitQuizBtn = document.getElementById("exitQuizBtn");
  const exitModal = document.getElementById("exitModal");
  const confirmExitBtn = document.getElementById("confirmExitBtn");
  const cancelExitBtn = document.getElementById("cancelExitBtn");
  const tabWarningModal = document.getElementById("tabWarningModal");
  const resumeAfterTabBtn = document.getElementById("resumeAfterTabBtn");
  const submitAfterTabBtn = document.getElementById("submitAfterTabBtn");

  const cheatWarning = document.getElementById("cheatWarning");
  const questionCounter = document.getElementById("questionCounter");
  const categoryBadge = document.getElementById("categoryBadge");
  const timerBox = document.getElementById("timerBox");
  const timerDisplay = document.getElementById("timerDisplay");
  const progressFill = document.getElementById("progressFill");
  const progressTrack = document.querySelector(".progress-track");

  const questionBody = document.getElementById("questionBody");
  const questionPrompt = document.getElementById("questionPrompt");
  const questionVisual = document.getElementById("questionVisual");
  const optionsGrid = document.getElementById("optionsGrid");
  const navDots = document.getElementById("navDots");

  const iqScoreValue = document.getElementById("iqScoreValue");
  const iqLevelText = document.getElementById("iqLevelText");
  const correctCountText = document.getElementById("correctCountText");
  const timeTakenText = document.getElementById("timeTakenText");
  const percentileText = document.getElementById("percentileText");
  const categoryChart = document.getElementById("categoryChart");
  const categoryResults = document.getElementById("categoryResults");
  const toggleExplanationsBtn = document.getElementById("toggleExplanationsBtn");
  const explanationsList = document.getElementById("explanationsList");

  const bank = window.IQ_QUESTION_BANK || [];
  let questions = [];
  let currentIndex = 0;
  let answers = [];
  let endTime = 0;
  let violations = 0;
  let isQuizActive = false;
  let timerId = null;
  let mediaStream = null;
  let aiEstimatedAge = null;
  let photoDataUrl = null;
  let faceVerified = false;
  let detectLoopId = null;
  let ageSamples = [];
  let userProfile = null;
  let globalPaused = false;
  let registrationLocked = false;
  let pinRequired = false;
  let questionTimes = [];
  let questionEnteredAt = 0;
  let lastResultMeta = null;
  const deviceId = (() => {
    let id = localStorage.getItem("iq_device_id");
    if (!id) {
      id = "dev_" + Math.random().toString(36).slice(2) + "_" + Date.now().toString(36);
      localStorage.setItem("iq_device_id", id);
    }
    return id;
  })();
  const socket = typeof window.io === "function" ? window.io() : null;

  if (socket) {
    socket.emit("feedback:get", deviceId);

    const feedbackInput = document.getElementById("feedbackInput");
    const sendFeedbackBtn = document.getElementById("sendFeedbackBtn");
    const myFeedbackList = document.getElementById("myFeedbackList");

    function renderMyFeedback(items) {
      if (!myFeedbackList) return;
      myFeedbackList.innerHTML = "";
      (items || []).forEach((f) => {
        const div = document.createElement("div");
        div.style.cssText = "padding:4px 0;border-top:1px solid var(--border);";
        div.textContent = f.reply
          ? `"${f.text}" — ${f.status}: ${f.reply}`
          : `"${f.text}" — ${f.status}`;
        myFeedbackList.appendChild(div);
      });
    }

    socket.on("feedback:mine", renderMyFeedback);
    socket.on("feedback:updated", (d) => {
      if (d && d.deviceId === deviceId) renderMyFeedback(d.items);
    });

    if (sendFeedbackBtn && feedbackInput) {
      sendFeedbackBtn.addEventListener("click", () => {
        const text = feedbackInput.value.trim();
        if (!text) return;
        const name = `${firstNameInput.value.trim()} ${lastNameInput.value.trim()}`.trim() || "משתמש";
        socket.emit("feedback:submit", { deviceId, name, text });
        feedbackInput.value = "";
      });
    }

    window.addEventListener("error", (ev) => {
      socket.emit("system:clientError", { route: location.pathname, message: ev.message || "שגיאה לא צפויה" });
    });
    window.addEventListener("unhandledrejection", (ev) => {
      const msg = (ev.reason && ev.reason.message) || String(ev.reason || "שגיאה אסינכרונית");
      socket.emit("system:clientError", { route: location.pathname, message: msg });
    });

    socket.on("system:pinRequired", (req) => {
      pinRequired = Boolean(req);
      if (pinGroup) pinGroup.hidden = !pinRequired;
    });

    socket.on("system:yeshivaGenderCheck", (enabled) => {
      yeshivaGenderCheck = Boolean(enabled);
    });

    socket.on("yeshiva:leaderboard", (board) => {
      renderPublicYeshivaBoard(board);
    });

    socket.on("join:error", (msg) => {
      formError.textContent = msg || "שגיאה בכניסה למבחן.";
      formError.hidden = false;
    });

    socket.on("join:rateLimited", (data) => {
      const unlockAt = data && data.unlockAt ? Number(data.unlockAt) : Date.now() + 72 * 3600 * 1000;
      startBtn.disabled = true;
      const updateLockCountdown = () => {
        const diff = Math.max(0, Math.floor((unlockAt - Date.now()) / 1000));
        const h = Math.floor(diff / 3600);
        const m = Math.floor((diff % 3600) / 60);
        const s = diff % 60;
        formError.textContent = `הגעת למגבלת המבחנים: ניתן לבצע עד 2 מבחני IQ כל 3 ימים. נותרו: ${String(h).padStart(2, "0")} שעות, ${String(m).padStart(2, "0")} דקות, ${String(s).padStart(2, "0")} שניות.`;
        formError.hidden = false;
        if (diff <= 0) {
          clearInterval(lockIv);
          formError.hidden = true;
          updateStartButtonState();
        }
      };
      updateLockCountdown();
      const lockIv = setInterval(updateLockCountdown, 1000);
    });
    socket.on("kicked", (msg) => {
      isQuizActive = false;
      clearInterval(timerId);
      clearSession();
      quizScreen.classList.remove("quiz-locked");
      exitModal.hidden = true;
      showScreen(startScreen);
      alert(msg || "נותקת על ידי מנהל המערכת.");
    });

    socket.on("admin:warning", (msg) => {
      alert(msg || "התראה מהנהלת המבחן.");
    });

    socket.on("system:broadcast", (msg) => {
      let bar = document.getElementById("liveBroadcastBar");
      if (!bar) {
        bar = document.createElement("div");
        bar.id = "liveBroadcastBar";
        bar.style.cssText =
          "position:fixed;top:0;left:0;right:0;z-index:10000;background:#1e3a8a;color:#fff;padding:12px 16px;text-align:center;font-weight:700;display:flex;justify-content:center;align-items:center;gap:12px;box-shadow:0 6px 20px rgba(0,0,0,0.4);";
        document.body.appendChild(bar);
      }
      bar.innerHTML = "";
      const txt = document.createElement("span");
      txt.textContent = `📢 ${msg}`;
      const closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.textContent = "✕";
      closeBtn.style.cssText = "background:rgba(255,255,255,0.2);color:#fff;border:none;border-radius:6px;padding:2px 8px;cursor:pointer;font-weight:800;";
      closeBtn.addEventListener("click", () => bar.remove());
      bar.appendChild(txt);
      bar.appendChild(closeBtn);
    });

    socket.on("user:addTime", (extraSeconds) => {
      if (isQuizActive && Number.isFinite(Number(extraSeconds))) {
        endTime += Number(extraSeconds) * 1000;
        saveSession();
        timerDisplay.textContent = formatTime(getRemainingSeconds());
        alert("מנהל המערכת הוסיף לך +5 דקות נוספות!");
      }
    });

    socket.on("system:pause", (paused) => {
      globalPaused = Boolean(paused);
      if (isQuizActive) {
        if (globalPaused) {
          cheatWarning.hidden = false;
          cheatWarning.textContent = "⏸ המבחן הושהה זמנית על ידי מנהל המערכת.";
        } else {
          updateCheatBanner();
        }
      }
    });

    socket.on("system:lockReg", (locked) => {
      registrationLocked = Boolean(locked);
      if (registrationLocked && !isQuizActive) {
        formError.textContent = "ההרשמה למבחן נעולה כעת על ידי מנהל המערכת.";
        formError.hidden = false;
      } else if (!registrationLocked && formError.textContent.includes("נעולה")) {
        formError.hidden = true;
      }
      updateStartButtonState();
    });
  }

  // Theme management
  function applyTheme(theme) {
    if (theme === "dark") {
      document.documentElement.setAttribute("data-theme", "dark");
      themeLabel.textContent = "מצב בהיר";
    } else {
      document.documentElement.removeAttribute("data-theme");
      themeLabel.textContent = "מצב כהה";
    }
    localStorage.setItem("iq_theme", theme);
  }

  const savedTheme = localStorage.getItem("iq_theme");
  const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  applyTheme(savedTheme || (prefersDark ? "dark" : "light"));

  themeToggle.addEventListener("click", () => {
    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    applyTheme(isDark ? "light" : "dark");
  });

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function shuffleQuestionOptions(q) {
    const indexed = q.options.map((opt, idx) => ({ opt, isCorrect: idx === q.correct }));
    const mixed = shuffle(indexed);
    return {
      ...q,
      options: mixed.map((item) => item.opt),
      correct: mixed.findIndex((item) => item.isCorrect)
    };
  }

  function pickDynamicQuestions() {
    if (isYeshivaMode && window.IQProceduralEngine) {
      return window.IQProceduralEngine.generateUniqueExam(QUESTIONS_PER_TEST, new Set(), "yeshiva");
    }
    return shuffle(bank).slice(0, QUESTIONS_PER_TEST).map(shuffleQuestionOptions);
  }

  const FAKE_NAMES = new Set([
    "בדיקה", "טסט", "פלוני", "אלמוני", "אנונימי", "מלך", "גבר", "אחי", "סתם",
    "test", "fake", "asd", "asdf", "qwerty", "admin", "none", "user"
  ]);

  function isValidRealNamePart(s) {
    const t = (s || "").trim();
    if (t.length < 2) return false;
    if (!/^[א-תa-zA-Z\s'׳"״\-]+$/.test(t)) return false;
    if (/(.)\1{3,}/.test(t)) return false;
    if (FAKE_NAMES.has(t.toLowerCase())) return false;
    return true;
  }

  // Restore saved name (convenient auto-fill)
  try {
    const savedName = JSON.parse(localStorage.getItem("iq_saved_name") || "null");
    if (savedName && savedName.firstName && savedName.lastName) {
      firstNameInput.value = savedName.firstName;
      lastNameInput.value = savedName.lastName;
    }
  } catch (_) {}

  // Owner-only auto-fill (localhost / ADMIN_ALLOWED_IP)
  fetch("/api/owner-profile")
    .then((r) => r.json())
    .then((d) => {
      if (d && d.isOwner) {
        firstNameInput.value = d.firstName;
        lastNameInput.value = d.lastName;
        userAgeInput.value = String(d.age);
        updateStartButtonState();
      }
    })
    .catch(() => {});

  function updateStartButtonState() {
    const first = firstNameInput.value.trim();
    const last = lastNameInput.value.trim();
    const ageVal = parseInt(userAgeInput.value, 10);
    const minAge = isYeshivaMode ? 13 : 6;
    const maxAge = isYeshivaMode ? 20 : 120;
    const validAge = !Number.isNaN(ageVal) && ageVal >= minAge && ageVal <= maxAge;
    const validNames = isValidRealNamePart(first) && isValidRealNamePart(last);

    if (first && last && !validNames) {
      formError.textContent = "נא להזין שם פרטי ושם משפחה אמיתיים (לפחות שתי מילים תקינות בעברית).";
      formError.hidden = false;
    } else if (isYeshivaMode && userAgeInput.value !== "" && !validAge) {
      formError.textContent = "שגיאת גיל: דף הישיבה מיועד לגילאי 13 עד 20 בלבד.";
      formError.hidden = false;
    } else if (formError.textContent.includes("דף הישיבה") || formError.textContent.includes("אמיתיים")) {
      formError.hidden = true;
    }
    const validInfo = Boolean(validNames && validAge);
    startBtn.disabled = !(validInfo && faceVerified);
  }

  [firstNameInput, lastNameInput, userAgeInput].forEach((inp) => {
    inp.addEventListener("input", updateStartButtonState);
  });

  function stopCamera() {
    if (detectLoopId) {
      clearInterval(detectLoopId);
      detectLoopId = null;
    }
    if (mediaStream) {
      mediaStream.getTracks().forEach((t) => t.stop());
      mediaStream = null;
    }
    if (cameraWrapper) cameraWrapper.hidden = true;
    if (livenessModal) livenessModal.hidden = true;
  }

  function setRing(progress, color) {
    if (!livenessRing) return;
    const clamped = Math.max(0, Math.min(1, progress));
    livenessRing.style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - clamped));
    livenessRing.style.stroke = color;
    livenessRing.style.color = color;
  }

  let useSsdDetector = false;
  let handBlockedUntil = 0;
  let handsDetector = null;
  let isHandScanning = false;

  function isMiddleFingerGesture(lm) {
    if (!lm || lm.length < 21) return false;
    const middleExtended = lm[12].y < lm[10].y - 0.04;
    const indexCurled = lm[8].y > lm[6].y - 0.01;
    const ringCurled = lm[16].y > lm[14].y - 0.01;
    const pinkyCurled = lm[20].y > lm[18].y - 0.01;
    const middleHighest = lm[12].y < lm[8].y - 0.05 && lm[12].y < lm[16].y - 0.05 && lm[12].y < lm[20].y - 0.05;
    return middleExtended && middleHighest && indexCurled && ringCurled && pinkyCurled;
  }

  function initHandsDetector() {
    if (handsDetector || !window.Hands) return;
    try {
      handsDetector = new window.Hands({
        locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
      });
      handsDetector.setOptions({
        maxNumHands: 1,
        modelComplexity: 0,
        minDetectionConfidence: 0.7,
        minTrackingConfidence: 0.6
      });
      handsDetector.onResults((results) => {
        if (results && results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
          if (isMiddleFingerGesture(results.multiHandLandmarks[0])) {
            handBlockedUntil = Date.now() + 3000;
            if (socket) {
              socket.emit("user:violation", { reason: "זוהתה תנועה לא הולמת במצלמה" });
            }
          }
        }
      });
    } catch (_) {
      handsDetector = null;
    }
  }

  async function loadFaceModels() {
    const MODEL_URL = "./models";
    if (!window.faceapi) {
      throw new Error("ספריית face-api.js לא נטענה. בדוק חיבור אינטרנט ורענן.");
    }
    try {
      await Promise.all([
        window.faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
        window.faceapi.nets.ageGenderNet.loadFromUri(MODEL_URL)
      ]);
    } catch (_) {
      throw new Error("חסר אחד מקובצי המודל בתיקייה ./models (faceLandmark68Net / ageGenderNet).");
    }

    try {
      await window.faceapi.nets.ssdMobilenetv1.loadFromUri(MODEL_URL);
      useSsdDetector = true;
    } catch (_) {
      try {
        await window.faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL);
        useSsdDetector = false;
      } catch (__) {
        throw new Error("חסר מודל זיהוי פנים בתיקייה ./models (ssdMobilenetv1 / tinyFaceDetector).");
      }
    }
  }

  function stableMedianTrimmedAge(arr) {
    if (arr.length < 5) return null;
    const sorted = arr.slice().sort((a, b) => a - b);
    const midAll = Math.floor(sorted.length / 2);
    const rawMedian = sorted.length % 2 !== 0 ? sorted[midAll] : (sorted[midAll - 1] + sorted[midAll]) / 2;

    // Temporal outlier filtering: drop any frame > 2.5 years from running median
    const inliers = sorted.filter((v) => Math.abs(v - rawMedian) <= 2.5);
    const pool = inliers.length >= 3 ? inliers : sorted;
    const q = Math.floor(pool.length * 0.25);
    const trimmed = pool.slice(q, pool.length - q);
    const mid = Math.floor(trimmed.length / 2);
    const median = trimmed.length % 2 !== 0 ? trimmed[mid] : (trimmed[mid - 1] + trimmed[mid]) / 2;
    return Math.round(median);
  }

  function getInnerFaceBox(landmarks, vw, vh) {
    const pts = [
      ...landmarks.getLeftEyeBrow(),
      ...landmarks.getRightEyeBrow(),
      ...landmarks.getLeftEye(),
      ...landmarks.getRightEye(),
      ...landmarks.getNose(),
      ...landmarks.getMouth()
    ];
    let minX = vw, minY = vh, maxX = 0, maxY = 0;
    for (const p of pts) {
      if (p.x < minX) minX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.x > maxX) maxX = p.x;
      if (p.y > maxY) maxY = p.y;
    }
    const boxW = maxX - minX;
    const trimX = boxW * 0.14; // Trim ~14% from left/right edges to exclude ears, headphones, and earbuds
    const padTop = (maxY - minY) * 0.24;
    const padBottom = (maxY - minY) * 0.08;
    const x = Math.max(0, minX + trimX);
    const y = Math.max(0, minY - padTop);
    const width = Math.max(24, Math.min(vw - x, boxW - trimX * 2));
    const height = Math.max(24, Math.min(vh - y, maxY - minY + padTop + padBottom));
    return { x, y, width, height };
  }

  function hasHarshSideShadow(videoEl, box) {
    try {
      const c = document.createElement("canvas");
      c.width = 48;
      c.height = 48;
      const g = c.getContext("2d");
      g.drawImage(videoEl, box.x, box.y, box.width, box.height, 0, 0, 48, 48);
      const data = g.getImageData(0, 0, 48, 48).data;
      let leftSum = 0, rightSum = 0, cnt = 0;
      for (let y = 0; y < 48; y++) {
        for (let x = 0; x < 48; x++) {
          const idx = (y * 48 + x) * 4;
          const l = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
          if (x < 24) leftSum += l;
          else rightSum += l;
          cnt++;
        }
      }
      const half = cnt / 2;
      return Math.abs(leftSum / half - rightSum / half) > 55;
    } catch (_) {
      return false;
    }
  }

  function estimateYawRatio(landmarks) {
    const jaw = landmarks.getJawOutline();
    const nose = landmarks.getNose();
    const leftEdge = jaw[0].x;
    const rightEdge = jaw[16].x;
    const noseTip = nose[3].x;
    const width = rightEdge - leftEdge;
    if (width <= 0) return 0;
    // Normalized -0.5 (left) .. 0 (center) .. +0.5 (right) in raw video coords
    return (noseTip - (leftEdge + rightEdge) / 2) / width;
  }

  function measureLightingAndSharpness(videoEl, box) {
    try {
      const c = document.createElement("canvas");
      c.width = 48;
      c.height = 48;
      const g = c.getContext("2d");
      g.drawImage(videoEl, box.x, box.y, box.width, box.height, 0, 0, 48, 48);
      const data = g.getImageData(0, 0, 48, 48).data;
      const lum = new Float32Array(48 * 48);
      let sumL = 0;
      for (let i = 0; i < 48 * 48; i++) {
        const l = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2];
        lum[i] = l;
        sumL += l;
      }
      const avgL = sumL / (48 * 48);
      let sharpSum = 0;
      let sharpCount = 0;
      for (let y = 1; y < 47; y++) {
        for (let x = 1; x < 47; x++) {
          const idx = y * 48 + x;
          sharpSum += Math.abs(4 * lum[idx] - lum[idx - 1] - lum[idx + 1] - lum[idx - 48] - lum[idx + 48]);
          sharpCount++;
        }
      }
      return { avgL, avgSharp: sharpCount ? sharpSum / sharpCount : 0 };
    } catch (_) {
      return { avgL: 0, avgSharp: 0 };
    }
  }

  function drawOvalLivenessGuide(ctx, vw, vh, color, progress) {
    ctx.clearRect(0, 0, vw, vh);
    const cx = vw / 2;
    const cy = vh / 2;
    const rx = vw * 0.28;
    const ry = vh * 0.4;

    // Background oval track
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(255,255,255,0.28)";
    ctx.lineWidth = 6;
    ctx.stroke();

    // Progress arc
    const endAngle = -Math.PI / 2 + Math.PI * 2 * Math.max(0, Math.min(1, progress));
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, -Math.PI / 2, endAngle);
    ctx.strokeStyle = color;
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    ctx.stroke();
    ctx.restore();
  }

  function startLiveFaceDetection() {
    if (detectLoopId) clearInterval(detectLoopId);
    ageSamples = [];
    let stage = 1; // 1: center, 2: left, 3: right, 4: done
    let firstYawSign = 0;

    const options = useSsdDetector
      ? new window.faceapi.SsdMobilenetv1Options({ minConfidence: 0.6 })
      : new window.faceapi.TinyFaceDetectorOptions({ inputSize: 416, scoreThreshold: 0.6 });

    const preCanvas = document.createElement("canvas");
    const preCtx = preCanvas.getContext("2d");
    let isScanning = false;

    detectLoopId = setInterval(async () => {
      if (isScanning || !mediaStream || livenessVideo.readyState < 2) return;
      const activeTrack = mediaStream.getVideoTracks()[0];
      if (!activeTrack || activeTrack.readyState !== "live" || activeTrack.muted || !activeTrack.enabled) {
        setRing(0, "#ff4757");
        livenessPrompt.textContent = "המצלמה חסומה או לא זמינה — יש לאפשר גישה למצלמה בדפדפן";
        return;
      }
      isScanning = true;
      const vw = livenessVideo.videoWidth;
      const vh = livenessVideo.videoHeight;
      if (!vw || !vh) {
        isScanning = false;
        return;
      }

      preCanvas.width = vw;
      preCanvas.height = vh;
      preCtx.setTransform(1, 0, 0, 1, 0, 0);
      preCtx.filter = "none";
      preCtx.clearRect(0, 0, vw, vh);
      preCtx.filter = "contrast(1.08) brightness(1.05)";
      preCtx.drawImage(livenessVideo, 0, 0, vw, vh);
      preCtx.filter = "none";

      try {
        if (handsDetector && !isHandScanning) {
          isHandScanning = true;
          handsDetector.send({ image: livenessVideo }).catch(() => {}).finally(() => { isHandScanning = false; });
        }
        if (Date.now() < handBlockedUntil) {
          setRing((stage - 1) / 3, "#ff4757");
          livenessPrompt.textContent = "זוהתה תנועה לא הולמת / חסימה במצלמה — המבחן נעצר";
          return;
        }

        const det = await window.faceapi
          .detectSingleFace(preCanvas, options)
          .withFaceLandmarks()
          .withAgeAndGender();

        if (!det || !det.detection || det.detection.score < 0.6) {
          setRing((stage - 1) / 3, "#ff4757");
          livenessPrompt.textContent = "לא זוהו פנים ברורות — מקם פנים יחיד בתוך האליפסה";
          return;
        }

        const lm = det.landmarks;
        const leftEye = lm.getLeftEye();
        const rightEye = lm.getRightEye();
        const nose = lm.getNose();
        const mouth = lm.getMouth();
        if (!leftEye.length || !rightEye.length || !nose.length || !mouth.length) {
          setRing((stage - 1) / 3, "#f7e089");
          livenessPrompt.textContent = "תווי הפנים לא ברורים מספיק — ודא שעיניים, אף ופה גלויים";
          return;
        }

        const box = det.detection.box;
        const fw = box.width / vw;
        const fh = box.height / vh;
        const ncx = (box.x + box.width / 2) / vw;
        const ncy = (box.y + box.height / 2) / vh;
        const offCenter = Math.hypot(ncx - 0.5, ncy - 0.52);

        if (fw > 0.72 || fh > 0.85) {
          setRing((stage - 1) / 3, "#f7e089");
          livenessPrompt.textContent = "אתה קרוב מדי — התרחק מעט מהמצלמה";
          return;
        }
        if (fw < 0.22 || fh < 0.28) {
          setRing((stage - 1) / 3, "#f7e089");
          livenessPrompt.textContent = "התקרב מעט למצלמה";
          return;
        }
        if (offCenter > 0.26) {
          setRing((stage - 1) / 3, "#f7e089");
          livenessPrompt.textContent = "מרכז את הפנים בתוך האליפסה";
          return;
        }

        const { avgL, avgSharp } = measureLightingAndSharpness(livenessVideo, box);
        if (avgL < 40) {
          setRing((stage - 1) / 3, "#f7e089");
          livenessPrompt.textContent = "חשוך מדי — הוסף תאורה על הפנים";
          return;
        }
        if (avgL > 235) {
          setRing((stage - 1) / 3, "#f7e089");
          livenessPrompt.textContent = "אור חזק מדי — הפחת תאורה ישירה";
          return;
        }
        if (avgSharp < 12) {
          setRing((stage - 1) / 3, "#f7e089");
          livenessPrompt.textContent = "התמונה מטושטשת — ייצב את המצלמה";
          return;
        }

        const innerBox = getInnerFaceBox(det.landmarks, vw, vh);
        if (hasHarshSideShadow(livenessVideo, innerBox)) {
          setRing((stage - 1) / 3, "#f7e089");
          livenessPrompt.textContent = "תאורה לא אחידה מהצד — נא לעמוד מול אור חזיתי";
          return;
        }

        if (isYeshivaMode && yeshivaGenderCheck && det.gender === "female" && det.genderProbability > 0.85) {
          setRing((stage - 1) / 3, "#ff4757");
          livenessPrompt.textContent = "שגיאה: נא לצלם פנים של בן בלבד (מצב ישיבה)";
          return;
        }

        if (Number.isFinite(det.age)) {
          ageSamples.push(det.age);
          if (ageSamples.length > 24) ageSamples.shift();
        }

        const yaw = estimateYawRatio(det.landmarks);

        if (stage === 1) {
          setRing(0.18, "#f7e089");
          livenessPrompt.textContent = "הסתכל ישר למצלמה";
          if (Math.abs(yaw) <= 0.08 && ageSamples.length >= 6) {
            stage = 2;
            setRing(0.34, "#2ed573");
          }
        } else if (stage === 2) {
          setRing(0.5, "#f7e089");
          livenessPrompt.textContent = "סובב את הראש מעט שמאלה";
          if (Math.abs(yaw) >= 0.13) {
            firstYawSign = Math.sign(yaw);
            stage = 3;
            setRing(0.67, "#2ed573");
          }
        } else if (stage === 3) {
          setRing(0.82, "#f7e089");
          livenessPrompt.textContent = `סובב את הראש מעט ימינה (${ageSamples.length}/20 דגימות)`;
          if (Math.abs(yaw) >= 0.13 && Math.sign(yaw) === -firstYawSign && ageSamples.length >= 20) {
            stage = 4;
          }
        }

        if (stage === 4) {
          const lockedAge = stableMedianTrimmedAge(ageSamples);
          if (lockedAge === null) return;
          clearInterval(detectLoopId);
          detectLoopId = null;

          const spread = 2;
          const minR = Math.max(6, lockedAge - spread);
          const maxR = lockedAge + spread;

          aiEstimatedAge = lockedAge;
          try {
            const c = document.createElement("canvas");
            c.width = 96;
            c.height = 96;
            c.getContext("2d").drawImage(livenessVideo, 0, 0, 96, 96);
            photoDataUrl = c.toDataURL("image/jpeg", 0.7);
            faceVerified = true;
          } catch (_) {
            photoDataUrl = null;
            faceVerified = false;
          }

          setRing(1, "#2ed573");
          livenessCheck.hidden = false;
          livenessPrompt.textContent = `✓ אומת! גיל משוער: ${lockedAge}`;
          scanStatus.textContent = `✓ אימות חיוניות הושלם! גיל משוער: ${lockedAge}`;
          startScanBtn.textContent = "📷 צלם מחדש";
          updateStartButtonState();

          setTimeout(() => {
            stopCamera();
          }, 1100);
        }
      } catch (_) {
        setRing((stage - 1) / 3, "#ff4757");
      } finally {
        isScanning = false;
      }
    }, 350);
  }

  async function openCameraForScan() {
    stopCamera();
    faceVerified = false;
    aiEstimatedAge = null;
    photoDataUrl = null;
    ageSamples = [];
    updateStartButtonState();

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      scanStatus.textContent = "הדפדפן אינו תומך בגישה למצלמה.";
      return;
    }

    livenessCheck.hidden = true;
    setRing(0.05, "#f7e089");
    livenessPrompt.textContent = "מפעיל מצלמה וטוען מודלי AI...";
    livenessModal.hidden = false;

    try {
      mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false
      });
      livenessVideo.srcObject = mediaStream;
      const vTrack = mediaStream.getVideoTracks()[0];
      if (vTrack) {
        vTrack.onended = () => {
          stopCamera();
          scanStatus.textContent = "המצלמה התנתקה במפתיע — לחץ על הכפתור כדי להתחבר מחדש.";
          startScanBtn.textContent = "📷 התחבר מחדש למצלמה";
        };
      }
      await new Promise((resolve) => {
        livenessVideo.onloadedmetadata = () => resolve();
      });
      await livenessVideo.play();
      await loadFaceModels();
      initHandsDetector();
      livenessPrompt.textContent = "הסתכל ישר למצלמה";
      startLiveFaceDetection();
    } catch (err) {
      stopCamera();
      const msg =
        err && err.name === "NotAllowedError"
          ? "הרשאת המצלמה נדחתה. יש לאשר גישה למצלמה כדי להתחיל."
          : err && err.name === "NotFoundError"
          ? "לא נמצאה מצלמה מחוברת במכשיר."
          : (err && err.message) || "שגיאה בהפעלת המצלמה או בטעינת המודלים.";
      scanStatus.textContent = msg;
    }
  }

  closeLivenessBtn.addEventListener("click", () => {
    stopCamera();
  });

  startScanBtn.addEventListener("click", async () => {
    if (mediaStream) {
      stopCamera();
      startScanBtn.textContent = faceVerified ? "📷 צלם מחדש" : "📷 הפעל מצלמה לסריקת גיל";
      return;
    }
    await openCameraForScan();
  });

  window.addEventListener("beforeunload", stopCamera);

  captureAgeBtn.addEventListener("click", () => {
    if (!mediaStream || ageSamples.length < 8) return;
    const lockedAge = trimmedMeanAge(ageSamples);
    if (lockedAge === null) return;
    aiEstimatedAge = lockedAge;

    try {
      const c = document.createElement("canvas");
      c.width = 96;
      c.height = 96;
      c.getContext("2d").drawImage(scanVideo, 0, 0, 96, 96);
      photoDataUrl = c.toDataURL("image/jpeg", 0.7);
      faceVerified = true;
    } catch (_) {
      photoDataUrl = null;
      faceVerified = false;
    }

    scanStatus.textContent = `✓ אימות חיוניות וגיל הושלם! גיל AI משוער: ~${lockedAge} (ללא חריגים)`;
    stopCamera();
    startScanBtn.textContent = "📷 צלם מחדש";
    updateStartButtonState();
  });

  function getAgeBracket(age) {
    if (age < 13) return { key: "child", label: "ילדים (עד 12)", meanRatio: 0.50 };
    if (age < 18) return { key: "teen", label: "נוער (13–17)", meanRatio: 0.55 };
    if (age < 55) return { key: "adult", label: "בוגרים (18–54)", meanRatio: 0.575 };
    return { key: "senior", label: "גיל הזהב (55+)", meanRatio: 0.525 };
  }

  function saveSession() {
    if (!isQuizActive) return;
    try {
      localStorage.setItem(
        SESSION_KEY,
        JSON.stringify({
          questions,
          answers,
          currentIndex,
          endTime,
          violations,
          userProfile
        })
      );
    } catch (_) {
      // Ignore storage quota errors
    }
  }

  function clearSession() {
    localStorage.removeItem(SESSION_KEY);
  }

  function getRemainingSeconds() {
    return Math.max(0, Math.ceil((endTime - Date.now()) / 1000));
  }

  function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  function showScreen(screen) {
    startScreen.hidden = screen !== startScreen;
    quizScreen.hidden = screen !== quizScreen;
    resultsScreen.hidden = screen !== resultsScreen;
  }

  function updateCheatBanner() {
    if (violations <= 0) {
      cheatWarning.hidden = true;
      return;
    }
    cheatWarning.hidden = false;
    cheatWarning.textContent = `אזהרה (${violations}/${MAX_VIOLATIONS}): זוהה מעבר חלון/לשונית. במעבר ${MAX_VIOLATIONS} המבחן יוגש אוטומטית.`;
  }

  function registerViolation(reason = "מעבר חלון/לשונית") {
    if (!isQuizActive || isAdminDevice) return;
    violations += 1;
    saveSession();
    updateCheatBanner();
    if (socket) {
      socket.emit("user:violation", { reason });
    }
    if (violations === 1) {
      if (tabWarningModal) tabWarningModal.hidden = false;
    } else if (violations >= 2) {
      if (tabWarningModal) tabWarningModal.hidden = true;
      finishQuiz(true);
    }
  }

  // Strict anti-cheat event listeners (bypassed for Admin Device)
  ["contextmenu", "copy", "cut", "paste", "selectstart", "dragstart", "drop"].forEach((evtName) => {
    document.addEventListener(evtName, (e) => {
      if (isQuizActive && !isAdminDevice) {
        e.preventDefault();
        if (["copy", "cut", "paste"].includes(evtName) && socket) {
          socket.emit("user:violation", { reason: `ניסיון ${evtName}` });
        }
      }
    });
  });

  const isDesktopPointer = () =>
    Boolean(window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches);

  let isAdvancing = false;

  function selectAndAdvance(idx) {
    if (isAdvancing || !isQuizActive) return;
    isAdvancing = true;
    answers[currentIndex] = idx;
    recordCurrentQuestionTime();
    saveSession();

    setTimeout(() => {
      if (currentIndex < questions.length - 1) {
        currentIndex += 1;
        saveSession();
        renderQuestion();
      } else {
        finishQuiz(false);
      }
      isAdvancing = false;
    }, 150);
  }

  document.addEventListener("keydown", (e) => {
    if (!isQuizActive) return;
    const tag = (e.target && e.target.tagName) || "";
    if (["INPUT", "TEXTAREA", "SELECT"].includes(tag)) return;
    const key = e.key.toUpperCase();
    if (e.key === "PrintScreen" && !isAdminDevice) {
      e.preventDefault();
      registerViolation("ניסיון צילום מסך (PrintScreen)");
      return;
    }
    const isDevTools =
      e.key === "F12" ||
      ((e.ctrlKey || e.metaKey) && e.shiftKey && ["I", "J", "C"].includes(key)) ||
      ((e.ctrlKey || e.metaKey) && key === "U");
    if (isDevTools && !isAdminDevice) {
      e.preventDefault();
      registerViolation(`ניסיון פתיחת DevTools (${e.key})`);
      return;
    }

    // Desktop-only keyboard answer shortcuts (1-4 auto-advance)
    if (!isDesktopPointer() || !exitModal.hidden || (tabWarningModal && !tabWarningModal.hidden)) return;

    if (["1", "2", "3", "4"].includes(e.key)) {
      const idx = parseInt(e.key, 10) - 1;
      const q = questions[currentIndex];
      if (q && idx >= 0 && idx < q.options.length) {
        e.preventDefault();
        selectAndAdvance(idx);
      }
    }
  });

  window.addEventListener("beforeunload", (e) => {
    if (isQuizActive) {
      e.preventDefault();
      e.returnValue = "";
    }
  });

  document.addEventListener("visibilitychange", () => {
    if (isQuizActive && document.hidden) {
      registerViolation();
    }
  });

  window.addEventListener("blur", () => {
    if (isQuizActive) {
      registerViolation();
    }
  });

  function startTimerLoop() {
    clearInterval(timerId);
    const tick = () => {
      const rem = getRemainingSeconds();
      timerDisplay.textContent = formatTime(rem);
      if (rem <= 60) {
        timerBox.classList.add("warning");
      }
      if (rem <= 0) {
        finishQuiz(false);
      }
    };
    tick();
    timerId = setInterval(tick, 1000);
  }

  function beginActiveQuiz() {
    isQuizActive = true;
    quizScreen.classList.add("quiz-locked");
    timerBox.classList.remove("warning");
    updateCheatBanner();

    explanationsList.hidden = true;
    toggleExplanationsBtn.setAttribute("aria-expanded", "false");
    toggleExplanationsBtn.textContent = "הצג הסברים לתשובות הנכונות ▾";

    showScreen(quizScreen);
    renderQuestion();
    startTimerLoop();

    if (socket && userProfile) {
      socket.emit("user:join", {
        firstName: userProfile.firstName,
        lastName: userProfile.lastName,
        age: userProfile.age,
        aiEstimatedAge: userProfile.aiEstimatedAge,
        photoDataUrl,
        faceVerified,
        deviceId,
        yeshivaClass: isYeshivaMode && yeshivaClassSelect ? yeshivaClassSelect.value : null,
        entryPin: entryPinInput ? entryPinInput.value.trim() : ""
      });
    }
  }

  function recordCurrentQuestionTime() {
    if (!questionEnteredAt || !questions[currentIndex]) return;
    const spent = Math.max(0, Math.round((Date.now() - questionEnteredAt) / 1000));
    questionTimes[currentIndex] = (questionTimes[currentIndex] || 0) + spent;
    questionEnteredAt = Date.now();
  }

  function startQuiz() {
    stopCamera();
    questions = pickDynamicQuestions();
    currentIndex = 0;
    answers = new Array(questions.length).fill(null);
    questionTimes = new Array(questions.length).fill(0);
    questionEnteredAt = Date.now();
    endTime = Date.now() + TOTAL_TIME_SECONDS * 1000;
    violations = 0;
    isQuizActive = true;
    saveSession();
    beginActiveQuiz();
  }

  function restoreSessionIfActive() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (!data || !Array.isArray(data.questions) || !data.endTime) {
        clearSession();
        return;
      }
      questions = data.questions;
      answers = Array.isArray(data.answers) ? data.answers : new Array(questions.length).fill(null);
      currentIndex = Number.isInteger(data.currentIndex) ? data.currentIndex : 0;
      endTime = data.endTime;
      violations = Number.isInteger(data.violations) ? data.violations : 0;
      userProfile = data.userProfile || null;

      if (getRemainingSeconds() <= 0 || violations >= MAX_VIOLATIONS) {
        finishQuiz(violations >= MAX_VIOLATIONS);
      } else {
        beginActiveQuiz();
      }
    } catch (_) {
      clearSession();
    }
  }

  function renderNavDots() {
    navDots.innerHTML = "";
    questions.forEach((_, idx) => {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "nav-dot";
      if (idx === currentIndex) dot.classList.add("current");
      else if (answers[idx] !== null) dot.classList.add("answered");
      dot.textContent = String(idx + 1);
      dot.setAttribute("aria-label", `שאלה ${idx + 1}`);
      // Strict one-way flow: lock navigation dots so users cannot jump back
      dot.disabled = true;
      navDots.appendChild(dot);
    });
  }

  function triggerBodyAnimation() {
    questionBody.classList.remove("animating");
    void questionBody.offsetWidth;
    questionBody.classList.add("animating");
  }

  function renderQuestion() {
    const q = questions[currentIndex];
    const total = questions.length;
    const pct = Math.round(((currentIndex + 1) / total) * 100);

    questionCounter.textContent = `שאלה ${currentIndex + 1} מתוך ${total}`;
    categoryBadge.textContent = q.category;
    progressFill.style.width = `${pct}%`;
    progressTrack.setAttribute("aria-valuenow", String(pct));

    questionPrompt.textContent = q.prompt;
    questionVisual.innerHTML = q.visual;

    optionsGrid.innerHTML = "";
    q.options.forEach((optHtml, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "option-btn";
      if (answers[currentIndex] === idx) {
        btn.classList.add("selected");
      }
      btn.setAttribute("role", "radio");
      btn.setAttribute("aria-checked", answers[currentIndex] === idx ? "true" : "false");
      btn.innerHTML = `<span class="option-tag"><span class="key-badge">[${idx + 1}]</span>אפשרות ${idx + 1} (${OPTION_LETTERS[idx]})</span>${optHtml}`;
      btn.addEventListener("click", () => {
        selectAndAdvance(idx);
      });
      optionsGrid.appendChild(btn);
    });

    prevBtn.hidden = true;
    prevBtn.disabled = true;
    nextBtn.hidden = true;
    nextBtn.disabled = true;
    const isLast = currentIndex === total - 1;
    finishBtn.hidden = !isLast;

    renderNavDots();
    triggerBodyAnimation();

    if (socket && isQuizActive) {
      const answeredCount = answers.filter((a) => a !== null).length;
      const skippedCount = Math.max(0, currentIndex - answeredCount);
      const liveScore = answers.reduce((acc, a, i) => (a !== null && questions[i] && a === questions[i].correct ? acc + 1 : acc), 0);
      socket.emit("user:progress", {
        progress: `שאלה ${currentIndex + 1} מתוך ${total}`,
        status: "במבחן",
        remainingSeconds: getRemainingSeconds(),
        answeredCount,
        skippedCount,
        liveScore
      });
    }
  }

  function normalCdf(z) {
    const t = 1 / (1 + 0.2316419 * Math.abs(z));
    const d = 0.3989423 * Math.exp((-z * z) / 2);
    const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
    return z > 0 ? 1 - p : p;
  }

  function calculateNormalizedIq(correctCount, total, remainingSeconds) {
    const effectiveAge = userProfile ? userProfile.effectiveAge : 25;
    const bracket = getAgeBracket(effectiveAge);
    const difficultyAdj = isYeshivaMode ? -0.075 : 0; // Account for harder /yeshiva Mensa-style pool
    const expectedMean = total * (bracket.meanRatio + difficultyAdj);
    const expectedSd = Math.max(1, total * 0.16);
    const accuracyZ = (correctCount - expectedMean) / expectedSd;

    const accuracy = correctCount / total;
    const speedRatio = Math.max(0, remainingSeconds) / TOTAL_TIME_SECONDS;
    const speedZ = accuracy >= 0.5 ? speedRatio * 0.45 : 0;

    const totalZ = accuracyZ + speedZ;
    const rawIq = Math.round(100 + totalZ * 15);
    const iq = Math.min(145, Math.max(70, rawIq));
    const percentile = Math.min(99, Math.max(1, Math.round(normalCdf((iq - 100) / 15) * 100)));

    return { iq, percentile, bracketLabel: bracket.label };
  }

  function getIqLevelLabel(iq) {
    if (iq >= 130) return "מחונן / גבוה מאוד";
    if (iq >= 120) return "מעולה (מעל הממוצע הגבוה)";
    if (iq >= 110) return "טוב מאוד (מעל הממוצע)";
    if (iq >= 90) return "ממוצע";
    return "מתחת לממוצע — מומלץ לתרגל עוד";
  }

  function renderCategorySvgChart(catStats) {
    const entries = Object.entries(catStats);
    const width = 560;
    const height = 180;
    const barW = 58;
    const gap = 64;
    const startX = 70;
    const baseY = 135;
    const maxH = 95;

    let bars = "";
    entries.forEach(([name, stat], i) => {
      const pct = Math.round((stat.correct / stat.total) * 100);
      const barH = Math.max(4, Math.round((pct / 100) * maxH));
      const x = startX + i * (barW + gap);
      const y = baseY - barH;
      const shortName = name.split(" ")[0];

      bars += `
        <rect x="${x}" y="${y}" width="${barW}" height="${barH}" rx="8" fill="var(--primary)" opacity="0.9"/>
        <text x="${x + barW / 2}" y="${y - 8}" text-anchor="middle" font-size="13" font-weight="800" fill="var(--text)">${pct}%</text>
        <text x="${x + barW / 2}" y="${baseY + 22}" text-anchor="middle" font-size="12" font-weight="600" fill="var(--text-muted)">${shortName}</text>
      `;
    });

    categoryChart.innerHTML = `
      <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="גרף אחוזי הצלחה לפי קטגוריה">
        <line x1="30" y1="${baseY}" x2="${width - 30}" y2="${baseY}" stroke="var(--border)" stroke-width="2"/>
        ${bars}
      </svg>
    `;
  }

  function renderExplanations() {
    explanationsList.innerHTML = "";
    questions.forEach((q, idx) => {
      const userAns = answers[idx];
      const isCorrect = userAns === q.correct;
      const userText = userAns !== null ? `אפשרות ${OPTION_LETTERS[userAns]}` : "לא נענתה";
      const correctText = `אפשרות ${OPTION_LETTERS[q.correct]}`;

      const card = document.createElement("div");
      card.className = `exp-card ${isCorrect ? "is-correct" : "is-wrong"}`;
      card.innerHTML = `
        <div class="exp-header">
          <span>שאלה ${idx + 1}: ${q.prompt}</span>
          <span class="exp-status ${isCorrect ? "ok" : "bad"}">${isCorrect ? "נכון ✓" : "שגוי ✕"}</span>
        </div>
        <p class="exp-text">
          התשובה שלך: <strong>${userText}</strong> | התשובה הנכונה: <strong>${correctText}</strong>
        </p>
        <p class="exp-text">${q.explanation}</p>
      `;
      explanationsList.appendChild(card);
    });
  }

  function finishQuiz(autoSubmittedByCheat = false) {
    isQuizActive = false;
    quizScreen.classList.remove("quiz-locked");
    clearInterval(timerId);
    const remainingSeconds = getRemainingSeconds();
    clearSession();

    const total = questions.length;
    let correctCount = 0;
    const catStats = {};

    questions.forEach((q, idx) => {
      if (!catStats[q.category]) {
        catStats[q.category] = { correct: 0, total: 0 };
      }
      catStats[q.category].total += 1;
      if (answers[idx] === q.correct) {
        correctCount += 1;
        catStats[q.category].correct += 1;
      }
    });

    const elapsed = TOTAL_TIME_SECONDS - remainingSeconds;
    const { iq, percentile, bracketLabel } = calculateNormalizedIq(correctCount, total, remainingSeconds);
    const fullName = userProfile ? `${userProfile.firstName} ${userProfile.lastName}` : "נבחן";

    iqScoreValue.textContent = String(iq);
    iqLevelText.textContent = autoSubmittedByCheat
      ? `${fullName} • ${getIqLevelLabel(iq)} (הוגש אוטומטית עקב מעבר חלונות)`
      : `${fullName} • ${getIqLevelLabel(iq)}`;
    correctCountText.textContent = `${correctCount} מתוך ${total} תשובות נכונות`;
    timeTakenText.textContent = `זמן ביצוע: ${formatTime(elapsed)}`;
    percentileText.textContent = `אחוזון משוער: ${percentile}% (נורמת ${bracketLabel})`;

    renderCategorySvgChart(catStats);

    categoryResults.innerHTML = "";
    Object.entries(catStats).forEach(([catName, stat]) => {
      const pct = Math.round((stat.correct / stat.total) * 100);
      const row = document.createElement("div");
      row.className = "cat-row";
      row.innerHTML = `
        <div class="cat-row-top">
          <span>${catName}</span>
          <span>${stat.correct}/${stat.total} (${pct}%)</span>
        </div>
        <div class="cat-bar-track">
          <div class="cat-bar-fill" style="width: ${pct}%"></div>
        </div>
      `;
      categoryResults.appendChild(row);
    });

    renderExplanations();
    showScreen(resultsScreen);

    if (socket) {
      const review = questions.map((q, idx) => ({
        num: idx + 1,
        category: q.category,
        correct: answers[idx] === q.correct,
        chosen: answers[idx] !== null ? OPTION_LETTERS[answers[idx]] : "—",
        expected: OPTION_LETTERS[q.correct],
        seconds: questionTimes[idx] || 0
      }));
      socket.emit("user:progress", {
        progress: `סיים (${iq} IQ)`,
        status: "הושלם",
        finished: true,
        iq,
        duration: formatTime(elapsed),
        review
      });
    }

    lastResultMeta = {
      fullName,
      iq,
      dateStr: new Date().toLocaleDateString("he-IL")
    };
  }

  toggleExplanationsBtn.addEventListener("click", () => {
    const isHidden = explanationsList.hidden;
    explanationsList.hidden = !isHidden;
    toggleExplanationsBtn.setAttribute("aria-expanded", String(isHidden));
    toggleExplanationsBtn.textContent = isHidden
      ? "הסתר הסברים לתשובות ▴"
      : "הצג הסברים לתשובות הנכונות ▾";
  });

  profileForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const firstName = firstNameInput.value.trim();
    const lastName = lastNameInput.value.trim();
    const ageVal = parseInt(userAgeInput.value, 10);

    if (isYeshivaMode && (Number.isNaN(ageVal) || ageVal < 13 || ageVal > 20)) {
      formError.textContent = "שגיאת גיל: דף הישיבה מיועד לגילאי 13 עד 20 בלבד.";
      formError.hidden = false;
      return;
    }
    if (!firstName || !lastName || Number.isNaN(ageVal) || ageVal < 6 || ageVal > 120 || !faceVerified) {
      formError.textContent = "נא למלא שם פרטי, שם משפחה, גיל (6–120) ולהשלים סריקת פנים מאומתת.";
      formError.hidden = false;
      return;
    }

    formError.hidden = true;
    try {
      localStorage.setItem("iq_saved_name", JSON.stringify({ firstName, lastName }));
    } catch (_) {}
    // Always use declared age for fair IQ calibration (avoids AI bias from sidelocks/beards)
    const effectiveAge = ageVal;
    userProfile = {
      firstName,
      lastName,
      age: ageVal,
      aiEstimatedAge,
      effectiveAge
    };
    startQuiz();
  });
  prevBtn.addEventListener("click", () => {
    if (currentIndex > 0) {
      currentIndex -= 1;
      saveSession();
      renderQuestion();
    }
  });
  nextBtn.addEventListener("click", () => {
    if (currentIndex < questions.length - 1) {
      currentIndex += 1;
      saveSession();
      renderQuestion();
    }
  });
  downloadCertBtn.addEventListener("click", () => {
    if (!lastResultMeta) return;
    const c = document.createElement("canvas");
    c.width = 900;
    c.height = 560;
    const ctx = c.getContext("2d");

    ctx.fillStyle = "#f4f6fb";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = "#3b66f5";
    ctx.lineWidth = 10;
    ctx.strokeRect(24, 24, c.width - 48, c.height - 48);

    ctx.direction = "rtl";
    ctx.textAlign = "center";
    ctx.fillStyle = "#151b26";
    ctx.font = "bold 42px Heebo, Arial, sans-serif";
    ctx.fillText("תעודת סיום — מבחן IQ", c.width / 2, 130);

    ctx.font = "26px Heebo, Arial, sans-serif";
    ctx.fillStyle = "#5a6578";
    ctx.fillText("תעודה זו מוענקת ל:", c.width / 2, 200);

    ctx.font = "bold 48px Heebo, Arial, sans-serif";
    ctx.fillStyle = "#3b66f5";
    ctx.fillText(lastResultMeta.fullName, c.width / 2, 270);

    ctx.font = "bold 36px Heebo, Arial, sans-serif";
    ctx.fillStyle = "#10b981";
    ctx.fillText(`ציון IQ משוער: ${lastResultMeta.iq}`, c.width / 2, 355);

    ctx.font = "22px Heebo, Arial, sans-serif";
    ctx.fillStyle = "#5a6578";
    ctx.fillText(`תאריך: ${lastResultMeta.dateStr}`, c.width / 2, 435);

    const a = document.createElement("a");
    a.href = c.toDataURL("image/png");
    a.download = "iq_certificate.png";
    a.click();
  });

  finishBtn.addEventListener("click", () => {
    recordCurrentQuestionTime();
    finishQuiz(false);
  });
  restartBtn.addEventListener("click", startQuiz);

  exitQuizBtn.addEventListener("click", () => {
    exitModal.hidden = false;
  });

  cancelExitBtn.addEventListener("click", () => {
    exitModal.hidden = true;
  });

  if (resumeAfterTabBtn) {
    resumeAfterTabBtn.addEventListener("click", () => {
      tabWarningModal.hidden = true;
    });
  }
  if (submitAfterTabBtn) {
    submitAfterTabBtn.addEventListener("click", () => {
      tabWarningModal.hidden = true;
      finishQuiz(false);
    });
  }

  confirmExitBtn.addEventListener("click", () => {
    isQuizActive = false;
    clearInterval(timerId);
    clearSession();
    if (socket) {
      socket.emit("user:leave");
    }
    quizScreen.classList.remove("quiz-locked");
    exitModal.hidden = true;
    showScreen(startScreen);
  });

  restoreSessionIfActive();
})();
