const path = require("path");
const { execFileSync } = require("child_process");
const { Client } = require("pg");
const config = require("../config/config").development;
const { dbHint } = require("./dbHints");

const root = path.resolve(__dirname, "../..");
const cli = require.resolve("sequelize-cli/lib/sequelize");
const runCli = (...args) => execFileSync(process.execPath, [cli, ...args], { cwd: root, stdio: "inherit" });

const query = async (database, sql, params) => {
  const client = new Client({
    user: config.username,
    password: config.password,
    host: config.host,
    port: config.port,
    database,
  });
  await client.connect();
  try {
    return (await client.query(sql, params)).rows;
  } finally {
    await client.end();
  }
};

const ensureDatabase = async () => {
  const exists = await query("postgres", "SELECT 1 FROM pg_database WHERE datname = $1", [config.database]);
  if (exists.length) return console.log(`Database "${config.database}" already exists`);
  await query("postgres", `CREATE DATABASE "${config.database.replace(/"/g, '""')}"`);
  console.log(`Database "${config.database}" created`);
};

const isSeeded = async () => {
  const [{ seeded }] = await query(
    config.database,
    "SELECT EXISTS (SELECT 1 FROM brands) OR EXISTS (SELECT 1 FROM categories) OR EXISTS (SELECT 1 FROM customers) AS seeded",
  );
  return seeded;
};

(async () => {
  try {
    await ensureDatabase();
    runCli("db:migrate");
    if (await isSeeded()) {
      console.log("Seed data already present, skipping seeders (use npm run db:reset to recreate)");
    } else {
      runCli("db:seed:all");
    }
    console.log("Database is ready");
  } catch (error) {
    if (error.status === undefined) console.error(`\nSetup failed: ${error.message}\nHint: ${dbHint(error)}`);
    process.exit(1);
  }
})();
