require("dotenv").config();
const path = require("path");
const fs = require("fs");
const http = require("http");
const crypto = require("crypto");
const express = require("express");
const { Server } = require("socket.io");

const app = express();
app.set("trust proxy", 1);
const server = http.createServer(app);
const io = new Server(server, {
  maxHttpBufferSize: 256 * 1024
});

const PORT = parseInt(process.env.PORT || "8080", 10);
const STALE_SESSION_MS = 30 * 60 * 1000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin1234";
const ADMIN_DEVICE_TOKEN = process.env.ADMIN_DEVICE_TOKEN || crypto.randomBytes(24).toString("hex");
const DEVICE_COOKIE_NAME = "iq_admin_device";
const TEST_WINDOW_MS = 72 * 60 * 60 * 1000; // 72 hours (3 days)
const MAX_TESTS_PER_WINDOW = 2;
const RATE_LIMIT_FILE = path.join(__dirname, "rate-limits.json");
const LEADERBOARD_FILE = path.join(__dirname, "yeshiva-leaderboard.json");
const FEEDBACK_FILE = path.join(__dirname, "feedback.json");
const NAME_LIMITS_FILE = path.join(__dirname, "name-limits.json");
const MAX_ATTEMPTS_PER_NAME = 5;
const BAN_DURATION_MS = 15 * 60 * 1000;

let nameAttempts = {}; // normalized fullName -> count
try {
  if (fs.existsSync(NAME_LIMITS_FILE)) {
    nameAttempts = JSON.parse(fs.readFileSync(NAME_LIMITS_FILE, "utf8")) || {};
  }
} catch (_) {
  nameAttempts = {};
}

function saveNameAttempts() {
  try {
    fs.writeFileSync(NAME_LIMITS_FILE, JSON.stringify(nameAttempts, null, 2), "utf8");
  } catch (_) {}
}

function normalizeNameKey(first, last) {
  return `${first} ${last}`.replace(/\s+/g, " ").trim().toLowerCase();
}

let feedbacks = [];
try {
  if (fs.existsSync(FEEDBACK_FILE)) {
    feedbacks = JSON.parse(fs.readFileSync(FEEDBACK_FILE, "utf8")) || [];
  }
} catch (_) {
  feedbacks = [];
}

function saveFeedbacks() {
  try {
    fs.writeFileSync(FEEDBACK_FILE, JSON.stringify(feedbacks, null, 2), "utf8");
  } catch (_) {}
}

let yeshivaRecords = []; // Persistent [{ fullName, grade, iq, tests, updatedAt }]
try {
  if (fs.existsSync(LEADERBOARD_FILE)) {
    yeshivaRecords = JSON.parse(fs.readFileSync(LEADERBOARD_FILE, "utf8")) || [];
  }
} catch (_) {
  yeshivaRecords = [];
}

function saveLeaderboard() {
  try {
    fs.writeFileSync(LEADERBOARD_FILE, JSON.stringify(yeshivaRecords, null, 2), "utf8");
  } catch (_) {}
}

function buildPublicClassLeaderboard() {
  const grades = ["ט'", "י'", "יא'", "יב'"];
  return grades.map((g) => {
    const students = yeshivaRecords
      .filter((r) => r.grade === g)
      .sort((a, b) => (b.iq || 0) - (a.iq || 0));
    const avgIq = students.length ? Math.round(students.reduce((acc, s) => acc + s.iq, 0) / students.length) : null;
    const topIq = students.length ? students[0].iq : null;
    return { grade: g, count: students.length, avgIq, topIq, students };
  });
}

function recordYeshivaScore(fullName, grade, iq) {
  if (!fullName || !grade || !Number.isFinite(iq)) return;
  const existing = yeshivaRecords.find((r) => r.fullName === fullName && r.grade === grade);
  if (existing) {
    existing.iq = iq;
    existing.tests = (existing.tests || 1) + 1;
    existing.updatedAt = Date.now();
  } else {
    yeshivaRecords.push({ fullName, grade, iq, tests: 1, updatedAt: Date.now() });
  }
  saveLeaderboard();
  io.emit("yeshiva:leaderboard", buildPublicClassLeaderboard());
}

let testRateLimits = {};
try {
  if (fs.existsSync(RATE_LIMIT_FILE)) {
    testRateLimits = JSON.parse(fs.readFileSync(RATE_LIMIT_FILE, "utf8")) || {};
  }
} catch (_) {
  testRateLimits = {};
}

function saveTestRateLimits() {
  try {
    fs.writeFileSync(RATE_LIMIT_FILE, JSON.stringify(testRateLimits, null, 2), "utf8");
  } catch (_) {
    // Ignore write errors
  }
}

function checkTestLimit(key) {
  const now = Date.now();
  const list = (testRateLimits[key] || []).filter((ts) => now - ts < TEST_WINDOW_MS);
  testRateLimits[key] = list;
  if (list.length >= MAX_TESTS_PER_WINDOW) {
    const oldest = Math.min(...list);
    return { allowed: false, unlockAt: oldest + TEST_WINDOW_MS, count: list.length };
  }
  return { allowed: true, unlockAt: null, count: list.length };
}

function recordTestStart(key) {
  const now = Date.now();
  const list = (testRateLimits[key] || []).filter((ts) => now - ts < TEST_WINDOW_MS);
  list.push(now);
  testRateLimits[key] = list;
  saveTestRateLimits();
}

function signDeviceToken(token) {
  return crypto.createHmac("sha256", ADMIN_PASSWORD).update(token).digest("hex");
}

function parseCookies(cookieHeader) {
  const out = {};
  if (typeof cookieHeader !== "string") return out;
  cookieHeader.split(";").forEach((part) => {
    const idx = part.indexOf("=");
    if (idx > 0) {
      out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
    }
  });
  return out;
}

function hasValidDeviceCookie(cookieHeader) {
  const cookies = parseCookies(cookieHeader);
  const val = cookies[DEVICE_COOKIE_NAME];
  if (!val) return false;
  const expected = signDeviceToken(ADMIN_DEVICE_TOKEN);
  const a = Buffer.from(val);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// In-memory state (photos stay in RAM only, auto-deleted on disconnect)
const liveUsers = new Map();
const finishedResults = []; // No photos stored here
const bannedIps = new Map(); // ip -> expiresAt
const honeypotHits = new Map(); // ip -> count
const securityLog = []; // Silent honeypot/security events (max 50)
let kickedBannedCount = 0;
let globalPaused = false;
let registrationLocked = false;
let yeshivaGenderCheck = true;
let currentPin = null; // Disabled — no entry PIN required
const deviceRegistry = new Map(); // deviceId -> Set of full names
const sessionHistory = []; // In-memory summaries of previous rounds
let currentRoundNumber = 1;

// Simple in-memory rate limiter
const rateBuckets = new Map();
function rateLimit(maxReqs, windowMs) {
  return (req, res, next) => {
    const ip = req.ip || req.socket.remoteAddress || "unknown";
    const now = Date.now();
    let bucket = rateBuckets.get(ip);
    if (!bucket || now > bucket.resetAt) {
      bucket = { count: 0, resetAt: now + windowMs };
      rateBuckets.set(ip, bucket);
    }
    bucket.count += 1;
    if (bucket.count > maxReqs) {
      return res.status(429).json({ error: "יותר מדי בקשות, נסה שוב בעוד רגע." });
    }
    next();
  };
}

function isLoopbackIp(ip) {
  if (!ip) return false;
  return ip === "127.0.0.1" || ip === "::1" || ip === "::ffff:127.0.0.1";
}

function getAllowedAdminIps() {
  const raw = process.env.ADMIN_ALLOWED_IP || "";
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function isAllowedAdminIp(ip) {
  if (isLoopbackIp(ip)) return true;
  const allowList = getAllowedAdminIps();
  return allowList.includes(ip);
}

function isBanned(ip) {
  const exp = bannedIps.get(ip);
  if (!exp) return false;
  if (Date.now() > exp) {
    bannedIps.delete(ip);
    return false;
  }
  return true;
}

function requireLocalhost(req, res, next) {
  const ip = req.ip || req.socket.remoteAddress || "";
  if (!isAllowedAdminIp(ip)) {
    logHoneypotHit(req, "/admin (unauthorized IP -> decoy)");
    return res.redirect("/admin-panel");
  }
  if (!isLoopbackIp(ip) && !hasValidDeviceCookie(req.headers.cookie)) {
    logHoneypotHit(req, "/admin (unpaired device -> decoy)");
    return res.redirect("/admin-panel");
  }
  next();
}

const FAKE_NAMES_BLOCKLIST = new Set([
  "בדיקה", "טסט", "פלוני", "אלמוני", "אנונימי", "מלך", "גבר", "אחי", "סתם",
  "test", "fake", "asd", "asdf", "qwerty", "admin", "none", "user"
]);

function isValidRealNamePart(part) {
  if (typeof part !== "string") return false;
  const s = part.trim();
  if (s.length < 2) return false;
  if (!/^[א-תa-zA-Z\s'׳"״\-]+$/.test(s)) return false;
  if (/(.)\1{3,}/.test(s)) return false;
  if (FAKE_NAMES_BLOCKLIST.has(s.toLowerCase())) return false;
  return true;
}

function sanitizeText(str, maxLen = 60) {
  if (typeof str !== "string") return "";
  return str
    .replace(/[<>&"'`]/g, "")
    .trim()
    .slice(0, maxLen);
}

function sanitizePhoto(dataUrl) {
  if (typeof dataUrl !== "string") return null;
  if (dataUrl.length > 180000) return null;
  if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(dataUrl)) {
    return null;
  }
  return dataUrl;
}

app.use(express.json({ limit: "256kb" }));
app.use(rateLimit(180, 60 * 1000));

// Basic security headers + CSP
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  next();
});

// Automated Runtime Security Monitor (SQLi / NoSQLi / Traversal / XSS)
const SUSPICIOUS_RE = /(\.\.\/|\.\.\\|<script|javascript:|onerror=|union\s+select|drop\s+table|\$ne\b|\$gt\b|\$where\b)/i;
app.use((req, res, next) => {
  const ip = req.ip || req.socket.remoteAddress || "unknown";
  if (isBanned(ip) && !isLoopbackIp(ip)) {
    return res.status(403).send("403 Forbidden");
  }
  const sample = `${req.originalUrl || ""} ${JSON.stringify(req.body || {})}`;
  if (SUSPICIOUS_RE.test(sample)) {
    const entry = {
      time: new Date().toLocaleTimeString("he-IL"),
      ip,
      route: req.path,
      method: req.method,
      ua: sanitizeText(String(req.headers["user-agent"] || ""), 80),
      reason: "זוהה דפוס תקיפה חשוד (XSS/SQLi/Traversal)"
    };
    securityLog.unshift(entry);
    if (securityLog.length > 50) securityLog.pop();
    if (!isLoopbackIp(ip)) {
      bannedIps.set(ip, Date.now() + BAN_DURATION_MS);
      kickedBannedCount += 1;
    }
    adminNs.emit("admin:securityAlert", entry);
    return res.status(403).send("403 Forbidden");
  }
  next();
});

// Safe, isolated Honeypot decoy endpoints (100% static fake data, zero real data access)
function logHoneypotHit(req, routeName) {
  const ip = req.socket.remoteAddress || req.ip || "unknown";
  const count = (honeypotHits.get(ip) || 0) + 1;
  honeypotHits.set(ip, count);

  const entry = {
    time: new Date().toLocaleTimeString("he-IL"),
    ip,
    route: routeName,
    method: req.method,
    ua: sanitizeText(String(req.headers["user-agent"] || ""), 80),
    hits: count
  };
  securityLog.unshift(entry);
  if (securityLog.length > 50) securityLog.pop();

  if (count >= 3 && !isLoopbackIp(ip)) {
    bannedIps.set(ip, Date.now() + BAN_DURATION_MS);
    kickedBannedCount += 1;
    entry.autoBanned = true;
  }
  adminNs.emit("admin:securityAlert", entry);
}

app.all(["/admin-panel", "/wp-admin"], (req, res) => {
  logHoneypotHit(req, req.path);
  res
    .status(200)
    .type("html")
    .send(
      `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>Admin Login</title></head>
       <body style="font-family:sans-serif;max-width:360px;margin:80px auto;">
         <h2>Administrator Login</h2>
         <form method="POST"><input name="user" placeholder="Username" style="width:100%;margin:6px 0;padding:8px;"><br>
         <input name="pass" type="password" placeholder="Password" style="width:100%;margin:6px 0;padding:8px;"><br>
         <button type="submit" style="padding:8px 16px;">Sign in</button></form>
         ${req.method === "POST" ? '<p style="color:#c00;">Invalid credentials. Attempt logged.</p>' : ""}
       </body></html>`
    );
});

app.get("/config.bak", (req, res) => {
  logHoneypotHit(req, "/config.bak");
  res.status(200).type("text/plain").send("DB_HOST=10.0.0.1\nDB_USER=dummy_readonly\nDB_PASS=FAKE_DECOY_NOT_REAL\n");
});

app.get("/api/v1/export-all", (req, res) => {
  logHoneypotHit(req, "/api/v1/export-all");
  res.status(200).json({
    status: "ok",
    total: 2,
    records: [
      { id: 0, name: "Sample User A", score: 100 },
      { id: 1, name: "Sample User B", score: 100 }
    ]
  });
});

// Additional Honeypot decoy endpoints (CRITICAL alert in /admin, fake data only)
app.all(["/api/admin-dump", "/api/answers", "/api/bypass"], (req, res) => {
  logHoneypotHit(req, req.path);
  res.status(200).json({ status: "ok", decoy: true, data: [] });
});

// Scheduled 30-minute Security & AI Heuristic Audit endpoint
const auditReports = [];
app.get("/api/cron/security-audit", (req, res) => {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers["authorization"] || "";
  if (cronSecret && authHeader !== `Bearer ${cronSecret}` && !isAllowedAdminIp(req.ip || "")) {
    return res.status(401).json({ ok: false, error: "Unauthorized" });
  }
  const t0 = Date.now();
  const anomalies = [];
  for (const u of liveUsers.values()) {
    if ((u.violationsCount || 0) >= 2) {
      anomalies.push({ user: `${u.firstName} ${u.lastName}`, reason: `ריבוי חריגות (${u.violationsCount})` });
    }
    if (u.duplicateAlert) {
      anomalies.push({ user: `${u.firstName} ${u.lastName}`, reason: "רישום כפול מאותו דפדפן" });
    }
  }
  const report = {
    id: "aud_" + Date.now().toString(36),
    at: new Date().toLocaleString("he-IL"),
    latencyMs: Date.now() - t0,
    activeUsers: liveUsers.size,
    finishedCount: finishedResults.length,
    securityEvents: securityLog.length,
    honeypotHits: securityLog.filter((e) => /admin-panel|wp-admin|config\.bak|export-all|admin-dump|answers|bypass/i.test(e.route || "")).length,
    anomalies,
    status: anomalies.length > 0 ? "אזהרות זוהו" : "תקין"
  };
  auditReports.unshift(report);
  if (auditReports.length > 30) auditReports.pop();
  adminNs.emit("admin:auditReport", report);
  res.status(200).json({ ok: true, report, recent: auditReports.slice(0, 10) });
});

// One-time device pairing route (sets signed HttpOnly, SameSite=Strict cookie)
app.get("/admin-pair", (req, res) => {
  const ip = req.ip || req.socket.remoteAddress || "";
  if (!isAllowedAdminIp(ip) || req.query.token !== ADMIN_DEVICE_TOKEN) {
    logHoneypotHit(req, "/admin-pair (invalid token/IP)");
    return res.redirect("/admin-panel");
  }
  const sig = signDeviceToken(ADMIN_DEVICE_TOKEN);
  const secureFlag = req.secure ? "; Secure" : "";
  res.setHeader(
    "Set-Cookie",
    `${DEVICE_COOKIE_NAME}=${encodeURIComponent(sig)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${60 * 60 * 24 * 30}${secureFlag}`
  );
  res.redirect("/admin");
});

app.get("/api/admin-activate", (req, res) => {
  const key = typeof req.query.key === "string" ? req.query.key : "";
  const validKey = process.env.ADMIN_SECRET_KEY || process.env.ADMIN_DEVICE_TOKEN || ADMIN_PASSWORD;
  if (!key || key !== validKey) {
    return res.status(403).json({ ok: false });
  }
  const sig = signDeviceToken(ADMIN_DEVICE_TOKEN);
  const secureFlag = req.secure ? "; Secure" : "";
  res.setHeader(
    "Set-Cookie",
    `${DEVICE_COOKIE_NAME}=${encodeURIComponent(sig)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${60 * 60 * 24 * 365}${secureFlag}`
  );
  res.json({ ok: true });
});

app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok" });
});

app.get("/api/admin/data", requireLocalhost, (req, res) => {
  res.json(buildAdminSnapshot());
});

app.get("/api/admin/backup", requireLocalhost, (req, res) => {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Content-Disposition", "attachment; filename=iq_full_backup.json");
  res.json({
    exportedAt: new Date().toISOString(),
    users: Array.from(liveUsers.values()),
    finishedResults,
    yeshivaRecords,
    feedbacks,
    securityLog,
    sessionHistory
  });
});

app.get("/api/yeshiva/leaderboard", (req, res) => {
  res.json(buildPublicClassLeaderboard());
});

app.get("/api/owner-profile", (req, res) => {
  const clientIp = req.ip || req.socket.remoteAddress || "";
  if (isAllowedAdminIp(clientIp)) {
    return res.json({
      isOwner: true,
      firstName: "חיים מרדכי",
      lastName: "פישרמן",
      age: 16
    });
  }
  res.json({ isOwner: false });
});

function renderLockPageHtml(unlockAt, showLeaderboard = false) {
  const boardSection = showLeaderboard
    ? `<div style="margin:12px auto;max-width:680px;width:100%;">
        <button id="toggleLockBoard" style="padding:10px 18px;border-radius:10px;border:1px solid #3b66f5;background:rgba(59,102,245,0.18);color:#fff;font-family:inherit;font-size:1rem;font-weight:700;cursor:pointer;">🏆 הצג דירוג הכיתות</button>
        <div id="lockBoardBody" style="display:none;margin-top:12px;background:#131c31;border:1px solid #273552;border-radius:14px;padding:14px;text-align:right;max-height:240px;overflow-y:auto;"></div>
      </div>`
    : "";
  const boardScript = showLeaderboard
    ? `const tb = document.getElementById("toggleLockBoard");
       const bb = document.getElementById("lockBoardBody");
       if (tb && bb) {
         tb.addEventListener("click", async () => {
           const open = bb.style.display === "block";
           bb.style.display = open ? "none" : "block";
           if (!open) {
             try {
               const r = await fetch("/api/yeshiva/leaderboard");
               const data = await r.json();
               bb.innerHTML = data.map(c => "<div style='margin-bottom:10px;'><strong>כיתה " + c.grade + " — ממוצע: " + (c.avgIq ?? "—") + " (" + c.count + " נבחנים)</strong>" + (c.students || []).map((s,i) => "<div style='font-size:0.88rem;color:#cbd5e1;'>#" + (i+1) + " " + s.fullName + " — " + s.iq + " IQ</div>").join("") + "</div>").join("");
             } catch (_) { bb.textContent = "שגיאה בטעינת הדירוג"; }
           }
         });
       }`
    : "";
  return `<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>אתר מבחני IQ — המתנה</title>
  <link href="https://fonts.googleapis.com/css2?family=Heebo:wght@500;700;800;900&display=swap" rel="stylesheet" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: "Heebo", system-ui, sans-serif;
      background: #0b1120;
      color: #f8fafc;
      min-height: 100vh;
      min-height: 100dvh;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      text-align: center;
      padding: 16px;
    }
    header { font-size: 1rem; font-weight: 700; color: #94a3b8; padding: 8px 0; }
    .timer-zone {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: clamp(2.4rem, 9vw, 6.2rem);
      font-weight: 900;
      font-variant-numeric: tabular-nums;
      color: #60a5fa;
      letter-spacing: 0.04em;
    }
    .msg-zone {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 12px;
      padding: 0 16px;
    }
    .msg-zone h1 {
      font-size: clamp(1.7rem, 4.5vw, 3.2rem);
      font-weight: 900;
      line-height: 1.25;
      color: #f1f5f9;
    }
    .msg-zone p {
      font-size: clamp(1rem, 2.2vw, 1.4rem);
      color: #94a3b8;
      font-weight: 600;
    }
    footer { font-size: 0.88rem; color: #64748b; padding: 10px 0; }
  </style>
</head>
<body>
  <header>אתר מבחני IQ</header>
  <div id="bigTimer" class="timer-zone">00 : 00 : 00 : 00</div>
  <div class="msg-zone">
    <h1>חכה עוד...</h1>
    <p>צריך לחכות עד שהזמן יסתיים — ורק אז יהיה אפשר להיכנס למבחני IQ</p>
    ${boardSection}
  </div>
  <footer style="width:100%;padding:18px 20px;border-radius:16px;background:linear-gradient(135deg,rgba(15,23,42,0.96),rgba(30,58,138,0.92));border:1px solid rgba(96,165,250,0.45);box-shadow:0 8px 28px rgba(59,130,246,0.22);color:#f8fafc;text-align:center;font-size:clamp(1rem,2.2vw,1.25rem);font-weight:800;">© נוצר על ידי חיים מרדכי פישרמן. כל הזכויות שמורות.</footer>
  <script>
    (function () {
      const unlockAt = ${Number(unlockAt)};
      const el = document.getElementById("bigTimer");
      function tick() {
        const diff = Math.max(0, Math.floor((unlockAt - Date.now()) / 1000));
        const d = Math.floor(diff / 86400);
        const h = Math.floor((diff % 86400) / 3600);
        const m = Math.floor((diff % 3600) / 60);
        const s = diff % 60;
        const p = (n) => String(n).padStart(2, "0");
        el.textContent = p(d) + " : " + p(h) + " : " + p(m) + " : " + p(s);
        if (diff <= 0) location.reload();
      }
      tick();
      setInterval(tick, 1000);
      ${boardScript}
    })();
  </script>
</body>
</html>`;
}

app.get(["/", "/yeshiva"], (req, res) => {
  const clientIp = req.ip || req.socket.remoteAddress || "unknown";
  if (!isAllowedAdminIp(clientIp)) {
    const status = checkTestLimit(`ip:${clientIp}`);
    if (!status.allowed) {
      return res.status(429).type("html").send(renderLockPageHtml(status.unlockAt, req.path === "/yeshiva"));
    }
  }
  res.sendFile(path.join(__dirname, "index.html"));
});

app.get("/admin", (req, res) => {
  res.sendFile(path.join(__dirname, "admin.html"));
});

app.post("/api/admin/login", requireLocalhost, rateLimit(20, 60 * 1000), (req, res) => {
  const pwd = typeof req.body?.password === "string" ? req.body.password : "";
  if (pwd !== ADMIN_PASSWORD) {
    return res.status(401).json({ ok: false, error: "סיסמה שגויה" });
  }
  res.json({ ok: true });
});

app.post("/api/check-rate-limit", (req, res) => {
  const deviceId = sanitizeText(req.body?.deviceId || "", 64);
  if (!deviceId) return res.json({ allowed: true });
  const status = checkTestLimit(`dev:${deviceId}`);
  if (!status.allowed) {
    return res.status(429).json({
      allowed: false,
      unlockAt: status.unlockAt,
      message: "הגעת למגבלת המבחנים: ניתן לבצע עד 2 מבחני IQ כל 3 ימים."
    });
  }
  res.json({ allowed: true, count: status.count });
});

app.get("/api/admin/export-csv", requireLocalhost, (req, res) => {
  const header = "שם פרטי,שם משפחה,גיל מוצהר,גיל AI,ציון IQ,משך זמן,מספר חריגות,סטטוס\n";
  const rows = finishedResults
    .map((r) =>
      [
        r.firstName,
        r.lastName,
        r.age,
        r.aiEstimatedAge ?? "",
        r.iq ?? "",
        r.duration ?? "",
        r.violationsCount ?? 0,
        r.status
      ]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(",")
    )
    .join("\n");
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", "attachment; filename=iq_results.csv");
  res.send("\uFEFF" + header + rows);
});

app.use((req, res, next) => {
  const blocked = ["/server.js", "/.env", "/package.json", "/package-lock.json", "/admin.html"];
  if (blocked.includes(req.path)) {
    return res.status(403).send("403 Forbidden");
  }
  next();
});
app.use(express.static(__dirname));

// Admin Socket.IO namespace (IP allowlist + authorized device cookie, or ADMIN_API_KEY for remote local-admin)
const adminNs = io.of("/admin");
adminNs.use((socket, next) => {
  const apiKey = socket.handshake.auth?.apiKey;
  if (process.env.ADMIN_API_KEY && apiKey && apiKey === process.env.ADMIN_API_KEY) {
    return next();
  }
  const ip = socket.handshake.address;
  if (!isAllowedAdminIp(ip)) {
    return next(new Error("Forbidden: IP not allowed"));
  }
  if (!isLoopbackIp(ip) && !hasValidDeviceCookie(socket.handshake.headers.cookie)) {
    return next(new Error("Forbidden: unpaired device"));
  }
  next();
});

function computeIntegrityScore(u) {
  let score = 100;
  score -= (u.violationsCount || 0) * 18;
  if (u.duplicateAlert) score -= 25;
  if (u.ageGapAlert) score -= 5;
  return Math.max(0, Math.min(100, Math.round(score)));
}

function buildAdminSnapshot() {
  const users = Array.from(liveUsers.values()).map((u) => ({
    ...u,
    integrityScore: computeIntegrityScore(u)
  }));
  const finishedWithIq = finishedResults.filter((r) => Number.isFinite(r.iq));
  const avgIq = finishedWithIq.length
    ? Math.round(finishedWithIq.reduce((acc, r) => acc + r.iq, 0) / finishedWithIq.length)
    : null;

  const grades = ["ט'", "י'", "יא'", "יב'"];
  const classLeaderboard = grades.map((g) => {
    const items = finishedWithIq.filter((r) => r.yeshivaClass === g);
    const avg = items.length ? Math.round(items.reduce((a, r) => a + r.iq, 0) / items.length) : null;
    const top = items.length ? Math.max(...items.map((r) => r.iq)) : null;
    return { grade: g, count: items.length, avgIq: avg, topIq: top };
  });

  return {
    users,
    kpis: {
      liveCount: users.length,
      avgIq,
      finishedCount: finishedWithIq.length,
      kickedBannedCount
    },
    controls: {
      globalPaused,
      registrationLocked,
      yeshivaGenderCheck,
      currentPin
    },
    classLeaderboard,
    feedbacks,
    history: sessionHistory,
    securityLog
  };
}

let broadcastTimer = null;
function broadcastSnapshot() {
  if (broadcastTimer) return;
  broadcastTimer = setTimeout(() => {
    broadcastTimer = null;
    adminNs.emit("admin:snapshot", buildAdminSnapshot());
  }, 1500);
}

adminNs.on("connection", (socket) => {
  socket.emit("admin:snapshot", buildAdminSnapshot());

  socket.on("admin:kick", (targetSocketId) => {
    if (typeof targetSocketId !== "string") return;
    const targetSocket = io.sockets.sockets.get(targetSocketId);
    if (targetSocket) {
      targetSocket.emit("kicked", "נותקת על ידי מנהל המערכת.");
      targetSocket.disconnect(true);
    }
    if (liveUsers.delete(targetSocketId)) {
      kickedBannedCount += 1;
    }
    broadcastSnapshot();
  });

  socket.on("admin:ban", (targetSocketId) => {
    if (typeof targetSocketId !== "string") return;
    const user = liveUsers.get(targetSocketId);
    const targetSocket = io.sockets.sockets.get(targetSocketId);
    if (user && user.ip) {
      bannedIps.set(user.ip, Date.now() + BAN_DURATION_MS);
    }
    if (targetSocket) {
      targetSocket.emit("kicked", "נחסמת זמנית (15 דקות) על ידי מנהל המערכת.");
      targetSocket.disconnect(true);
    }
    if (liveUsers.delete(targetSocketId)) {
      kickedBannedCount += 1;
    }
    broadcastSnapshot();
  });

  socket.on("admin:warn", (payload) => {
    if (!payload || typeof payload.targetId !== "string") return;
    const msg = sanitizeText(payload.message || "התראה מהנהלת המבחן: אנא שמור על כללי המבחן.", 160);
    const targetSocket = io.sockets.sockets.get(payload.targetId);
    if (targetSocket) {
      targetSocket.emit("admin:warning", msg);
    }
  });

  socket.on("admin:togglePause", () => {
    globalPaused = !globalPaused;
    io.emit("system:pause", globalPaused);
    broadcastSnapshot();
  });

  socket.on("admin:toggleLockReg", () => {
    registrationLocked = !registrationLocked;
    io.emit("system:lockReg", registrationLocked);
    broadcastSnapshot();
  });

  socket.on("admin:toggleGenderCheck", () => {
    yeshivaGenderCheck = !yeshivaGenderCheck;
    io.emit("system:yeshivaGenderCheck", yeshivaGenderCheck);
    broadcastSnapshot();
  });

  socket.on("admin:addTime", (targetSocketId) => {
    if (typeof targetSocketId !== "string") return;
    const targetSocket = io.sockets.sockets.get(targetSocketId);
    if (targetSocket) {
      targetSocket.emit("user:addTime", 5 * 60);
    }
    const user = liveUsers.get(targetSocketId);
    if (user) {
      user.events.unshift(`${new Date().toLocaleTimeString("he-IL")} — המנהל הוסיף +5 דקות`);
      if (user.events.length > 8) user.events.pop();
    }
    broadcastSnapshot();
  });

  socket.on("admin:approveResume", (targetSocketId) => {
    const user = liveUsers.get(targetSocketId);
    if (!user) return;
    user.stateCode = "active";
    user.status = "אושר להמשך";
    user.events.unshift(`${new Date().toLocaleTimeString("he-IL")} — המנהל אישר המשך מבחן`);
    broadcastSnapshot();
  });

  socket.on("admin:removeWaiting", (targetSocketId) => {
    if (liveUsers.delete(targetSocketId)) {
      broadcastSnapshot();
    }
  });

  socket.on("admin:broadcast", (msg) => {
    const clean = sanitizeText(String(msg || ""), 200);
    if (clean) io.emit("system:broadcast", clean);
  });

  socket.on("admin:forceLock", (targetSocketId) => {
    const targetSocket = io.sockets.sockets.get(targetSocketId);
    if (targetSocket) targetSocket.emit("kicked", "המבחן ננעל על ידי מנהל המערכת.");
    const u = liveUsers.get(targetSocketId);
    if (u) {
      u.stateCode = "finished";
      u.status = "ננעל ע\"י מנהל";
    }
    broadcastSnapshot();
  });

  socket.on("admin:resetAttempt", (targetSocketId) => {
    const targetSocket = io.sockets.sockets.get(targetSocketId);
    if (targetSocket) targetSocket.emit("kicked", "הניסיון אופס על ידי מנהל — ניתן להתחיל מחדש.");
    liveUsers.delete(targetSocketId);
    broadcastSnapshot();
  });

  socket.on("admin:resetCooldown", (deviceKey) => {
    if (typeof deviceKey === "string" && testRateLimits[deviceKey]) {
      delete testRateLimits[deviceKey];
      saveTestRateLimits();
      broadcastSnapshot();
    }
  });

  socket.on("admin:replyFeedback", (payload) => {
    if (!payload || !payload.id) return;
    const item = feedbacks.find((f) => f.id === payload.id);
    if (!item) return;
    item.reply = sanitizeText(String(payload.reply || ""), 300);
    item.status = sanitizeText(String(payload.status || "המנהל הגיב"), 40);
    saveFeedbacks();
    io.emit("feedback:updated", { deviceId: item.deviceId, items: feedbacks.filter((f) => f.deviceId === item.deviceId) });
    broadcastSnapshot();
  });

  socket.on("admin:rotatePin", () => {
    currentPin = String(Math.floor(100000 + Math.random() * 900000));
    io.emit("system:pinRequired", true);
    broadcastSnapshot();
  });

  socket.on("admin:clearPin", () => {
    currentPin = null;
    io.emit("system:pinRequired", false);
    broadcastSnapshot();
  });

  socket.on("admin:archiveRound", () => {
    const finishedWithIq = finishedResults.filter((r) => Number.isFinite(r.iq));
    const avgIq = finishedWithIq.length
      ? Math.round(finishedWithIq.reduce((acc, r) => acc + r.iq, 0) / finishedWithIq.length)
      : null;
    sessionHistory.unshift({
      round: currentRoundNumber++,
      closedAt: new Date().toLocaleTimeString("he-IL"),
      participants: finishedResults.length,
      avgIq
    });
    if (sessionHistory.length > 10) sessionHistory.pop();
    finishedResults.length = 0;
    broadcastSnapshot();
  });
});

// Public Socket.IO namespace
io.on("connection", (socket) => {
  const clientIp = socket.handshake.address || "unknown";
  if (isBanned(clientIp)) {
    socket.emit("kicked", "כתובת זו חסומה זמנית.");
    socket.disconnect(true);
    return;
  }

  socket.emit("system:pause", globalPaused);
  socket.emit("system:lockReg", registrationLocked);
  socket.emit("system:yeshivaGenderCheck", yeshivaGenderCheck);
  socket.emit("system:pinRequired", Boolean(currentPin));
  socket.emit("yeshiva:leaderboard", buildPublicClassLeaderboard());

  socket.on("user:join", (payload) => {
    if (registrationLocked) {
      socket.emit("system:lockReg", true);
      return;
    }
    if (!payload || typeof payload !== "object") return;
    const firstName = sanitizeText(payload.firstName, 30);
    const lastName = sanitizeText(payload.lastName, 30);
    if (!isValidRealNamePart(firstName) || !isValidRealNamePart(lastName)) {
      socket.emit("join:error", "נא להזין שם פרטי ושם משפחה אמיתיים (לפחות שתי מילים תקינות בעברית).");
      return;
    }
    const fullName = `${firstName} ${lastName}`;
    const deviceId = sanitizeText(payload.deviceId || "", 64) || socket.id;
    const limitKey = `ip:${clientIp}`;
    const nameKey = normalizeNameKey(firstName, lastName);
    let currentNameCount = (nameAttempts[nameKey] || 0);
    if (!isAllowedAdminIp(clientIp)) {
      if (currentNameCount >= MAX_ATTEMPTS_PER_NAME) {
        socket.emit("join:error", "השם הזה כבר מיצה את מגבלת 5 הכניסות.");
        return;
      }
      const limitStatus = checkTestLimit(limitKey);
      if (!limitStatus.allowed) {
        socket.emit("join:rateLimited", { unlockAt: limitStatus.unlockAt });
        return;
      }
      recordTestStart(limitKey);
      currentNameCount += 1;
      nameAttempts[nameKey] = currentNameCount;
      saveNameAttempts();
    }
    if (!deviceRegistry.has(deviceId)) deviceRegistry.set(deviceId, new Set());
    const knownNames = deviceRegistry.get(deviceId);
    const duplicateAlert = knownNames.size > 0 && !knownNames.has(fullName);
    knownNames.add(fullName);

    const rawAge = Number(payload.age);
    const yeshivaClass = sanitizeText(payload.yeshivaClass || "", 10) || null;
    if (yeshivaClass && (!Number.isFinite(rawAge) || rawAge < 13 || rawAge > 20)) {
      socket.emit("join:error", "שגיאת גיל: דף הישיבה מיועד לגילאי 13 עד 20 בלבד.");
      return;
    }
    const age = Number.isFinite(rawAge) ? Math.min(120, Math.max(6, Math.round(rawAge))) : 0;
    const aiAge = Number.isFinite(Number(payload.aiEstimatedAge))
      ? Math.min(120, Math.max(6, Math.round(Number(payload.aiEstimatedAge))))
      : null;
    const photo = sanitizePhoto(payload.photoDataUrl);
    const faceVerified = payload.faceVerified === true;

    if (!firstName || !lastName || !age || !faceVerified || !photo) return;

    liveUsers.set(socket.id, {
      id: socket.id,
      ip: clientIp,
      deviceId,
      duplicateAlert,
      firstName,
      lastName,
      age,
      yeshivaClass: sanitizeText(payload.yeshivaClass || "", 10) || null,
      aiEstimatedAge: null,
      aiConfidence: null,
      aiFramesCount: 0,
      ageGapAlert: false,
      photo,
      progress: "שאלה 1 מתוך 30",
      status: duplicateAlert ? "אזהרה (כפילות)" : "פעיל",
      stateCode: duplicateAlert ? "warning" : "active",
      violationsCount: 0,
      events: duplicateAlert ? [`${new Date().toLocaleTimeString("he-IL")} — זוהה ניסיון רישום כפול מאותו דפדפן`] : [],
      connectedAt: new Date().toLocaleTimeString("he-IL"),
      connectedTs: Date.now(),
      nameAttempts: `${currentNameCount}/${MAX_ATTEMPTS_PER_NAME}`,
      remainingSeconds: 20 * 60,
      answeredCount: 0,
      skippedCount: 0,
      liveScore: 0,
      iq: null,
      duration: null,
      review: []
    });
    broadcastSnapshot();
  });

  socket.on("user:progress", (payload) => {
    const user = liveUsers.get(socket.id);
    if (!user || !payload || typeof payload !== "object") return;
    user.progress = sanitizeText(payload.progress || "", 40) || user.progress;
    user.status = sanitizeText(payload.status || "", 30) || user.status;
    if (Number.isFinite(Number(payload.remainingSeconds))) user.remainingSeconds = Math.max(0, Math.round(Number(payload.remainingSeconds)));
    if (Number.isFinite(Number(payload.answeredCount))) user.answeredCount = Math.max(0, Math.round(Number(payload.answeredCount)));
    if (Number.isFinite(Number(payload.skippedCount))) user.skippedCount = Math.max(0, Math.round(Number(payload.skippedCount)));
    if (Number.isFinite(Number(payload.liveScore))) user.liveScore = Math.max(0, Math.round(Number(payload.liveScore)));

    if (payload.finished) {
      user.stateCode = "finished";
      user.iq = Number.isFinite(Number(payload.iq)) ? Math.round(Number(payload.iq)) : null;
      user.duration = sanitizeText(payload.duration || "", 20);
      if (Array.isArray(payload.review)) {
        user.review = payload.review.slice(0, 25).map((r) => ({
          num: Number(r.num) || 0,
          category: sanitizeText(r.category || "", 30),
          correct: Boolean(r.correct),
          chosen: sanitizeText(r.chosen || "", 20),
          expected: sanitizeText(r.expected || "", 20),
          seconds: Number.isFinite(Number(r.seconds)) ? Math.round(Number(r.seconds)) : 0
        }));
      }
      finishedResults.push({
        firstName: user.firstName,
        lastName: user.lastName,
        age: user.age,
        yeshivaClass: user.yeshivaClass,
        aiEstimatedAge: user.aiEstimatedAge,
        iq: user.iq,
        duration: user.duration,
        violationsCount: user.violationsCount,
        status: user.status
      });
      if (user.yeshivaClass && Number.isFinite(user.iq) && !isAllowedAdminIp(user.ip)) {
        recordYeshivaScore(`${user.firstName} ${user.lastName}`, user.yeshivaClass, user.iq);
      }
      adminNs.emit("admin:alert", { type: "finished", name: `${user.firstName} ${user.lastName}` });
    }
    broadcastSnapshot();
  });

  socket.on("user:violation", (payload) => {
    const user = liveUsers.get(socket.id);
    if (!user || !payload || typeof payload !== "object") return;
    const reason = sanitizeText(payload.reason || "חריגה לא מזוהה", 60);
    user.violationsCount += 1;
    if (user.stateCode !== "finished") {
      user.stateCode = "warning";
      user.status = "אזהרה";
    }
    user.events.unshift(`${new Date().toLocaleTimeString("he-IL")} — ${reason}`);
    if (user.events.length > 8) user.events.pop();
    adminNs.emit("admin:alert", { type: "warning", name: `${user.firstName} ${user.lastName}` });
    broadcastSnapshot();
  });

  socket.on("user:leave", () => {
    liveUsers.delete(socket.id);
    broadcastSnapshot();
  });

  socket.on("feedback:get", (deviceId) => {
    const did = sanitizeText(String(deviceId || ""), 64);
    socket.emit("feedback:mine", feedbacks.filter((f) => f.deviceId === did));
  });

  socket.on("feedback:submit", (payload) => {
    if (!payload || typeof payload !== "object") return;
    const did = sanitizeText(String(payload.deviceId || ""), 64);
    const text = sanitizeText(String(payload.text || ""), 400);
    const name = sanitizeText(String(payload.name || "אנונימי"), 50);
    if (!did || !text) return;
    const item = {
      id: "fb_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      deviceId: did,
      name,
      text,
      reply: "",
      status: "המנהל עדיין לא הגיב",
      createdAt: new Date().toLocaleString("he-IL")
    };
    feedbacks.unshift(item);
    if (feedbacks.length > 200) feedbacks.pop();
    saveFeedbacks();
    socket.emit("feedback:mine", feedbacks.filter((f) => f.deviceId === did));
    broadcastSnapshot();
  });

  socket.on("system:clientError", (payload) => {
    const entry = {
      time: new Date().toLocaleTimeString("he-IL"),
      ip: clientIp,
      route: sanitizeText(String(payload?.route || "/"), 30),
      method: "ERR",
      ua: sanitizeText(String(payload?.message || "שגיאת לקוח"), 120)
    };
    securityLog.unshift(entry);
    if (securityLog.length > 50) securityLog.pop();
    adminNs.emit("admin:securityAlert", entry);
    broadcastSnapshot();
  });

  socket.on("disconnect", () => {
    const user = liveUsers.get(socket.id);
    if (!user) return;
    if (user.stateCode === "finished") {
      liveUsers.delete(socket.id);
    } else {
      // Grace period: keep in waiting state briefly (remove photo from RAM)
      user.photo = null;
      user.stateCode = "waiting";
      user.disconnectedAt = Date.now();
      user.status = "ממתין (ניתוק)";
      user.events.unshift(`${new Date().toLocaleTimeString("he-IL")} — התנתק במפתיע (ממתין לאישור המשך)`);
      if (user.events.length > 8) user.events.pop();
    }
    broadcastSnapshot();
  });
});

// Auto-purge stale disconnected sessions every 5 minutes
setInterval(() => {
  const cutoff = Date.now() - STALE_SESSION_MS;
  let purged = false;
  for (const [id, user] of liveUsers.entries()) {
    if (user.stateCode === "waiting" && (user.disconnectedAt || 0) < cutoff) {
      liveUsers.delete(id);
      purged = true;
    }
  }
  if (purged) broadcastSnapshot();
}, 5 * 60 * 1000);

// Styled RTL Hebrew 404 fallback
app.use((req, res) => {
  res
    .status(404)
    .type("html")
    .send(`<!DOCTYPE html><html lang="he" dir="rtl"><head><meta charset="UTF-8"><title>404 — הדף לא נמצא</title><link rel="stylesheet" href="/styles.css"></head>
      <body style="display:grid;place-items:center;min-height:100vh;padding:20px;">
        <div class="card" style="text-align:center;max-width:420px;">
          <h1 class="hero-title">404</h1>
          <p class="hero-subtitle">הדף שחיפשת לא נמצא.</p>
          <a href="/" class="btn btn-primary btn-lg">חזרה למבחן ה-IQ</a>
        </div>
      </body></html>`);
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`IQ Test Server running on http://localhost:${PORT}`);
  console.log(`Admin Panel (localhost only) on http://localhost:${PORT}/admin`);
});
