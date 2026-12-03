import fs from "node:fs";
import path from "node:path";
import {
  buildD1SchemaAndRolesSql,
  buildD1SyntheticSeedSql,
} from "../src/lib/db/d1-sql-export";

async function main() {
  const args = process.argv.slice(2);
  const mode = args.includes("--seed") ? "seed" : "schema";
  const outIdx = args.indexOf("--out");
  const outPath = outIdx >= 0 ? args[outIdx + 1] : null;

  const sql =
    mode === "seed"
      ? await buildD1SyntheticSeedSql()
      : await buildD1SchemaAndRolesSql();

  if (outPath) {
    const resolved = path.resolve(outPath);
    fs.mkdirSync(path.dirname(resolved), { recursive: true });
    fs.writeFileSync(resolved, sql, "utf8");
    console.log(`[OK] Wrote D1 ${mode} SQL to ${resolved} (${sql.length} bytes)`);
  } else {
    process.stdout.write(sql);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
