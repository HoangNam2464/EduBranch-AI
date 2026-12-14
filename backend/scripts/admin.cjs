const { createInterface } = require("node:readline/promises");
const { Writable } = require("node:stream");
const { Client } = require("pg");
const bcrypt = require("bcrypt");
const { isEmail } = require("class-validator");

async function provision(db, action, email, password) {
  if (!["create", "reset-password"].includes(action)) throw Error("action");
  if (action === "create" && !isEmail(email)) throw Error("email");
  if ([...password].length < 16 || Buffer.byteLength(password) > 72 || !password.trim()) {
    throw Error("length");
  }
  const hash = await bcrypt.hash(password, 12);
  await db.query("BEGIN");
  try {
    await db.query("SELECT pg_advisory_xact_lock(hashtext('edubranch:admin'))");
    const { rows } = await db.query("SELECT id, is_active FROM users WHERE role = 'ADMIN' FOR UPDATE");
    if (action === "create") {
      if (rows.length) throw Error("exists");
      await db.query(
        "INSERT INTO users (email, full_name, role, password_hash) VALUES ($1, 'Admin', 'ADMIN', $2)",
        [email, hash],
      );
    } else {
      if (rows.length !== 1 || !rows[0].is_active) throw Error("ambiguous");
      const id = rows[0].id;
      await db.query("UPDATE users SET password_hash=$1, updated_at=now() WHERE id=$2", [hash, id]);
      await db.query("UPDATE password_reset_tokens SET consumed_at=now() WHERE user_id=$1 AND consumed_at IS NULL", [id]);
      await db.query("UPDATE auth_sessions SET revoked_at=now() WHERE user_id=$1 AND revoked_at IS NULL", [id]);
    }
    await db.query("COMMIT");
  } catch (error) {
    await db.query("ROLLBACK");
    throw error;
  }
}

async function main() {
  const action = process.argv[2];
  if (process.argv.length !== 3 || !["create", "reset-password"].includes(action) ||
      !process.stdin.isTTY || !process.stdout.isTTY) throw Error("usage");
  const env = process.env;
  if (!env.POSTGRES_HOST || !env.POSTGRES_USER || !env.POSTGRES_DB || !env.POSTGRES_PASSWORD) throw Error("config");
  const db = new Client({
    host: env.POSTGRES_HOST, port: Number(env.POSTGRES_PORT || 5432),
    database: env.POSTGRES_DB, user: env.POSTGRES_USER, password: env.POSTGRES_PASSWORD,
  });
  const rl = createInterface({
    input: process.stdin, terminal: true,
    output: new Writable({ write(_chunk, _encoding, done) { done(); } }),
  });
  rl.on("SIGINT", () => rl.close());
  const ask = (label) => {
    process.stdout.write(label);
    return rl.question("");
  };
  try {
    const email = action === "create" ? (await ask("Contact email (hidden): ")).trim().toLowerCase() : null;
    const password = await ask("\nNew admin password (hidden, min 16 characters, max 72 bytes): ");
    if (password !== await ask("\nRepeat password: ")) throw Error("mismatch");
    rl.close();
    await db.connect();
    await provision(db, action, email, password);
    console.log("\nAdmin saved. Username: admin");
  } finally {
    rl.close();
    await db.end();
  }
}

if (require.main === module) {
  main().catch((error) => {
    const reasons = new Map([
      ["usage", "Use an interactive terminal: node scripts/admin.cjs create|reset-password"],
      ["exists", "Admin already exists. Use reset-password."],
      ["ambiguous", "Expected exactly one Admin, active."],
      ["mismatch", "Passwords do not match."],
      ["length", "Use at least 16 characters and at most 72 bytes."],
      ["email", "Invalid contact email."],
    ]);
    console.error("\n" + (reasons.get(error.message) || "Admin operation failed. Check database configuration and account state."));
    process.exitCode = 1;
  });
}
module.exports = { provision };
