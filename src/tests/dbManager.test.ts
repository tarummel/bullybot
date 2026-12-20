import { mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
// dbManager.ts pulls in config and reads DB_PATH at import time; src/tests/setup.ts (a vitest setupFile) sets those first.
import db, { CreatedRoleTypes, type Database } from "../dbManager";

const emptyDb = (): Database => ({
    birthdays: {},
    createdRoles: {},
    reactionRoleMessages: {},
});

// a scratch folder for the save() tests, so they never touch the file setup.ts created
const scratchDir = mkdtempSync(join(tmpdir(), "bullybot-dbmanager-"));
let scratchCounter = 0;
const scratchFile = () => join(scratchDir, `db-${scratchCounter++}.json`);

afterAll(() => {
    rmSync(scratchDir, { recursive: true, force: true });
});

// db is a module level singleton, so put it back to a clean state before every test
beforeEach(() => {
    db.db = emptyDb();
    db.dirty = false;
    vi.spyOn(console, "log").mockImplementation(() => undefined);
});

afterEach(() => {
    vi.restoreAllMocks();
});

describe("newId", () => {
    it("returns a non empty hex string", () => {
        expect(db.newId()).toMatch(/^[0-9a-f]+$/);
    });

    it("does not repeat across a batch of calls", () => {
        const ids = new Set(Array.from({ length: 500 }, () => db.newId()));
        expect(ids.size).toBe(500);
    });
});

describe("save", () => {
    it("skips the write and returns false when nothing changed", () => {
        db.path = scratchFile();
        expect(db.save()).toBe(false);
        expect(existsSync(db.path)).toBe(false);
    });

    it("writes the database to disk as pretty printed JSON once something changed", () => {
        db.path = scratchFile();
        db.addCreatedRole(CreatedRoleTypes.Birthday, "guild-1", "role-1");

        db.save();

        const raw = readFileSync(db.path, "utf8");
        expect(raw).toBe(JSON.stringify(db.db, null, 2));
        expect(JSON.parse(raw).createdRoles["role-1"]).toEqual({
            id: "role-1",
            type: CreatedRoleTypes.Birthday,
            guildId: "guild-1",
        });
    });

    it("overwrites what was on disk before", () => {
        db.path = scratchFile();
        writeFileSync(db.path, JSON.stringify({ stale: true }));
        db.addBirthday("guild-1", "member-1", "03-14", "Ada", 0);

        db.save();

        const saved = JSON.parse(readFileSync(db.path, "utf8"));
        expect(saved.stale).toBeUndefined();
        expect(Object.keys(saved.birthdays)).toEqual(["member-1"]);
    });

    it("round trips: what was saved can be read back unchanged", () => {
        db.path = scratchFile();
        db.addBirthday("guild-1", "member-1", "03-14", "Ada", -6);
        db.addReactionRoleMessage("msg-1", [{ emoji: "🔥", roleId: "role-1" }]);
        db.addCreatedRole(CreatedRoleTypes.Birthday, "guild-1", "role-2");

        db.save();

        expect(JSON.parse(readFileSync(db.path, "utf8"))).toEqual(db.db);
    });

    it("returns true and clears the dirty flag after a successful write", () => {
        db.path = scratchFile();
        db.addCreatedRole(CreatedRoleTypes.Birthday, "guild-1", "role-1");

        expect(db.save()).toBe(true);
        expect(db.dirty).toBe(false);
    });

    it("does not rewrite the file on a second save when nothing changed in between", () => {
        db.path = scratchFile();
        db.addCreatedRole(CreatedRoleTypes.Birthday, "guild-1", "role-1");
        expect(db.save()).toBe(true);
        rmSync(db.path);

        expect(db.save()).toBe(false);
        expect(existsSync(db.path)).toBe(false);
    });

    it("writes again once something changes after a save", () => {
        db.path = scratchFile();
        db.addCreatedRole(CreatedRoleTypes.Birthday, "guild-1", "role-1");
        db.save();

        db.addCreatedRole(CreatedRoleTypes.Birthday, "guild-1", "role-2");

        expect(db.save()).toBe(true);
        expect(Object.keys(JSON.parse(readFileSync(db.path, "utf8")).createdRoles)).toEqual(["role-1", "role-2"]);
    });

    it("logs the error instead of throwing when the file cannot be written", () => {
        // a directory that does not exist makes writeFileSync fail
        db.path = join(scratchDir, "missing-folder", "db.json");
        db.addCreatedRole(CreatedRoleTypes.Birthday, "guild-1", "role-1");

        expect(() => db.save()).not.toThrow();
        expect(existsSync(db.path)).toBe(false);
    });

    it("returns false and stays dirty when the write fails, so a later save retries", () => {
        db.path = join(scratchDir, "missing-folder", "db.json");
        db.addCreatedRole(CreatedRoleTypes.Birthday, "guild-1", "role-1");

        expect(db.save()).toBe(false);
        expect(db.dirty).toBe(true);

        // the folder is back, so the retry works
        db.path = scratchFile();
        expect(db.save()).toBe(true);
        expect(existsSync(db.path)).toBe(true);
    });
});

describe("birthdays", () => {
    it("addBirthday returns the new record with a generated id", () => {
        const b = db.addBirthday("guild-1", "member-1", "03-14", "Ada", -6);

        expect(b).toEqual({
            id: expect.stringMatching(/^[0-9a-f]+$/),
            memberId: "member-1",
            date: "03-14",
            firstName: "Ada",
            utcTimezoneOffset: -6,
        });
    });

    it("stores the birthday under the member id and marks the db dirty", () => {
        const b = db.addBirthday("guild-1", "member-1", "03-14", "Ada", 0);

        expect(db.getBirthdays()["member-1"]).toBe(b);
        expect(db.dirty).toBe(true);
    });

    it("replaces the existing birthday when the same member is added again", () => {
        db.addBirthday("guild-1", "member-1", "03-14", "Ada", 0);
        const updated = db.addBirthday("guild-1", "member-1", "04-01", "Ada", 2);

        expect(Object.keys(db.getBirthdays())).toEqual(["member-1"]);
        expect(db.getBirthdays()["member-1"]).toBe(updated);
        expect(updated.date).toBe("04-01");
        expect(updated.utcTimezoneOffset).toBe(2);
    });

    it("keeps different members apart", () => {
        db.addBirthday("guild-1", "member-1", "03-14", "Ada", 0);
        db.addBirthday("guild-1", "member-2", "07-04", "Grace", 0);

        expect(Object.keys(db.getBirthdays()).sort()).toEqual(["member-1", "member-2"]);
    });

    it("creates the birthdays collection if the file did not have one", () => {
        db.db = {} as Database;

        db.addBirthday("guild-1", "member-1", "03-14", "Ada", 0);

        expect(db.getBirthdays()["member-1"].firstName).toBe("Ada");
    });

    it("deleteBirthday removes the entry and marks the db dirty", () => {
        db.addBirthday("guild-1", "member-1", "03-14", "Ada", 0);
        db.dirty = false;

        expect(db.deleteBirthday("member-1")).toBe(true);
        expect(db.getBirthdays()["member-1"]).toBeUndefined();
        expect(db.dirty).toBe(true);
    });

    it("deleteBirthday returns false and leaves the db clean for an unknown id", () => {
        db.addBirthday("guild-1", "member-1", "03-14", "Ada", 0);
        db.dirty = false;

        expect(db.deleteBirthday("nobody")).toBe(false);
        expect(Object.keys(db.getBirthdays())).toEqual(["member-1"]);
        expect(db.dirty).toBe(false);
    });

    it("deleteBirthday copes with a missing birthdays collection", () => {
        db.db = {} as Database;

        expect(db.deleteBirthday("member-1")).toBe(false);
        expect(db.dirty).toBe(false);
    });
});

describe("created roles", () => {
    it("addCreatedRole returns the record, keys it by role id and marks the db dirty", () => {
        const role = db.addCreatedRole(CreatedRoleTypes.Birthday, "guild-1", "role-1");

        expect(role).toEqual({ id: "role-1", type: CreatedRoleTypes.Birthday, guildId: "guild-1" });
        expect(db.getCreatedRoles()["role-1"]).toBe(role);
        expect(db.dirty).toBe(true);
    });

    it("creates the createdRoles collection if the file did not have one", () => {
        db.db = {} as Database;

        db.addCreatedRole(CreatedRoleTypes.Birthday, "guild-1", "role-1");

        expect(db.getCreatedRoles()["role-1"]).toBeDefined();
    });

    it("overwrites a role that is added twice with the same id", () => {
        db.addCreatedRole(CreatedRoleTypes.Birthday, "guild-1", "role-1");
        db.addCreatedRole(CreatedRoleTypes.Birthday, "guild-2", "role-1");

        expect(Object.keys(db.getCreatedRoles())).toEqual(["role-1"]);
        expect(db.getCreatedRoles()["role-1"].guildId).toBe("guild-2");
    });

    it("getCreatedRolesByType returns only roles of that type", () => {
        db.addCreatedRole(CreatedRoleTypes.Birthday, "guild-1", "role-1");
        db.addCreatedRole(CreatedRoleTypes.Birthday, "guild-2", "role-2");
        // a role of some other type, written straight into the data
        db.db.createdRoles["role-3"] = { id: "role-3", type: 99 as CreatedRoleTypes, guildId: "guild-1" };

        const birthdayRoles = db.getCreatedRolesByType(CreatedRoleTypes.Birthday);

        expect(birthdayRoles.map((r) => r.id).sort()).toEqual(["role-1", "role-2"]);
    });

    it("getCreatedRolesByType returns an empty list when nothing matches", () => {
        expect(db.getCreatedRolesByType(CreatedRoleTypes.Birthday)).toEqual([]);
    });

    it("getGuildBirthdayRole finds the role for a guild", () => {
        db.addCreatedRole(CreatedRoleTypes.Birthday, "guild-1", "role-1");
        db.addCreatedRole(CreatedRoleTypes.Birthday, "guild-2", "role-2");

        expect(db.getGuildBirthdayRole("guild-2")).toEqual({
            id: "role-2",
            type: CreatedRoleTypes.Birthday,
            guildId: "guild-2",
        });
    });

    it("getGuildBirthdayRole returns null for a guild without a role", () => {
        db.addCreatedRole(CreatedRoleTypes.Birthday, "guild-1", "role-1");

        expect(db.getGuildBirthdayRole("guild-9")).toBeNull();
        expect(emptyDbRole()).toBeNull();
    });

    it("deleteCreatedRole removes the role and marks the db dirty", () => {
        db.addCreatedRole(CreatedRoleTypes.Birthday, "guild-1", "role-1");
        db.dirty = false;

        expect(db.deleteCreatedRole("role-1")).toBe(true);
        expect(db.getCreatedRoles()["role-1"]).toBeUndefined();
        expect(db.dirty).toBe(true);
    });

    it("deleteCreatedRole returns false and leaves the db clean for an unknown id", () => {
        expect(db.deleteCreatedRole("nope")).toBe(false);
        expect(db.dirty).toBe(false);
    });

    it("deleteCreatedRole copes with a missing createdRoles collection", () => {
        db.db = {} as Database;

        expect(db.deleteCreatedRole("role-1")).toBe(false);
    });
});

// getGuildBirthdayRole on a database that has no roles at all
function emptyDbRole() {
    db.db = emptyDb();
    return db.getGuildBirthdayRole("guild-1");
}

describe("reaction role messages", () => {
    const roles = [
        { emoji: "🔥", roleId: "role-1" },
        { emoji: "💧", roleId: "role-2" },
    ];

    it("addReactionRoleMessage returns the record, stores it by message id and marks the db dirty", () => {
        const msg = db.addReactionRoleMessage("msg-1", roles);

        expect(msg).toEqual({ id: "msg-1", reactionRoles: roles });
        expect(db.getReactionRoleMessage("msg-1")).toBe(msg);
        expect(db.dirty).toBe(true);
    });

    it("getAllReactionRoleMessages returns every stored message", () => {
        db.addReactionRoleMessage("msg-1", roles);
        db.addReactionRoleMessage("msg-2", []);

        expect(Object.keys(db.getAllReactionRoleMessages()).sort()).toEqual(["msg-1", "msg-2"]);
    });

    it("getReactionRoleMessage returns undefined for an unknown message", () => {
        expect(db.getReactionRoleMessage("nope")).toBeUndefined();
    });

    it("creates the reactionRoleMessages collection if the file did not have one", () => {
        db.db = {} as Database;

        db.addReactionRoleMessage("msg-1", roles);

        expect(db.getReactionRoleMessage("msg-1").reactionRoles).toEqual(roles);
    });

    it("replaces a message that is added twice with the same id", () => {
        db.addReactionRoleMessage("msg-1", roles);
        db.addReactionRoleMessage("msg-1", [{ emoji: "🌱", roleId: "role-3" }]);

        expect(db.getReactionRoleMessage("msg-1").reactionRoles).toEqual([{ emoji: "🌱", roleId: "role-3" }]);
    });

    it("deleteReactionRoleMessage removes the message and marks the db dirty", () => {
        db.addReactionRoleMessage("msg-1", roles);
        db.dirty = false;

        expect(db.deleteReactionRoleMessage("msg-1")).toBe(true);
        expect(db.getReactionRoleMessage("msg-1")).toBeUndefined();
        expect(db.dirty).toBe(true);
    });

    it("deleteReactionRoleMessage returns false and leaves the db clean for an unknown id", () => {
        expect(db.deleteReactionRoleMessage("nope")).toBe(false);
        expect(db.dirty).toBe(false);
    });

    it("deleteReactionRoleMessage copes with a missing collection", () => {
        db.db = {} as Database;

        expect(db.deleteReactionRoleMessage("msg-1")).toBe(false);
    });
});

describe("reaction roles on a message", () => {
    beforeEach(() => {
        db.addReactionRoleMessage("msg-1", [{ emoji: "🔥", roleId: "role-1" }]);
        db.dirty = false;
    });

    it("addReactionRole returns the new pairing and appends it to the message", () => {
        const rr = db.addReactionRole("msg-1", "💧", "role-2");

        expect(rr).toEqual({ emoji: "💧", roleId: "role-2" });
        expect(db.getReactionRoleMessage("msg-1").reactionRoles).toEqual([
            { emoji: "🔥", roleId: "role-1" },
            { emoji: "💧", roleId: "role-2" },
        ]);
        expect(db.dirty).toBe(true);
    });

    it("addReactionRole keeps adding without touching earlier entries", () => {
        db.addReactionRole("msg-1", "💧", "role-2");
        db.addReactionRole("msg-1", "🌱", "role-3");

        expect(db.getReactionRoleMessage("msg-1").reactionRoles.map((r) => r.emoji)).toEqual(["🔥", "💧", "🌱"]);
    });

    it("addReactionRole only changes the message it was given", () => {
        db.addReactionRoleMessage("msg-2", []);

        db.addReactionRole("msg-1", "💧", "role-2");

        expect(db.getReactionRoleMessage("msg-2").reactionRoles).toEqual([]);
    });

    // rrAdd checks that the message exists before calling this, so it is a caller error rather than a case to handle
    it("addReactionRole throws for a message that does not exist", () => {
        expect(() => db.addReactionRole("nope", "💧", "role-2")).toThrow(TypeError);
        expect(db.dirty).toBe(false);
    });

    it("deleteReactionRole returns true when the emoji is on the message", () => {
        expect(db.deleteReactionRole("msg-1", "🔥")).toBe(true);
    });

    it("deleteReactionRole returns false when the emoji is not on the message", () => {
        expect(db.deleteReactionRole("msg-1", "🌱")).toBe(false);
        expect(db.getReactionRoleMessage("msg-1").reactionRoles).toHaveLength(1);
        expect(db.dirty).toBe(false);
    });

    it("deleteReactionRole returns false and leaves the db clean for a message that does not exist", () => {
        expect(db.deleteReactionRole("nope", "🔥")).toBe(false);
        expect(db.dirty).toBe(false);
    });

    it("deleteReactionRole actually removes the reaction role from the message", () => {
        db.addReactionRole("msg-1", "💧", "role-2");

        db.deleteReactionRole("msg-1", "🔥");

        expect(db.getReactionRoleMessage("msg-1").reactionRoles).toEqual([{ emoji: "💧", roleId: "role-2" }]);
    });

    it("deleteReactionRole removes the matching entry from the middle of the list", () => {
        db.addReactionRole("msg-1", "💧", "role-2");
        db.addReactionRole("msg-1", "🌱", "role-3");

        db.deleteReactionRole("msg-1", "💧");

        expect(db.getReactionRoleMessage("msg-1").reactionRoles.map((r) => r.emoji)).toEqual(["🔥", "🌱"]);
    });

    it("deleteReactionRole can empty a message and leaves the message itself in place", () => {
        db.deleteReactionRole("msg-1", "🔥");

        expect(db.getReactionRoleMessage("msg-1")).toEqual({ id: "msg-1", reactionRoles: [] });
    });

    it("deleteReactionRole only removes from the message it was given", () => {
        db.addReactionRoleMessage("msg-2", [{ emoji: "🔥", roleId: "role-9" }]);

        db.deleteReactionRole("msg-1", "🔥");

        expect(db.getReactionRoleMessage("msg-2").reactionRoles).toEqual([{ emoji: "🔥", roleId: "role-9" }]);
    });

    it("deleteReactionRole marks the db dirty so the removal gets saved", () => {
        db.deleteReactionRole("msg-1", "🔥");

        expect(db.dirty).toBe(true);
    });

    it("a removed reaction role stays gone after save and reload", () => {
        db.path = scratchFile();
        db.addReactionRole("msg-1", "💧", "role-2");
        db.dirty = false;

        db.deleteReactionRole("msg-1", "🔥");
        expect(db.save()).toBe(true);

        const saved = JSON.parse(readFileSync(db.path, "utf8"));
        expect(saved.reactionRoleMessages["msg-1"].reactionRoles).toEqual([{ emoji: "💧", roleId: "role-2" }]);
    });
});
