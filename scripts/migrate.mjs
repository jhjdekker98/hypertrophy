import Database from 'better-sqlite3';
import { readdir, readFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Resolve paths relative to this script's project root.
const rootDir = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    '..'
);

const migrationsDir = path.join(rootDir, 'migrations');
const dataDir = path.join(rootDir, 'data');
const databasePath = path.join(dataDir, 'hypertrophy.sqlite');

// Ensure the database directory exists.
await mkdir(dataDir, { recursive: true });

// Open (or create) the database.
const db = new Database(databasePath);

// Enable foreign key constraints.
db.pragma('foreign_keys = ON');

// Create the migration history table.
db.exec(`
  CREATE TABLE IF NOT EXISTS schema_migrations (
    filename TEXT PRIMARY KEY,
    checksum TEXT NOT NULL,
    applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
`);

const appliedMigrations = db.prepare(`
  SELECT filename, checksum
  FROM schema_migrations
`);

const recordMigration = db.prepare(`
  INSERT INTO schema_migrations (filename, checksum)
  VALUES (?, ?)
`);

async function migrate() {
    const files = (await readdir(migrationsDir))
        .filter(file => file.endsWith('.sql'))
        .sort((a, b) =>
            a.localeCompare(b, 'en', {
                numeric: true,
                sensitivity: 'base'
            })
        );

    const applied = new Map(
        appliedMigrations.all().map(row => [row.filename, row.checksum])
    );

    console.log(`Database: ${databasePath}`);
    console.log(`Found ${files.length} migration(s).\n`);

    let executed = 0;

    for (const filename of files) {
        const filePath = path.join(migrationsDir, filename);
        const sql = await readFile(filePath, 'utf8');

        const checksum = createHash('sha256')
            .update(sql)
            .digest('hex');

        // Already applied? Verify it hasn't been modified.
        if (applied.has(filename)) {
            if (applied.get(filename) !== checksum) {
                throw new Error(
                    `Migration ${filename} has been modified after execution!`
                );
            }

            console.log(`SKIP  ${filename}`);
            continue;
        }

        console.log(`RUN   ${filename}`);

        // Execute the migration and record it atomically.
        const transaction = db.transaction(() => {
            db.exec(sql);
            recordMigration.run(filename, checksum);
        });

        transaction();

        executed++;
    }

    console.log(`\nMigration complete. Executed ${executed} migration(s).`);
}

try {
    await migrate();
} catch (error) {
    console.error('\nMigration failed:', error);
    process.exitCode = 1;
} finally {
    db.close();
}
