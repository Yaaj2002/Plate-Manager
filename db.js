import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';

export const db = new Database('./data.sqlite');

export function initDb() {
  db.exec(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      name TEXT,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('operator','supervisor','lead')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS damaged_reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      part_number TEXT NOT NULL,
      plate_id TEXT NOT NULL,
      color TEXT NOT NULL,
      damage_type TEXT NOT NULL CHECK (damage_type IN ('Damaged','Process Error')),
      reason TEXT,
      comment TEXT,
      datetime_damaged DATETIME NOT NULL,
      operator_id INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (operator_id) REFERENCES users(id)
    );

    CREATE INDEX IF NOT EXISTS idx_damaged_reports_basic ON damaged_reports (part_number, plate_id, color);

    CREATE TABLE IF NOT EXISTS remake_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      damaged_report_id INTEGER,
      part_number TEXT NOT NULL,
      plate_id TEXT NOT NULL,
      color TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('Pending','Approved','Rejected','Canceled')) DEFAULT 'Pending',
      requested_by_id INTEGER NOT NULL,
      requested_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      approved_by_id INTEGER,
      approved_at DATETIME,
      FOREIGN KEY (damaged_report_id) REFERENCES damaged_reports(id),
      FOREIGN KEY (requested_by_id) REFERENCES users(id),
      FOREIGN KEY (approved_by_id) REFERENCES users(id)
    );

    CREATE INDEX IF NOT EXISTS idx_remake_requests_basic ON remake_requests (part_number, plate_id, color, status);
  `);
}

export function seedUsers() {
  const hasUser = db.prepare('SELECT COUNT(*) as c FROM users').get().c > 0;
  if (hasUser) return;

  const users = [
    { username: 'operator1', name: 'Op One', role: 'operator', password: 'password123' },
    { username: 'supervisor1', name: 'Supervisor One', role: 'supervisor', password: 'password123' },
    { username: 'lead1', name: 'Lead One', role: 'lead', password: 'password123' },
  ];

  const insert = db.prepare('INSERT INTO users (username, name, password_hash, role) VALUES (?, ?, ?, ?)');
  for (const u of users) {
    const hash = bcrypt.hashSync(u.password, 10);
    insert.run(u.username, u.name, hash, u.role);
  }
}
