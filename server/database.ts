import Database from 'better-sqlite3';
import path from 'node:path';
import fs from 'node:fs';

const databasePath = path.resolve(
    process.cwd(),
    'data/hypertrophy.sqlite'
);

// Avoid accidentally creating an empty database if migrations haven't run.
if (!fs.existsSync(databasePath)) {
    throw new Error(
        `Database not found: ${databasePath}. Run your migrations first.`
    );
}

const db = new Database(databasePath);

// Enable foreign key constraints.
db.pragma('foreign_keys = ON');

export default db;
