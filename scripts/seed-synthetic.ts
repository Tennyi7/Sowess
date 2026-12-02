import { getDb } from "../src/lib/db/adapter";
import { seedSyntheticCatalogue } from "../src/lib/db/seed-data";

async function main() {
  const db = await getDb();
  const res = await seedSyntheticCatalogue(db);
  console.log(`[OK] Synthetic seed complete: insertedProducts=${res.insertedProducts}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
