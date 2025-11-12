import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import * as sqlite3 from 'sqlite3';
import * as path from 'path';

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  private db: sqlite3.Database;

  async onModuleInit() {
    this.db = new sqlite3.Database(path.join(process.cwd(), 'analytics.db'));
    await this.initializeDatabase();
  }

  onModuleDestroy() {
    if (this.db) {
      this.db.close();
    }
  }

  private async initializeDatabase(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS users (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          email TEXT UNIQUE NOT NULL,
          created_at TEXT DEFAULT (datetime('now')),
          plan_type TEXT DEFAULT 'basic'
        );

        CREATE TABLE IF NOT EXISTS events (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER,
          event_type TEXT NOT NULL,
          event_data TEXT,
          timestamp TEXT DEFAULT (datetime('now')),
          session_id TEXT,
          FOREIGN KEY(user_id) REFERENCES users(id)
        );

        CREATE TABLE IF NOT EXISTS reports (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          query_sql TEXT,
          created_by INTEGER,
          created_at TEXT DEFAULT (datetime('now')),
          is_public INTEGER DEFAULT 0,
          FOREIGN KEY(created_by) REFERENCES users(id)
        );

        INSERT OR IGNORE INTO users VALUES 
        (1, 'admin@company.com', '2024-01-01', 'enterprise'),
        (2, 'user@company.com', '2024-01-15', 'basic');

        INSERT OR IGNORE INTO events VALUES 
        (1, 1, 'page_view', '{"page": "/dashboard"}', '2024-01-01 10:00:00', 'sess_123'),
        (2, 2, 'click', '{"button": "signup"}', '2024-01-01 11:00:00', 'sess_456');

        INSERT OR IGNORE INTO reports VALUES 
        (1, 'Daily Active Users', 'SELECT COUNT(DISTINCT user_id) FROM events WHERE DATE(timestamp) = DATE("now")', 1, '2024-01-01', 1);
      `, (err) => {
        if (err) reject(err);
        resolve();
      });
    });
  }

  query<T = any>(sql: string, params: any[] = []): Promise<T[]> {
    return new Promise((resolve, reject) => {
      this.db.all(sql, params, (err, rows) => {
        if (err) reject(err);
        resolve(rows as T[]);
      });
    });
  }

  get<T = any>(sql: string, params: any[] = []): Promise<T | null> {
    return new Promise((resolve, reject) => {
      this.db.get(sql, params, (err, row) => {
        if (err) reject(err);
        resolve(row as T || null);
      });
    });
  }

  run(sql: string, params: any[] = []): Promise<{ id: number }> {
    return new Promise((resolve, reject) => {
      this.db.run(sql, params, function(err) {
        if (err) reject(err);
        resolve({ id: this.lastID });
      });
    });
  }
}