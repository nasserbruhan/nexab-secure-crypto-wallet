import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import Database from "better-sqlite3";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import crypto from "crypto";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("wallet.db");
const JWT_SECRET = process.env.JWT_SECRET || "secure-vault-secret-key-123";

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE,
    password TEXT,
    role TEXT DEFAULT 'user',
    mfa_enabled INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS wallets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    address TEXT UNIQUE,
    balance REAL DEFAULT 1000.0,
    currency TEXT DEFAULT 'USDC',
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sender_wallet_id INTEGER,
    receiver_address TEXT,
    amount REAL,
    fee REAL,
    status TEXT DEFAULT 'completed',
    type TEXT, -- 'send', 'receive'
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(sender_wallet_id) REFERENCES wallets(id)
  );

  CREATE TABLE IF NOT EXISTS login_activity (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    ip_address TEXT,
    user_agent TEXT,
    status TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT
  );

  INSERT OR IGNORE INTO settings (key, value) VALUES ('transaction_fee_percent', '0.5');
`);

async function startServer() {
  const app = express();
  app.use(express.json());

  const PORT = 3000;

  // Middleware: Auth
  const authenticateToken = (req: any, res: any, next: any) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) return res.status(401).json({ error: "Unauthorized" });

    jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
      if (err) return res.status(403).json({ error: "Forbidden" });
      req.user = user;
      next();
    });
  };

  const isAdmin = (req: any, res: any, next: any) => {
    if (req.user.role !== 'admin') return res.status(403).json({ error: "Admin access required" });
    next();
  };

  // --- API ROUTES ---

  // Auth
  app.post("/api/auth/register", async (req, res) => {
    const { email, password } = req.body;
    try {
      const hashedPassword = await bcrypt.hash(password, 10);
      const result = db.prepare("INSERT INTO users (email, password) VALUES (?, ?)").run(email, hashedPassword);
      const userId = result.lastInsertRowid;

      // Create initial wallet
      const walletAddress = "0x" + crypto.randomBytes(20).toString('hex');
      db.prepare("INSERT INTO wallets (user_id, address) VALUES (?, ?)").run(userId, walletAddress);

      res.status(201).json({ message: "User registered successfully" });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    const { email, password } = req.body;
    const user: any = db.prepare("SELECT * FROM users WHERE email = ?").get(email);

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    // Log activity
    db.prepare("INSERT INTO login_activity (user_id, status) VALUES (?, ?)").run(user.id, 'success');

    const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '24h' });
    res.json({ token, user: { id: user.id, email: user.email, role: user.role } });
  });

  // Wallet
  app.get("/api/wallet", authenticateToken, (req: any, res) => {
    const wallet = db.prepare("SELECT * FROM wallets WHERE user_id = ?").get(req.user.id);
    res.json(wallet);
  });

  app.get("/api/transactions", authenticateToken, (req: any, res) => {
    const wallet: any = db.prepare("SELECT id FROM wallets WHERE user_id = ?").get(req.user.id);
    const transactions = db.prepare(`
      SELECT * FROM transactions 
      WHERE sender_wallet_id = ? OR receiver_address = (SELECT address FROM wallets WHERE id = ?)
      ORDER BY created_at DESC
    `).all(wallet.id, wallet.id);
    res.json(transactions);
  });

  app.post("/api/transactions/send", authenticateToken, (req: any, res) => {
    const { receiverAddress, amount } = req.body;
    const wallet: any = db.prepare("SELECT * FROM wallets WHERE user_id = ?").get(req.user.id);
    const feePercent: any = db.prepare("SELECT value FROM settings WHERE key = 'transaction_fee_percent'").get();
    const fee = amount * (parseFloat(feePercent.value) / 100);
    const total = amount + fee;

    if (wallet.balance < total) {
      return res.status(400).json({ error: "Insufficient balance" });
    }

    const transaction = db.transaction(() => {
      // Deduct from sender
      db.prepare("UPDATE wallets SET balance = balance - ? WHERE id = ?").run(total, wallet.id);
      
      // Add to receiver if internal
      const receiverWallet: any = db.prepare("SELECT id FROM wallets WHERE address = ?").get(receiverAddress);
      if (receiverWallet) {
        db.prepare("UPDATE wallets SET balance = balance + ? WHERE id = ?").run(amount, receiverWallet.id);
      }

      // Record transaction
      db.prepare("INSERT INTO transactions (sender_wallet_id, receiver_address, amount, fee, type) VALUES (?, ?, ?, ?, ?)")
        .run(wallet.id, receiverAddress, amount, fee, 'send');
    });

    transaction();
    res.json({ message: "Transaction successful" });
  });

  // Admin
  app.get("/api/admin/stats", authenticateToken, isAdmin, (req, res) => {
    const totalUsers = db.prepare("SELECT COUNT(*) as count FROM users").get();
    const totalTransactions = db.prepare("SELECT COUNT(*) as count FROM transactions").get();
    const recentTransactions = db.prepare("SELECT * FROM transactions ORDER BY created_at DESC LIMIT 10").all();
    const feePercent = db.prepare("SELECT value FROM settings WHERE key = 'transaction_fee_percent'").get();

    res.json({
      totalUsers: (totalUsers as any).count,
      totalTransactions: (totalTransactions as any).count,
      recentTransactions,
      feePercent: (feePercent as any).value
    });
  });

  app.post("/api/admin/settings", authenticateToken, isAdmin, (req, res) => {
    const { feePercent } = req.body;
    db.prepare("UPDATE settings SET value = ? WHERE key = 'transaction_fee_percent'").run(feePercent.toString());
    res.json({ message: "Settings updated" });
  });

  // --- VITE MIDDLEWARE ---
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
