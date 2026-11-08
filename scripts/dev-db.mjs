// Yerel gelistirme Postgres'i (Docker gerektirmez). Kullanim: npm run db:local
import EmbeddedPostgres from "embedded-postgres";
import fs from "node:fs";

const dir = ".local-pg";
const pg = new EmbeddedPostgres({
  databaseDir: dir,
  user: "perseus",
  password: "perseus",
  port: 54329,
  persistent: true,
  initdbFlags: ["--locale=C", "--encoding=UTF8"],
});
if (!fs.existsSync(`${dir}/PG_VERSION`)) await pg.initialise();
await pg.start();
try { await pg.createDatabase("perseus"); } catch {}
console.log("Postgres hazir: postgresql://perseus:perseus@localhost:54329/perseus");
const stop = async () => { await pg.stop(); process.exit(0); };
process.on("SIGINT", stop); process.on("SIGTERM", stop);
setInterval(() => {}, 1 << 30);
