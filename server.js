require("dotenv").config();
const express = require("express");
const session = require("express-session");
const SQLiteStore = require("connect-sqlite3")(session);
const bcrypt = require("bcryptjs");
const Database = require("better-sqlite3");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const path = require("path");
const dataDir = process.env.DATA_DIR || __dirname;
require("fs").mkdirSync(dataDir, { recursive: true });

const app = express();
const db = new Database(path.join(dataDir, "thunder-ai.sqlite"));
db.pragma("journal_mode = WAL");
db.exec(`
  CREATE TABLE IF NOT EXISTS applications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL,
    discord TEXT NOT NULL,
    reason TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )
`);

if (!process.env.SESSION_SECRET || !process.env.ADMIN_USERNAME || !process.env.ADMIN_PASSWORD_HASH) {
  console.error("Missing SESSION_SECRET, ADMIN_USERNAME, or ADMIN_PASSWORD_HASH. See .env.example.");
  process.exit(1);
}

app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.urlencoded({ extended: false, limit: "10kb" }));
app.use(express.json({ limit: "10kb" }));
app.use(session({
  store: new SQLiteStore({ db: "sessions.sqlite", dir: dataDir }),
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 1000 * 60 * 60 * 8 }
}));
app.use(express.static(path.join(__dirname, "public")));

const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 8, standardHeaders: "draft-7", legacyHeaders: false });
const clean = (v, max) => String(v || "").trim().slice(0, max);
const isOwner = (req, res, next) => req.session && req.session.owner ? next() : res.status(401).json({ error: "Please log in first." });

app.get("/api/config", (req, res) => {
  res.json({ discordInvite: process.env.DISCORD_INVITE_URL || "" });
});

app.post("/api/login", loginLimiter, async (req, res) => {
  const username = clean(req.body.username, 60);
  const password = String(req.body.password || "");
  const okUser = username === process.env.ADMIN_USERNAME;
  const okPass = await bcrypt.compare(password, process.env.ADMIN_PASSWORD_HASH);
  if (!okUser || !okPass) return res.status(401).json({ error: "Incorrect username or password." });
  req.session.owner = true;
  res.json({ ok: true });
});

app.post("/api/logout", (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

app.get("/api/me", (req, res) => res.json({ loggedIn: !!(req.session && req.session.owner) }));

app.post("/api/apply", (req, res) => {
  const username = clean(req.body.username, 40);
  const discord = clean(req.body.discord, 80);
  const reason = clean(req.body.reason, 1000);
  if (username.length < 2 || discord.length < 2 || reason.length < 10) {
    return res.status(400).json({ error: "Please complete every field. Reason must be at least 10 characters." });
  }
  db.prepare("INSERT INTO applications (username, discord, reason) VALUES (?, ?, ?)").run(username, discord, reason);
  res.json({ ok: true, message: "Application submitted successfully." });
});

app.get("/api/applications", isOwner, (req, res) => {
  const rows = db.prepare("SELECT id, username, discord, reason, created_at FROM applications ORDER BY id DESC LIMIT 100").all();
  res.json(rows);
});

app.delete("/api/applications/:id", isOwner, (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: "Invalid application ID." });
  db.prepare("DELETE FROM applications WHERE id = ?").run(id);
  res.json({ ok: true });
});

const port = Number(process.env.PORT || 3000);
app.listen(port, "0.0.0.0", () => console.log(`Thunder AI running on port ${port}`));
