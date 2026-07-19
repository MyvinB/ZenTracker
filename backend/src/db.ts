import dotenv from 'dotenv';
import sqlite3 from 'sqlite3';
import { Pool } from 'pg';
import path from 'path';

// Load environment variables immediately for database config
dotenv.config();

const isPostgres = !!process.env.DATABASE_URL;

let pgPool: Pool | null = null;
let sqliteDb: sqlite3.Database | null = null;

if (isPostgres) {
  console.log('Connecting to PostgreSQL database...');
  pgPool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false } // Required for Supabase / Render secure cloud connection
  });
  // Check connection
  pgPool.query('SELECT NOW()')
    .then(() => {
      console.log('PostgreSQL connected successfully');
      initializeTables();
    })
    .catch((err) => {
      console.error('PostgreSQL connection error:', err);
    });
} else {
  console.log('Connecting to SQLite database...');
  const dbPath = path.resolve(__dirname, '../../database.sqlite');
  sqliteDb = new sqlite3.Database(dbPath, (err) => {
    if (err) {
      console.error('Error opening database', err);
    } else {
      console.log('SQLite database connected successfully');
      initializeTables();
    }
  });
}

// Utility to convert SQLite '?' placeholders to PostgreSQL '$1', '$2', ... placeholders
function convertSqlPlaceholders(sql: string): string {
  let index = 1;
  return sql.replace(/\?/g, () => `$${index++}`);
}

// Helper wrapper functions for async/await
export const dbRun = async (sql: string, params: any[] = []): Promise<{ id: number; changes: number }> => {
  if (isPostgres) {
    let finalSql = convertSqlPlaceholders(sql);
    // SQLite insert returns lastID on result callback automatically.
    // In PostgreSQL, we append RETURNING id for insert statements to get the newly generated ID.
    if (/^\s*insert\s+into/i.test(sql) && !/returning/i.test(sql)) {
      finalSql += ' RETURNING id';
    }
    const res = await pgPool!.query(finalSql, params);
    return {
      id: res.rows[0]?.id || 0,
      changes: res.rowCount || 0
    };
  } else {
    return new Promise((resolve, reject) => {
      sqliteDb!.run(sql, params, function (this: sqlite3.RunResult, err) {
        if (err) reject(err);
        else resolve({ id: this.lastID, changes: this.changes });
      });
    });
  }
};

export const dbGet = async <T = any>(sql: string, params: any[] = []): Promise<T | undefined> => {
  if (isPostgres) {
    const finalSql = convertSqlPlaceholders(sql);
    const res = await pgPool!.query(finalSql, params);
    return res.rows[0] as T | undefined;
  } else {
    return new Promise((resolve, reject) => {
      sqliteDb!.get(sql, params, (err, row) => {
        if (err) reject(err);
        else resolve(row as T);
      });
    });
  }
};

export const dbAll = async <T = any>(sql: string, params: any[] = []): Promise<T[]> => {
  if (isPostgres) {
    const finalSql = convertSqlPlaceholders(sql);
    const res = await pgPool!.query(finalSql, params);
    return res.rows as T[];
  } else {
    return new Promise((resolve, reject) => {
      sqliteDb!.all(sql, params, (err, rows) => {
        if (err) reject(err);
        else resolve(rows as T[]);
      });
    });
  }
};

async function initializeTables() {
  try {
    if (isPostgres) {
      // 1. Users table (PostgreSQL schema)
      await dbRun(`
        CREATE TABLE IF NOT EXISTS users (
          id SERIAL PRIMARY KEY,
          email VARCHAR(255) UNIQUE NOT NULL,
          password VARCHAR(255) NOT NULL,
          google_id VARCHAR(255) UNIQUE,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Migrate existing users table to add google_id column if missing
      try {
        await dbRun('ALTER TABLE users ADD COLUMN google_id VARCHAR(255) UNIQUE');
      } catch (e) {
        // Ignored if column already exists
      }

      // 2. Categories table (PostgreSQL schema)
      await dbRun(`
        CREATE TABLE IF NOT EXISTS categories (
          id SERIAL PRIMARY KEY,
          user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          name VARCHAR(255) NOT NULL,
          color VARCHAR(50) NOT NULL,
          icon VARCHAR(50) NOT NULL,
          monthly_budget DOUBLE PRECISION DEFAULT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // 3. Transactions table (PostgreSQL schema)
      await dbRun(`
        CREATE TABLE IF NOT EXISTS transactions (
          id SERIAL PRIMARY KEY,
          user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
          amount DOUBLE PRECISION NOT NULL,
          description TEXT,
          date VARCHAR(50) NOT NULL, -- Format YYYY-MM-DD
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // 4. Budgets table (PostgreSQL schema)
      await dbRun(`
        CREATE TABLE IF NOT EXISTS budgets (
          id SERIAL PRIMARY KEY,
          user_id INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          monthly_limit DOUBLE PRECISION DEFAULT 0,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);
    } else {
      // SQLite behavior (using serialize for transaction-like safety during creation)
      sqliteDb!.serialize(async () => {
        await dbRun(`
          CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            google_id TEXT UNIQUE,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
          )
        `);

        try {
          await dbRun('ALTER TABLE users ADD COLUMN google_id TEXT UNIQUE');
        } catch (e) {}

        await dbRun(`
          CREATE TABLE IF NOT EXISTS categories (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            name TEXT NOT NULL,
            color TEXT NOT NULL,
            icon TEXT NOT NULL,
            monthly_budget REAL DEFAULT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
          )
        `);

        await dbRun(`
          CREATE TABLE IF NOT EXISTS transactions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            category_id INTEGER NOT NULL,
            amount REAL NOT NULL,
            description TEXT,
            date TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY(category_id) REFERENCES categories(id) ON DELETE CASCADE
          )
        `);

        await dbRun(`
          CREATE TABLE IF NOT EXISTS budgets (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER UNIQUE NOT NULL,
            monthly_limit REAL DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
          )
        `);
      });
    }
    console.log('Database tables initialized.');
  } catch (error) {
    console.error('Error during database initialization:', error);
  }
}

export default sqliteDb;
