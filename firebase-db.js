// Persistent Firebase Admin SDK connector (Realtime Database + Firestore optional)
// Reads credentials strictly from FIREBASE_SERVICE_ACCOUNT_JSON env var (Vercel)
// or local serviceAccountKey.json (never committed to Git).
const fs = require("fs");
const path = require("path");
let admin = null;
let db = null;

try {
  admin = require("firebase-admin");
  let serviceAccount = null;

  if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
  } else {
    const localPath = path.join(__dirname, "serviceAccountKey.json");
    if (fs.existsSync(localPath)) {
      serviceAccount = JSON.parse(fs.readFileSync(localPath, "utf8"));
    }
  }

  if (serviceAccount) {
    const config = {
      credential: admin.credential.cert(serviceAccount)
    };
    if (process.env.FIREBASE_DATABASE_URL) {
      config.databaseURL = process.env.FIREBASE_DATABASE_URL;
    }
    if (!admin.apps.length) {
      admin.initializeApp(config);
    }
    db = process.env.FIREBASE_DATABASE_URL ? admin.database() : null;
  }
} catch (_) {
  db = null;
}

module.exports = { admin, db, isReady: Boolean(db) };
