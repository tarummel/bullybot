import { Client, Events, Guild, GuildScheduledEvent, GuildScheduledEventStatus } from "discord.js";
import cron from "node-cron";
import { config } from "./config";
import helpers from "./helpers";

// ---- Pure helpers: no Discord, config or clock dependence, so they are unit-testable.

const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * MINUTE_MS;
const DISCORD_MESSAGE_LIMIT = 2000;
// Discord returns at most 100 interested users per request; we only read the first page
const MAX_SUBSCRIBERS = 100;

// How often the in-memory event list is checked. Reminders and starts go out at the first check
// after their time, so they can be up to this late.
export const EVENT_CHECK_INTERVAL_MINUTES = 1;

// How late an action may still run: one full check interval plus a minute of slack. Past that, a
// bot that was offline (or just learned about an event) stays quiet instead of announcing something
// stale.
export const REMINDER_GRACE_MS = (EVENT_CHECK_INTERVAL_MINUTES + 1) * MINUTE_MS;
export const START_GRACE_MS = (EVENT_CHECK_INTERVAL_MINUTES + 1) * MINUTE_MS;

export type EventAction = "remind" | "start" | "none";

export type EventTimingOptions = {
    enableReminder: boolean;
    leadMinutes: number;
};

/**
 * What to do about a scheduled event right now, given when it starts. "start" means the start time
 * has been reached; "remind" means the lead time has been reached but the event hasn't started.
 * Anything that is too early, or too late to still be worth announcing, is "none".
 */
export function decideEventAction(startMs: number, nowMs: number, options: EventTimingOptions): EventAction {
    if (nowMs >= startMs) {
        return nowMs - startMs <= START_GRACE_MS ? "start" : "none";
    }

    if (!options.enableReminder) {
        return "none";
    }

    const remindAtMs = startMs - options.leadMinutes * MINUTE_MS;
    return nowMs >= remindAtMs && nowMs - remindAtMs <= REMINDER_GRACE_MS ? "remind" : "none";
}

/** Whole minutes until the event starts, never less than 1. */
export function minutesUntil(startMs: number, nowMs: number): number {
    return Math.max(1, Math.round((startMs - nowMs) / MINUTE_MS));
}

export function formatReminderText(eventName: string, minutes: number): string {
    const unit = minutes === 1 ? "minute" : "minutes";
    return `The ${eventName} event will start in ${minutes} ${unit}!`;
}

export function formatStartText(eventName: string): string {
    return `The ${eventName} event is starting now!`;
}

export type PingMessage = {
    content: string;
    userIds: string[];
};

/**
 * Appends a <@id> mention for every user to `text`, splitting across several messages when
 * everything wouldn't fit in one. Only the first message carries `text`.
 */
export function buildPingMessages(text: string, userIds: string[]): PingMessage[] {
    const messages: PingMessage[] = [];
    let content = text;
    let ids: string[] = [];

    for (const id of userIds) {
        const mention = `<@${id}>`;
        if (content.length + 1 + mention.length > DISCORD_MESSAGE_LIMIT) {
            messages.push({ content, userIds: ids });
            content = mention;
            ids = [id];
        } else {
            content += ` ${mention}`;
            ids.push(id);
        }
    }

    messages.push({ content, userIds: ids });
    return messages;
}

// ---- Notifier: keeps an in-memory list of upcoming events and checks it on a schedule

// The clock is injectable so tests don't have to wait in real time
export type NotifierDeps = {
    now: () => number;
};

const defaultDeps: NotifierDeps = {
    now: () => Date.now(),
};

type TrackedEvent = {
    guildId: string;
    startMs: number;
};

export class EventNotifier {
    private client: Client;
    private options: EventTimingOptions;
    private deps: NotifierDeps;
    // eventId -> the events that haven't started yet. Kept current from Discord's event updates,
    // so checking it never needs a request to Discord.
    private tracked = new Map<string, TrackedEvent>();
    // key -> event start time. Remembers what was already announced so a resync or an unrelated
    // edit to an event can't announce it twice. In memory only: after a restart, the grace
    // windows above are what keep stale events quiet.
    private fired = new Map<string, number>();

    constructor(client: Client, options: EventTimingOptions, deps: NotifierDeps = defaultDeps) {
        this.client = client;
        this.options = options;
        this.deps = deps;
    }

    /** Number of events currently being watched. */
    get trackedCount(): number {
        return this.tracked.size;
    }

    /**
     * Starts (or updates) tracking an event. Events that are no longer scheduled (started,
     * completed, cancelled) are dropped instead.
     */
    track(event: GuildScheduledEvent) {
        if (!event.isScheduled() || event.scheduledStartTimestamp === null) {
            this.untrack(event.id);
            return;
        }

        if (!this.tracked.has(event.id)) {
            console.log(`Tracking event "${event.name}" (${event.id}) starting ${new Date(event.scheduledStartTimestamp).toISOString()}`);
        }
        this.tracked.set(event.id, { guildId: event.guildId, startMs: event.scheduledStartTimestamp });
    }

    untrack(eventId: string) {
        this.tracked.delete(eventId);
    }

    untrackGuild(guildId: string) {
        Array.from(this.tracked.entries())
            .filter(([, entry]) => entry.guildId === guildId)
            .forEach(([eventId]) => this.untrack(eventId));
    }

    /**
     * Loads every event of a guild from Discord and makes the tracked list match it. Used at
     * startup, when joining a guild and after the connection to Discord was re-established.
     */
    async syncGuild(guild: Guild) {
        let events;
        try {
            events = await guild.scheduledEvents.fetch();
        } catch (error: unknown) {
            console.error("Couldn't fetch scheduled events", "guild", guild.id, helpers.getErrorMessage(error));
            return;
        }

        const current = Array.from(events.values());
        const currentIds = current.map(e => e.id);
        Array.from(this.tracked.entries())
            .filter(([eventId, entry]) => entry.guildId === guild.id && !currentIds.includes(eventId))
            .forEach(([eventId]) => this.untrack(eventId));

        current.forEach(event => this.track(event));
    }

    async syncAllGuilds() {
        for (const guild of Array.from(this.client.guilds.cache.values())) {
            await this.syncGuild(guild);
        }
    }

    /** Looks through the tracked events and does whatever is due. Runs on every cron tick. */
    async tick() {
        const nowMs = this.deps.now();
        this.pruneFired(nowMs);

        for (const [eventId, entry] of Array.from(this.tracked.entries())) {
            // too late to announce anything for this event anymore
            if (nowMs - entry.startMs > START_GRACE_MS) {
                this.untrack(eventId);
                continue;
            }

            const action = decideEventAction(entry.startMs, nowMs, this.options);
            if (action === "none") {
                continue;
            }

            try {
                await this.run(eventId, entry, action, nowMs);
            } catch (error: unknown) {
                console.error("Event notification failed", "event", eventId, helpers.getErrorMessage(error));
            }
        }
    }

    private keyFor(eventId: string, startMs: number, action: EventAction): string {
        return `${eventId}:${startMs}:${action}`;
    }

    private pruneFired(nowMs: number) {
        const cutoff = nowMs - DAY_MS;
        this.fired.forEach((startMs, key) => {
            if (startMs < cutoff) {
                this.fired.delete(key);
            }
        });
    }

    private async run(eventId: string, entry: TrackedEvent, action: EventAction, nowMs: number) {
        // claimed before anything is sent, so a failure part way through can't cause repeat pings
        const key = this.keyFor(eventId, entry.startMs, action);
        if (this.fired.has(key)) {
            return;
        }
        this.fired.set(key, entry.startMs);

        const guild = this.client.guilds.cache.get(entry.guildId);
        if (!guild) {
            console.error("Guild for event notification is gone", "guild", entry.guildId, "event", eventId);
            return;
        }

        // ask Discord one last time: the event may have been cancelled, moved or started by hand
        // in a way we haven't heard about yet
        let event: GuildScheduledEvent;
        try {
            event = await guild.scheduledEvents.fetch({ guildScheduledEvent: eventId, force: true });
        } catch (error: unknown) {
            console.error("Couldn't fetch event, skipping notification", "event", eventId, helpers.getErrorMessage(error));
            return;
        }
        if (!event.isScheduled() || event.scheduledStartTimestamp !== entry.startMs) {
            console.log(`Event "${event.name}" changed since it was scheduled, skipping ${action}`);
            this.track(event);
            return;
        }

        if (action === "start") {
            console.log(`Starting event "${event.name}" (${event.id})`);
            try {
                await event.setStatus(GuildScheduledEventStatus.Active, "Bullybot: scheduled start time reached");
            } catch (error: unknown) {
                // most likely missing the Manage Events permission; still let people know it's time
                console.error("Couldn't start event", event.id, helpers.getErrorMessage(error));
            }
        }

        let userIds: string[];
        try {
            const subscribers = await event.fetchSubscribers({ limit: MAX_SUBSCRIBERS, withMember: false });
            userIds = Array.from(subscribers.keys());
        } catch (error: unknown) {
            console.error("Couldn't fetch interested users for event", event.id, helpers.getErrorMessage(error));
            return;
        }
        if (!userIds.length) {
            console.log(`Nobody is interested in event "${event.name}", skipping ${action} ping`);
            return;
        }

        const channel = helpers.getAnnouncementChannel(guild);
        if (!channel) {
            console.error("No channel found to send event notification!", "guild", guild.id);
            return;
        }

        // the check can run a few minutes after the lead time, so say how long is really left
        const text = action === "start"
            ? formatStartText(event.name)
            : formatReminderText(event.name, minutesUntil(entry.startMs, nowMs));

        console.log(`Sending event ${action} ping for "${event.name}" to ${userIds.length} user(s)`);
        for (const message of buildPingMessages(text, userIds)) {
            await channel.send({
                content: message.content,
                // only the interested users: an event name containing @everyone or a role must not ping anyone
                allowedMentions: { parse: [], users: message.userIds },
            });
        }
    }
}

/**
 * Loads the guilds' events once, keeps the list current from Discord's event updates (needs the
 * GuildScheduledEvents intent), and checks that list every few minutes. The check only reads
 * memory; Discord is asked about an event only at the moment something is due for it.
 */
export async function startEventNotifications(client: Client): Promise<EventNotifier> {
    console.log(
        "Enabling event notifications",
        config.enableEventReminder
            ? `(reminder ${config.eventReminderLeadTimeMinutes} min before start)`
            : "(start ping only)",
        `checking every ${EVENT_CHECK_INTERVAL_MINUTES} min`,
    );

    const notifier = new EventNotifier(client, {
        enableReminder: config.enableEventReminder,
        leadMinutes: config.eventReminderLeadTimeMinutes,
    });

    // listeners first so nothing that changes during the initial load is missed
    client.on(Events.GuildScheduledEventCreate, (event) => notifier.track(event));
    client.on(Events.GuildScheduledEventUpdate, (_oldEvent, newEvent) => notifier.track(newEvent));
    client.on(Events.GuildScheduledEventDelete, (event) => notifier.untrack(event.id));
    client.on(Events.GuildCreate, (guild) => notifier.syncGuild(guild));
    client.on(Events.GuildDelete, (guild) => notifier.untrackGuild(guild.id));
    // updates may have been missed while the connection was down
    client.on(Events.ShardReady, () => notifier.syncAllGuilds());
    client.on(Events.ShardResume, () => notifier.syncAllGuilds());

    await notifier.syncAllGuilds();

    cron.schedule(`*/${EVENT_CHECK_INTERVAL_MINUTES} * * * *`, async () => {
        await notifier.tick();
    });

    return notifier;
}
