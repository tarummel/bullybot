import { describe, it } from "node:test";
import assert from "node:assert/strict";
import type { Client, Guild, GuildScheduledEvent } from "discord.js";

// events.ts pulls in config at import time, so give it harmless values first.
// require() (not import) so this runs before the module loads instead of being hoisted above it.
process.env.NODE_ENV = "development";
process.env.DISCORD_TOKEN = "test";
process.env.APPLICATION_ID = "test";
process.env.DB_PATH = "../db.json";

const {
    EVENT_CHECK_INTERVAL_MINUTES,
    EventNotifier,
    REMINDER_GRACE_MS,
    START_GRACE_MS,
    buildPingMessages,
    decideEventAction,
    formatReminderText,
    formatStartText,
    minutesUntil,
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- must run after the env vars above are set; an import would be hoisted above them
} = require("../events") as typeof import("../events");

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const START = Date.UTC(2026, 11, 20, 20, 0, 0); // 2026-12-20 20:00 UTC
const WITH_REMINDER = { enableReminder: true, leadMinutes: 30 };
const WITHOUT_REMINDER = { enableReminder: false, leadMinutes: 30 };

describe("decideEventAction", () => {
    it("does nothing while the reminder is still far off", () => {
        assert.equal(decideEventAction(START, START - 2 * HOUR, WITH_REMINDER), "none");
        assert.equal(decideEventAction(START, START - 30 * MINUTE - 1, WITH_REMINDER), "none");
    });

    it("reminds from the lead time on", () => {
        assert.equal(decideEventAction(START, START - 30 * MINUTE, WITH_REMINDER), "remind");
        assert.equal(decideEventAction(START, START - 29 * MINUTE, WITH_REMINDER), "remind");
    });

    it("honors a custom lead time", () => {
        assert.equal(decideEventAction(START, START - 10 * MINUTE, { enableReminder: true, leadMinutes: 10 }), "remind");
        assert.equal(decideEventAction(START, START - 30 * MINUTE, { enableReminder: true, leadMinutes: 10 }), "none");
    });

    it("still reminds when a check is late, but not once the grace period is over", () => {
        assert.equal(decideEventAction(START, START - 30 * MINUTE + REMINDER_GRACE_MS, WITH_REMINDER), "remind");
        assert.equal(decideEventAction(START, START - 30 * MINUTE + REMINDER_GRACE_MS + 1, WITH_REMINDER), "none");
        assert.equal(decideEventAction(START, START - 5 * MINUTE, WITH_REMINDER), "none");
    });

    it("never reminds when the reminder is off", () => {
        assert.equal(decideEventAction(START, START - 30 * MINUTE, WITHOUT_REMINDER), "none");
    });

    it("starts from the start time on, but not long after", () => {
        assert.equal(decideEventAction(START, START, WITHOUT_REMINDER), "start");
        assert.equal(decideEventAction(START, START + START_GRACE_MS, WITHOUT_REMINDER), "start");
        assert.equal(decideEventAction(START, START + START_GRACE_MS + 1, WITHOUT_REMINDER), "none");
    });

    it("prefers the start over a reminder once the start time has been reached", () => {
        assert.equal(decideEventAction(START, START, { enableReminder: true, leadMinutes: 1 }), "start");
        assert.equal(decideEventAction(START, START + MINUTE, WITH_REMINDER), "start");
    });

    it("covers a whole check interval, so no tick can miss a window", () => {
        assert.ok(REMINDER_GRACE_MS > EVENT_CHECK_INTERVAL_MINUTES * MINUTE);
        assert.ok(START_GRACE_MS > EVENT_CHECK_INTERVAL_MINUTES * MINUTE);
    });
});

describe("minutesUntil", () => {
    it("rounds to the nearest minute and never goes below 1", () => {
        assert.equal(minutesUntil(START, START - 30 * MINUTE), 30);
        assert.equal(minutesUntil(START, START - 27 * MINUTE - 20 * 1000), 27);
        assert.equal(minutesUntil(START, START - 10 * 1000), 1);
    });
});

describe("message text", () => {
    it("matches the requested reminder wording", () => {
        assert.equal(formatReminderText("Movie Night", 30), "The Movie Night event will start in 30 minutes!");
    });

    it("uses the singular for one minute", () => {
        assert.equal(formatReminderText("Movie Night", 1), "The Movie Night event will start in 1 minute!");
    });

    it("has a start message", () => {
        assert.equal(formatStartText("Movie Night"), "The Movie Night event is starting now!");
    });
});

describe("buildPingMessages", () => {
    it("puts everyone in one message when it fits", () => {
        const messages = buildPingMessages("Hello!", ["1", "22", "333"]);
        assert.deepEqual(messages, [{ content: "Hello! <@1> <@22> <@333>", userIds: ["1", "22", "333"] }]);
    });

    it("splits into several messages under the 2000 character limit and loses nobody", () => {
        const ids = Array.from({ length: 300 }, (_, i) => `10000000000000${String(i).padStart(5, "0")}`);
        const messages = buildPingMessages("The Big event will start in 30 minutes!", ids);

        assert.ok(messages.length > 1);
        for (const m of messages) {
            assert.ok(m.content.length <= 2000, `message of ${m.content.length} chars`);
            assert.ok(m.userIds.length <= 100, "allowedMentions.users is capped at 100");
        }
        assert.ok(messages[0].content.startsWith("The Big event"));
        assert.ok(!messages[1].content.startsWith("The Big event"));
        assert.deepEqual(messages.flatMap(m => m.userIds), ids);
        for (const m of messages) {
            for (const id of m.userIds) {
                assert.ok(m.content.includes(`<@${id}>`));
            }
        }
    });
});

// ---- EventNotifier against a fake clock and fake Discord objects

class FakeClock {
    nowMs: number;

    constructor(nowMs: number) {
        this.nowMs = nowMs;
    }

    now = () => this.nowMs;
}

/**
 * Plays the cron job: runs tick() at every check mark (every EVENT_CHECK_INTERVAL_MINUTES) from now up to and
 * including `untilMs`, with the clock set to each mark.
 */
async function runTicks(clock: FakeClock, notifier: { tick(): Promise<void> }, untilMs: number) {
    const step = EVENT_CHECK_INTERVAL_MINUTES * MINUTE;
    let at = Math.ceil(clock.nowMs / step) * step;
    while (at <= untilMs) {
        clock.nowMs = at;
        await notifier.tick();
        at += step;
    }
    clock.nowMs = untilMs;
}

const SCHEDULED = 1;
const ACTIVE = 2;
const CANCELED = 4;

class FakeEvent {
    id: string;
    guildId = "guild1";
    name: string;
    scheduledStartTimestamp: number;
    status = SCHEDULED;
    subscribers: string[];
    failStart = false;
    setStatusCalls: number[] = [];

    constructor(opts: { id: string; name?: string; startMs: number; subscribers?: string[] }) {
        this.id = opts.id;
        this.name = opts.name ?? "Movie Night";
        this.scheduledStartTimestamp = opts.startMs;
        this.subscribers = opts.subscribers ?? ["111", "222", "333"];
    }

    isScheduled() {
        return this.status === SCHEDULED;
    }

    async setStatus(status: number) {
        if (this.failStart) {
            throw new Error("Missing Permissions");
        }
        this.status = status;
        this.setStatusCalls.push(status);
    }

    async fetchSubscribers() {
        return new Map(this.subscribers.map(id => [id, { user: { id } }]));
    }
}

type SentMessage = { content: string; allowedMentions: { parse: string[]; users: string[] } };

function setup(events: FakeEvent[], options = WITH_REMINDER, nowMs = START - 2 * HOUR) {
    const clock = new FakeClock(nowMs);
    const sent: SentMessage[] = [];
    const channel = { send: async (m: SentMessage) => { sent.push(m); } };
    const onDiscord = new Map(events.map(e => [e.id, e]));
    const guild = {
        id: "guild1",
        systemChannel: channel,
        channels: { cache: { find: () => undefined } },
        scheduledEvents: {
            fetch: async (arg?: { guildScheduledEvent: string }) => {
                if (!arg) {
                    return new Map(onDiscord);
                }
                const event = onDiscord.get(arg.guildScheduledEvent);
                if (!event) {
                    throw new Error("Unknown Guild Scheduled Event");
                }
                return event;
            },
        },
    };
    const client = { guilds: { cache: new Map([["guild1", guild]]) } } as unknown as Client;
    const notifier = new EventNotifier(client, options, { now: clock.now });
    return {
        clock,
        sent,
        notifier,
        onDiscord,
        guild: guild as unknown as Guild,
        track: (e: FakeEvent) => notifier.track(e as unknown as GuildScheduledEvent),
    };
}

describe("EventNotifier", () => {
    it("loads events at startup and does nothing until a check runs", async () => {
        const { notifier, sent, guild } = setup([new FakeEvent({ id: "a", startMs: START })]);

        await notifier.syncGuild(guild);

        assert.equal(notifier.trackedCount, 1);
        assert.equal(sent.length, 0);
    });

    it("sends the reminder at the lead time and the start ping at the start time, each once", async () => {
        const event = new FakeEvent({ id: "a", startMs: START });
        const { notifier, clock, sent, guild } = setup([event]);
        await notifier.syncGuild(guild);

        await runTicks(clock, notifier, START - 30 * MINUTE - 1);
        assert.equal(sent.length, 0);

        await runTicks(clock, notifier, START - 30 * MINUTE);
        assert.equal(sent.length, 1);
        assert.equal(sent[0].content, "The Movie Night event will start in 30 minutes! <@111> <@222> <@333>");
        assert.deepEqual(sent[0].allowedMentions, { parse: [], users: ["111", "222", "333"] });
        assert.deepEqual(event.setStatusCalls, []);

        await runTicks(clock, notifier, START - 1);
        assert.equal(sent.length, 1);

        await runTicks(clock, notifier, START);
        assert.deepEqual(event.setStatusCalls, [ACTIVE]);
        assert.equal(sent.length, 2);
        assert.equal(sent[1].content, "The Movie Night event is starting now! <@111> <@222> <@333>");

        await runTicks(clock, notifier, START + DAY);
        assert.equal(sent.length, 2);
    });

    it("acts at the first check after an event time that isn't on a minute mark", async () => {
        const startMs = START + 7 * MINUTE + 20 * 1000; // 20:07:20
        const event = new FakeEvent({ id: "a", startMs });
        const { notifier, clock, sent, guild } = setup([event]);
        await notifier.syncGuild(guild);

        await runTicks(clock, notifier, startMs - 30 * MINUTE + MINUTE); // up to 19:38:20
        assert.equal(sent.length, 1); // the 19:38 check
        assert.ok(sent[0].content.startsWith("The Movie Night event will start in 29 minutes!")); // 29m20s left at 19:38

        await runTicks(clock, notifier, startMs - 1);
        assert.equal(sent.length, 1);

        await runTicks(clock, notifier, startMs + MINUTE); // the 20:08 check
        assert.equal(sent.length, 2);
        assert.ok(sent[1].content.includes("is starting now"));
        assert.deepEqual(event.setStatusCalls, [ACTIVE]);
    });

    it("skips the reminder when the reminder flag is off", async () => {
        const event = new FakeEvent({ id: "a", startMs: START });
        const { notifier, clock, sent, guild } = setup([event], WITHOUT_REMINDER);
        await notifier.syncGuild(guild);

        await runTicks(clock, notifier, START);

        assert.equal(sent.length, 1);
        assert.ok(sent[0].content.includes("is starting now"));
    });

    it("only sends the start ping for an event created inside the lead window", async () => {
        const event = new FakeEvent({ id: "a", startMs: START });
        const { notifier, clock, sent, guild } = setup([event], WITH_REMINDER, START - 10 * MINUTE);
        await notifier.syncGuild(guild);

        await runTicks(clock, notifier, START);

        assert.equal(sent.length, 1);
        assert.ok(sent[0].content.includes("is starting now"));
    });

    it("picks up an event created later through track()", async () => {
        const { notifier, clock, sent, track, onDiscord } = setup([]);
        assert.equal(notifier.trackedCount, 0);

        const created = new FakeEvent({ id: "new", startMs: START });
        onDiscord.set(created.id, created);
        track(created);
        await runTicks(clock, notifier, START);

        assert.equal(sent.length, 2);
    });

    it("follows a changed start time", async () => {
        const event = new FakeEvent({ id: "a", startMs: START });
        const { notifier, clock, sent, guild, track } = setup([event]);
        await notifier.syncGuild(guild);

        event.scheduledStartTimestamp = START + HOUR;
        track(event);
        assert.equal(notifier.trackedCount, 1);

        await runTicks(clock, notifier, START + 30 * MINUTE);
        assert.equal(sent.length, 1); // only the new reminder (at START + 30 min), nothing at the old times
        assert.ok(sent[0].content.includes("will start in 30 minutes"));

        await runTicks(clock, notifier, START + HOUR);
        assert.equal(sent.length, 2);
        assert.ok(sent[1].content.includes("is starting now"));
    });

    it("does not repeat a ping when an event is edited without changing its time", async () => {
        const event = new FakeEvent({ id: "a", startMs: START });
        const { notifier, clock, sent, guild, track } = setup([event]);
        await notifier.syncGuild(guild);

        await runTicks(clock, notifier, START - 30 * MINUTE);
        assert.equal(sent.length, 1);

        event.name = "Renamed";
        track(event); // e.g. a rename, or a resync after a reconnect
        await notifier.syncGuild(guild);
        await runTicks(clock, notifier, START);

        assert.equal(sent.length, 2);
        assert.ok(sent[1].content.startsWith("The Renamed event is starting now"));
    });

    it("stops watching an event that is deleted", async () => {
        const event = new FakeEvent({ id: "a", startMs: START });
        const { notifier, clock, sent, guild } = setup([event]);
        await notifier.syncGuild(guild);

        notifier.untrack("a");
        assert.equal(notifier.trackedCount, 0);
        await runTicks(clock, notifier, START + HOUR);

        assert.equal(sent.length, 0);
    });

    it("stops watching an event that is cancelled or started by hand", async () => {
        const event = new FakeEvent({ id: "a", startMs: START });
        const { notifier, clock, sent, guild, track } = setup([event]);
        await notifier.syncGuild(guild);

        event.status = CANCELED;
        track(event);
        assert.equal(notifier.trackedCount, 0);
        await runTicks(clock, notifier, START + HOUR);

        assert.equal(sent.length, 0);
    });

    it("checks Discord before acting and skips an event cancelled without us hearing about it", async () => {
        const event = new FakeEvent({ id: "a", startMs: START });
        const { notifier, clock, sent, guild } = setup([event]);
        await notifier.syncGuild(guild);

        event.status = CANCELED; // no update reached the notifier
        await runTicks(clock, notifier, START);

        assert.equal(sent.length, 0);
        assert.deepEqual(event.setStatusCalls, []);
        assert.equal(notifier.trackedCount, 0); // and it noticed
    });

    it("skips an event deleted without us hearing about it", async () => {
        const event = new FakeEvent({ id: "a", startMs: START });
        const { notifier, clock, sent, guild, onDiscord } = setup([event]);
        await notifier.syncGuild(guild);

        onDiscord.delete("a");
        await runTicks(clock, notifier, START);

        assert.equal(sent.length, 0);
    });

    it("drops events that no longer exist on Discord when resyncing", async () => {
        const { notifier, guild, onDiscord } = setup([
            new FakeEvent({ id: "a", startMs: START }),
            new FakeEvent({ id: "b", startMs: START + HOUR }),
        ]);
        await notifier.syncGuild(guild);
        assert.equal(notifier.trackedCount, 2);

        onDiscord.delete("a");
        await notifier.syncGuild(guild);

        assert.equal(notifier.trackedCount, 1);
    });

    it("still pings when starting the event fails", async () => {
        const event = new FakeEvent({ id: "a", startMs: START });
        event.failStart = true;
        const { notifier, clock, sent, guild } = setup([event], WITHOUT_REMINDER);
        await notifier.syncGuild(guild);

        await runTicks(clock, notifier, START);

        assert.equal(sent.length, 1);
    });

    it("sends nothing when nobody is interested, but still starts the event", async () => {
        const event = new FakeEvent({ id: "a", startMs: START, subscribers: [] });
        const { notifier, clock, sent, guild } = setup([event]);
        await notifier.syncGuild(guild);

        await runTicks(clock, notifier, START);

        assert.equal(sent.length, 0);
        assert.deepEqual(event.setStatusCalls, [ACTIVE]);
    });

    it("never lets an event name ping @everyone", async () => {
        const event = new FakeEvent({ id: "a", startMs: START, name: "@everyone party" });
        const { notifier, clock, sent, guild } = setup([event], WITHOUT_REMINDER);
        await notifier.syncGuild(guild);

        await runTicks(clock, notifier, START);

        assert.equal(sent.length, 1);
        assert.deepEqual(sent[0].allowedMentions.parse, []);
        assert.deepEqual(sent[0].allowedMentions.users, ["111", "222", "333"]);
    });

    it("leaves events that are far from starting alone, however many checks run", async () => {
        const event = new FakeEvent({ id: "a", startMs: START + 60 * DAY });
        const { notifier, clock, sent, guild } = setup([event]);
        await notifier.syncGuild(guild);

        await runTicks(clock, notifier, START + 2 * DAY);

        assert.equal(sent.length, 0);
        assert.equal(notifier.trackedCount, 1);
    });

    it("forgets events once they are too far in the past to announce", async () => {
        const event = new FakeEvent({ id: "a", startMs: START });
        const { notifier, clock, guild } = setup([event], WITH_REMINDER, START + HOUR);
        await notifier.syncGuild(guild);
        assert.equal(notifier.trackedCount, 1);

        await runTicks(clock, notifier, START + HOUR + 5 * MINUTE);

        assert.equal(notifier.trackedCount, 0);
    });

    it("keeps events of other guilds when one guild is untracked", async () => {
        const { notifier, guild, track } = setup([new FakeEvent({ id: "a", startMs: START })]);
        await notifier.syncGuild(guild);
        const other = new FakeEvent({ id: "z", startMs: START });
        other.guildId = "guild2";
        track(other);
        assert.equal(notifier.trackedCount, 2);

        notifier.untrackGuild("guild2");

        assert.equal(notifier.trackedCount, 1);
    });
});
