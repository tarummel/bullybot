import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll } from "vitest";

// birthdays.ts pulls in config + the database at import time, so give them harmless values.
// Vitest runs this file before each test file loads, so these are set before any import resolves.
const dir = mkdtempSync(join(tmpdir(), "bullybot-test-"));
const dbPath = join(dir, "db.json");
writeFileSync(dbPath, JSON.stringify({ birthdays: {}, createdRoles: {}, reactionRoleMessages: {} }));

// Vitest sets NODE_ENV to "test", which config.ts rejects, so override it here.
process.env.NODE_ENV = "development";
process.env.DISCORD_TOKEN = "test";
process.env.APPLICATION_ID = "test";
process.env.DB_PATH = dbPath;

afterAll(() => {
    rmSync(dir, { recursive: true, force: true });
});
