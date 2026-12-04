import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { resolve, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const cluster = join(root, ".local-pg");
const bin = process.env.HABITAT_PG_BIN || "C:/Program Files/PostgreSQL/18/bin";
if (!existsSync(join(cluster, "HABITAT_ISOLATED_CLUSTER")))
  throw new Error(
    "Start scripts/start-postgres.ps1 first; no owned cluster exists.",
  );
function psql(sql, db = "habitat_integration") {
  const out = spawnSync(
    join(bin, "psql.exe"),
    [
      "-X",
      "-h",
      "127.0.0.1",
      "-p",
      "55441",
      "-U",
      "habitat_local",
      "-d",
      db,
      "-v",
      "ON_ERROR_STOP=1",
      "-At",
    ],
    { input: sql, encoding: "utf8" },
  );
  if (out.status !== 0) throw new Error(out.stderr || out.stdout);
  return out.stdout.trim();
}
const actual = psql("show data_directory;", "postgres")
  .replaceAll("\\", "/")
  .toLowerCase();
if (actual !== cluster.replaceAll("\\", "/").toLowerCase())
  throw new Error(
    "Port 55441 belongs to another cluster; refusing all changes.",
  );
if (
  psql(
    "select count(*) from pg_database where datname='habitat_integration'",
    "postgres",
  ) === "0"
)
  psql("create database habitat_integration;", "postgres");
psql(readFileSync(join(root, "tests/integration/bootstrap.sql"), "utf8"));
psql(
  "create table if not exists public.habitat_local_migrations(name text primary key); revoke all on public.habitat_local_migrations from public,anon,authenticated;",
);
const migrations = readdirSync(join(root, "supabase/migrations"))
  .filter((x) => x.endsWith(".sql"))
  .sort();
if (!migrations.length) throw new Error("No CLI-generated migration found");
for (const name of migrations) {
  if (!/^\d+_[a-z_]+\.sql$/.test(name))
    throw new Error("Unexpected migration filename");
  if (
    psql(
      `select count(*) from public.habitat_local_migrations where name='${name}'`,
    ) === "0"
  )
    psql(
      `begin;\n${readFileSync(join(root, "supabase/migrations", name), "utf8")}\ninsert into public.habitat_local_migrations values('${name}');\ncommit;`,
    );
}
if (existsSync(join(root, "supabase/seed.sql")))
  psql(readFileSync(join(root, "supabase/seed.sql"), "utf8"));
psql(readFileSync(join(root, "tests/integration/rls.sql"), "utf8"));
console.log(
  "PASS: isolated PostgreSQL schema, RLS, ownership, role escalation, transitions, and Storage tests.",
);
