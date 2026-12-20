import { ActivityType, ChannelType, Client, PresenceUpdateStatus, TextChannel } from "discord.js";
import cron from "node-cron";
import helpers from "./helpers";
import db, { Birthday, CreatedRoleTypes } from "./dbManager";

// ---- Pure date helpers: no Discord, database or server-timezone dependence, so they are unit-testable.
// All calendar dates are plain { year, month (1-12), day } values; real Dates are built/read with UTC methods only.

export type CalendarDate = {
    year: number;
    month: number; // 1-12
    day: number;   // 1-31
};

const HOUR_MS = 60 * 60 * 1000;
const FALLBACK_UTC_OFFSET = -5; // east coast
const MONTH_ABBREVIATIONS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// Current format: "1990-12-19" (a full ISO timestamp is tolerated; only the date part is used)
const ISO_DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})(?:T|$)/;
// Legacy format written by Date#toString(): "Wed Dec 19 1990 00:00:00 GMT+0000 (Coordinated Universal Time)".
// The wall-clock date in that string is the date the user typed, in the writer's server timezone.
// The GMT offset is deliberately ignored: converting it to UTC shifts the day for servers that were
// east of UTC (local midnight at GMT+0100 is 23:00 the previous day in UTC).
const LEGACY_DATE_REGEX = /^[A-Za-z]{3} ([A-Za-z]{3}) (\d{1,2}) (\d{4}) \d{2}:\d{2}:\d{2}/;

export function isLeapYear(year: number): boolean {
    return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * True only if year/month/day is a real calendar date (rejects e.g. Feb 31, or Feb 29 in a
 * non-leap year).
 */
export function isRealCalendarDate(year: number, month: number, day: number): boolean {
    const d = new Date(Date.UTC(year, month - 1, day));
    return d.getUTCFullYear() === year && d.getUTCMonth() === month - 1 && d.getUTCDate() === day;
}

const pad = (n: number, width = 2) => String(n).padStart(width, "0");

/** Storage format for new birthdays: YYYY-MM-DD. */
export function toDateString(year: number, month: number, day: number): string {
    return `${pad(year, 4)}-${pad(month)}-${pad(day)}`;
}

/**
 * Reads a stored birthday date. Supports both the current "YYYY-MM-DD" format and the legacy
 * Date#toString() format. Returns null if the string is in neither format or isn't a real date.
 */
export function parseBirthdayDate(raw: string): CalendarDate | null {
    let year: number;
    let month: number;
    let day: number;

    const iso = ISO_DATE_REGEX.exec(raw);
    const legacy = LEGACY_DATE_REGEX.exec(raw);
    if (iso) {
        year = Number(iso[1]);
        month = Number(iso[2]);
        day = Number(iso[3]);
    } else if (legacy) {
        month = MONTH_ABBREVIATIONS.indexOf(legacy[1]) + 1;
        day = Number(legacy[2]);
        year = Number(legacy[3]);
    } else {
        return null;
    }

    if (month < 1 || !isRealCalendarDate(year, month, day)) {
        return null;
    }
    return { year, month, day };
}

/** "MM/DD/YYYY" for display, or "Invalid date" if the stored value can't be read. */
export function formatBirthdayDate(raw: string): string {
    const d = parseBirthdayDate(raw);
    if (!d) {
        return "Invalid date";
    }
    return `${pad(d.month)}/${pad(d.day)}/${pad(d.year, 4)}`;
}

/**
 * The calendar date it currently is for someone at the given UTC offset (in hours).
 * Shifting the instant by the offset and then reading UTC fields gives their wall-clock date
 * regardless of the server's timezone. Handles month/year rollover in both directions.
 */
export function getLocalDate(nowUtc: Date, utcOffsetHours: number): CalendarDate {
    const shifted = new Date(nowUtc.getTime() + utcOffsetHours * HOUR_MS);
    return {
        year: shifted.getUTCFullYear(),
        month: shifted.getUTCMonth() + 1,
        day: shifted.getUTCDate(),
    };
}

/** True if the given calendar date is after "today" as seen in the user's timezone. */
export function isInFuture(year: number, month: number, day: number, utcOffsetHours: number, nowUtc: Date = new Date()): boolean {
    const today = getLocalDate(nowUtc, utcOffsetHours);
    return Date.UTC(year, month - 1, day) > Date.UTC(today.year, today.month - 1, today.day);
}

/**
 * True if `today` is the birthday's month and day. People born on Feb 29 are celebrated on
 * Feb 28 in years that have no Feb 29.
 */
export function isSameBirthdayDay(birth: CalendarDate, today: CalendarDate): boolean {
    if (birth.month === today.month && birth.day === today.day) {
        return true;
    }
    return birth.month === 2 && birth.day === 29 &&
        today.month === 2 && today.day === 28 && !isLeapYear(today.year);
}

/**
 * Whether it is currently this person's birthday, judged in their own timezone.
 * Unreadable stored dates are never a birthday.
 */
export function isBirthdayToday(b: Pick<Birthday, "date" | "utcTimezoneOffset">, nowUtc: Date): boolean {
    const birth = parseBirthdayDate(b.date);
    if (!birth) {
        return false;
    }
    // ?? not ||: an offset of 0 (UTC) is a real value and must not fall back to the default
    const today = getLocalDate(nowUtc, b.utcTimezoneOffset ?? FALLBACK_UTC_OFFSET);
    return isSameBirthdayDay(birth, today);
}

// ---- Role decision (pure)

export type RoleAction = "add" | "remove" | "none";

/**
 * What to do with the birthday role, given whether it's their birthday and whether they
 * currently have the role. Pure so it can be tested without Discord.
 */
export function decideRoleAction(isBirthday: boolean, hasRole: boolean): RoleAction {
    if (isBirthday && !hasRole) {
        return "add";
    }
    if (!isBirthday && hasRole) {
        return "remove";
    }
    return "none";
}

// ---- Bot status (pure)

// Discord caps a custom status at 128 characters
const MAX_STATUS_LENGTH = 128;

/**
 * The custom status text for whoever is celebrating right now, or null if nobody is.
 * "Happy Birthday Ann", "Happy Birthday Ann & Bob", "Happy Birthday Ann, Bob & Cy".
 */
export function formatBirthdayStatus(names: string[]): string | null {
    const cleaned = names.map(n => n.trim()).filter(n => n.length > 0);
    if (cleaned.length === 0) {
        return null;
    }

    let who: string;
    if (cleaned.length === 1) {
        who = cleaned[0];
    } else {
        who = `${cleaned.slice(0, -1).join(", ")} & ${cleaned[cleaned.length - 1]}`;
    }

    const status = `Happy Birthday ${who}`;
    return status.length > MAX_STATUS_LENGTH ? `${status.slice(0, MAX_STATUS_LENGTH - 1)}…` : status;
}

export type StatusAction = "set" | "clear" | "none";

/**
 * What to do with the bot's status, given the status it should show now and the birthday status
 * this bot last set. Only a status the bot set itself is ever cleared, so a status someone chose
 * with /presence isn't wiped every hour. Pure so it can be tested without Discord.
 */
export function decideStatusAction(desired: string | null, current: string | null): StatusAction {
    if (desired === current) {
        return "none";
    }
    return desired === null ? "clear" : "set";
}

// The birthday status the bot is currently showing (null = none). In memory only: Discord drops a
// bot's presence when it disconnects, so after a restart the next hourly check simply sets it again.
let activeBirthdayStatus: string | null = null;

/** Sets the status to Online + a custom "Happy Birthday ..." status, or clears it when nobody is celebrating. */
export function updateBirthdayStatus(client: Client, names: string[]) {
    if (!client.user) {
        return;
    }

    const desired = formatBirthdayStatus(names);
    const action = decideStatusAction(desired, activeBirthdayStatus);

    if (action === "set" && desired) {
        console.log("Setting birthday status:", desired);
        client.user.setPresence({
            status: PresenceUpdateStatus.Online,
            activities: [{
                name: "Custom Status", // required by the API, but Discord displays `state` for custom activities
                type: ActivityType.Custom,
                state: desired,
            }],
        });
        activeBirthdayStatus = desired;
    } else if (action === "clear") {
        console.log("Clearing birthday status");
        client.user.setPresence({
            status: PresenceUpdateStatus.Online,
            activities: [],
        });
        activeBirthdayStatus = null;
    }
}

// ---- Cronjob

// separate out birthday logic from cronjob for testing
export async function doBirthdayCheck(client: Client, utcNow: Date = new Date()) {
    console.log("Running scheduled birthday cronjob...");

    // TODO: change this when each bot runs more than one server
    const guild = client.guilds.cache.first();
    if (!guild) {
        console.error("No guild available for birthday cronjob");
        return;
    }

    // admin-defined system channel OR fallback to the first text channel we can find
    const channel = guild.systemChannel ??
        guild.channels.cache.find((c): c is TextChannel => c.type === ChannelType.GuildText);
    if (!channel) {
        console.error("No channel found to send birthday message!", "guild", guild.id);
        return;
    }

    const birthdayRole = db.getCreatedRolesByType(CreatedRoleTypes.Birthday)[0];
    if (!birthdayRole) {
        console.error("No birthday role has been created");
        return;
    }

    // Discord handles ("@person") of everyone whose birthday it is right now, for the bot's status
    const celebrating: string[] = [];

    for (const b of Object.values(db.getBirthdays() ?? {})) {
        try {
            if (!parseBirthdayDate(b.date)) {
                console.error("Unreadable birthday date", "memberId", b.memberId, "date", b.date);
                continue;
            }

            const member = await guild.members.fetch(b.memberId).catch(() => null);
            if (!member) {
                console.error("Couldn't get birthday member", "guild", guild.id, "memberId", b.memberId);
                continue;
            }

            const isBirthday = isBirthdayToday(b, utcNow);
            if (isBirthday) {
                // before the role/announcement below, so a failure there doesn't drop them from the status
                celebrating.push(`@${member.user.username}`);
            }

            const action = decideRoleAction(
                isBirthday,
                member.roles.cache.has(birthdayRole.id),
            );

            if (action === "remove") {
                // clear out old birthday havers
                console.log("Removing outdated birthday for ", member.user.globalName);
                await member.roles.remove(birthdayRole.id);
            } else if (action === "add") {
                // celebrate!
                console.log(`Happy birthday to ${member.id}`);
                // role first, so a failed add can't cause repeat announcements
                await member.roles.add(birthdayRole.id);
                await channel.send(`🎉 It's ${member.user.globalName}'s birthday @everyone !!! 🎉`);
                // await channel.send(`Here's your present 🎁 https://itsyourbirthday.today/?name=${b.firstName} 🎁`);
            }
        } catch (error: unknown) {
            console.error(helpers.getErrorMessage(error));
        }
    }

    // Online + "Happy Birthday ..." while anyone is celebrating; cleared once they all are done
    updateBirthdayStatus(client, celebrating);
}

export function startBirthdayCronjob(client: Client) {
    console.log("Enabling birthday cronjob");
    cron.schedule("0 * * * *", async () => {
        await doBirthdayCheck(client);
    });
}
