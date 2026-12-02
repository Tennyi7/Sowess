import { getDb } from "../src/lib/db/adapter";

async function main() {
  await getDb();
  console.log("[OK] Local SQLite schema migrated and RBAC base roles ensured.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
