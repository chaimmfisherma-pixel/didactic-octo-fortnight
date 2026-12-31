const fs = require("fs");
const path = require("path");

let admin = null;
let db = null;
let bucket = null;

function initFirebase() {
  if (db) return { db, bucket };
  try {
    admin = require("firebase-admin");
  } catch (_) {
    return { db: null, bucket: null };
  }

  let credentialObj = null;
  if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    try {
      credentialObj = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
    } catch (_) {
      console.error("Invalid FIREBASE_SERVICE_ACCOUNT_JSON");
      return { db: null, bucket: null };
    }
  } else {
    const localKeyPath =
      process.env.FIREBASE_SERVICE_ACCOUNT_PATH ||
      path.join(__dirname, "firebase-service-account.json");
    if (fs.existsSync(localKeyPath)) {
      try {
        credentialObj = JSON.parse(fs.readFileSync(localKeyPath, "utf8"));
      } catch (_) {
        return { db: null, bucket: null };
      }
    }
  }

  if (!credentialObj) return { db: null, bucket: null };

  const projectId = credentialObj.project_id || "iqiq-bd588";
  const databaseURL =
    process.env.FIREBASE_DATABASE_URL ||
    `https://${projectId}-default-rtdb.firebaseio.com`;
  const storageBucket =
    process.env.FIREBASE_STORAGE_BUCKET || `${projectId}.appspot.com`;

  if (!admin.apps.length) {
    admin.initializeApp({
      credential: admin.credential.cert(credentialObj),
      databaseURL,
      storageBucket
    });
  }

  db = admin.database();
  bucket = admin.storage().bucket();
  return { db, bucket };
}

module.exports = { initFirebase };
