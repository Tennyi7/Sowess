import fs from "node:fs";
import path from "node:path";
import { createMemoryDbForTest, getDb } from "../src/lib/db/adapter";
import { exportDatabaseSnapshot, restoreDatabaseSnapshot } from "../src/lib/db/backup";

/**
 * Exports the local SQLite database to ./backups/ (gitignored) and immediately verifies
 * restore integrity into a fresh in-memory SQLite DB with PRAGMA foreign_key_check.
 */
async function main() {
  process.env.USE_LOCAL_SQLITE = "true";
  const db = await getDb();
  const snapshot = await exportDatabaseSnapshot(db);

  const backupsDir = path.resolve(process.cwd(), "backups");
  fs.mkdirSync(backupsDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const outPath = path.join(backupsDir, `sowess-backup-${stamp}.json`);
  fs.writeFileSync(outPath, JSON.stringify(snapshot, null, 2), "utf8");

  // Verify restore into a brand-new database
  const testDb = await createMemoryDbForTest();
  const verify = await restoreDatabaseSnapshot(testDb, snapshot);
  if (verify.fkViolations !== 0) {
    throw new Error(`Backup verification failed: ${verify.fkViolations} FK violations`);
  }

  console.log(
    `[OK] Backup saved to ${outPath} (${fs.statSync(outPath).size} bytes). Verified restore: ${verify.restoredRows} rows, fk_violations=${verify.fkViolations}.`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
