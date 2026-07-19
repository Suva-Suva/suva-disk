import Database from 'better-sqlite3';
import path from 'path';
import * as fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.join(__dirname, '..', 'data');
if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
}

export const db: Database.Database = new Database(path.join(DATA_DIR, 'app.db'));

// ТВОЙ SQL: создать таблицу users, если её ещё нет.
// Нужны колонки: id (первичный ключ, автоинкремент), username (текст, уникальный, обязательный),
// password_hash (текст, обязательный), role (текст, обязательный).
db.exec(`
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'user'
    )
`);

export type Role = 'admin' | 'user';

export interface UserRow {
    id: number;
    username: string;
    password_hash: string;
    role: Role;
}

export function countUsers(): number {
    // ТВОЙ SQL: посчитать количество строк в users (SELECT COUNT(*) ...).
    // Дай алиас колонке со счётчиком, например "as count", чтобы совпадало с row.count ниже.
    const row = db.prepare(`
        SELECT COUNT(*) AS count FROM users
    `).get() as { count: number };
    return row.count;
}

export function createUser(username: string, passwordHash: string, role: Role): UserRow {
    // ТВОЙ SQL: вставить новую строку в users (username, password_hash, role).
    // Три знака "?" в .run(...) ниже — по одному на каждое значение, в том же порядке.
    const info = db.prepare(`
        INSERT INTO users (username, password_hash, role) 
        VALUES (?, ?, ?)
    `).run(username, passwordHash, role);

    return { id: info.lastInsertRowid as number, username, password_hash: passwordHash, role };
}

export function findUserByUsername(username: string): UserRow | undefined {
    // ТВОЙ SQL: найти одну строку в users по username.
    return db.prepare(`
        SELECT * FROM users WHERE username = ?
    `).get(username) as UserRow | undefined;
}

export function findUserById(id: number): UserRow | undefined {
    // ТВОЙ SQL: найти одну строку в users по id.
    return db.prepare(`
        SELECT * FROM users WHERE id = ?
    `).get(id) as UserRow | undefined;
}

// ТВОЙ SQL: создать таблицу files, если её ещё нет.
// Нужны колонки: id (первичный ключ, автоинкремент), owner_id (число, обязательное,
// внешний ключ на users.id — REFERENCES users(id)), stored_name (текст, обязательный —
// случайное имя, под которым файл реально лежит на диске), original_name (текст, обязательный —
// как файл назывался у пользователя), uploaded_at (текст, обязательный — дата/время в ISO-формате).
db.exec(`
    CREATE TABLE IF NOT EXISTS files (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        owner_id INTEGER NOT NULL,
        stored_name TEXT NOT NULL,
        original_name TEXT NOT NULL,
        uploaded_at TEXT NOT NULL,
        FOREIGN KEY (owner_id) REFERENCES users(id)
    )
`);

export interface FileRow {
    id: number;
    owner_id: number;
    stored_name: string;
    original_name: string;
    uploaded_at: string;
}

export interface FileWithOwner {
    id: number;
    originalName: string;
    owner: string;
    uploadedAt: string;
}

export function insertFile(ownerId: number, storedName: string, originalName: string): number {
    // ТВОЙ SQL: вставить строку в files (owner_id, stored_name, original_name, uploaded_at).
    // Четыре "?" в .run(...) — по порядку: ownerId, storedName, originalName, дата.
    const info = db.prepare(`
        INSERT INTO files (owner_id, stored_name, original_name, uploaded_at) 
        VALUES (?, ?, ?, ?)
    `).run(ownerId, storedName, originalName, new Date().toISOString());
    return info.lastInsertRowid as number;
}

export function listAllFiles(): FileWithOwner[] {
    return db.prepare(`
        SELECT
            files.id AS id,
            files.original_name AS originalName,
            users.username AS owner,
            files.uploaded_at AS uploadedAt
        FROM files
        JOIN users ON files.owner_id = users.id
    `).all() as FileWithOwner[];
}

export function listFilesForUser(ownerId: number): FileWithOwner[] {
    return db.prepare(`
        SELECT
            files.id AS id,
            files.original_name AS originalName,
            users.username AS owner,
            files.uploaded_at AS uploadedAt
        FROM files
        JOIN users ON files.owner_id = users.id
        WHERE files.owner_id = ?
    `).all(ownerId) as FileWithOwner[];
}

export function getFileById(id: number): FileRow | undefined {
    return db.prepare(`
        SELECT *
        FROM files
        WHERE id = ?
    `).get(id) as FileRow | undefined;
}
