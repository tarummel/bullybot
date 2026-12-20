import { ActivityType, Client, PresenceUpdateStatus } from "discord.js";
import { describe, expect, it, vi } from "vitest";
import {
    decideRoleAction,
    decideStatusAction,
    formatBirthdayDate,
    formatBirthdayStatus,
    getLocalDate,
    isBirthdayToday,
    isInFuture,
    isLeapYear,
    isRealCalendarDate,
    parseBirthdayDate,
    toDateString,
    updateBirthdayStatus,
} from "../birthdays";

// Build a UTC instant: utc(2026, 12, 31, 23, 59, 59)
const utc = (y: number, m: number, d: number, h = 0, min = 0, s = 0) =>
    new Date(Date.UTC(y, m - 1, d, h, min, s));

const bday = (date: string, utcTimezoneOffset: number) => ({ date, utcTimezoneOffset });

// non-leap year day counts, used to check the first and last day of every month
const DAYS_IN_MONTH_2026 = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

describe("isLeapYear", () => {
    it("follows the Gregorian rules", () => {
        expect(isLeapYear(2024)).toBe(true);
        expect(isLeapYear(2026)).toBe(false);
        expect(isLeapYear(1900)).toBe(false);
        expect(isLeapYear(2000)).toBe(true);
        expect(isLeapYear(2100)).toBe(false);
    });
});

describe("isRealCalendarDate", () => {
    it("accepts the first and last day of every month", () => {
        DAYS_IN_MONTH_2026.forEach((last, i) => {
            expect(isRealCalendarDate(2026, i + 1, 1), `2026-${i + 1}-1`).toBe(true);
            expect(isRealCalendarDate(2026, i + 1, last), `2026-${i + 1}-${last}`).toBe(true);
            expect(isRealCalendarDate(2026, i + 1, last + 1), `2026-${i + 1}-${last + 1}`).toBe(false);
            expect(isRealCalendarDate(2026, i + 1, 0), `2026-${i + 1}-0`).toBe(false);
        });
    });

    it("handles Feb 29", () => {
        expect(isRealCalendarDate(2024, 2, 29)).toBe(true);
        expect(isRealCalendarDate(2000, 2, 29)).toBe(true);
        expect(isRealCalendarDate(2026, 2, 29)).toBe(false);
        expect(isRealCalendarDate(1900, 2, 29)).toBe(false);
    });

    it("rejects impossible months", () => {
        expect(isRealCalendarDate(2026, 0, 1)).toBe(false);
        expect(isRealCalendarDate(2026, 13, 1)).toBe(false);
    });
});

describe("toDateString", () => {
    it("zero-pads to YYYY-MM-DD", () => {
        expect(toDateString(1990, 1, 1)).toBe("1990-01-01");
        expect(toDateString(2026, 12, 31)).toBe("2026-12-31");
        expect(toDateString(1961, 2, 9)).toBe("1961-02-09");
    });
});

describe("parseBirthdayDate", () => {
    it("reads the current YYYY-MM-DD format", () => {
        expect(parseBirthdayDate("1990-12-19")).toStrictEqual({ year: 1990, month: 12, day: 19 });
        expect(parseBirthdayDate("2000-02-29")).toStrictEqual({ year: 2000, month: 2, day: 29 });
    });

    it("tolerates a full ISO timestamp and uses only the date part", () => {
        expect(parseBirthdayDate("1990-12-19T00:00:00.000Z")).toStrictEqual({ year: 1990, month: 12, day: 19 });
    });

    it("reads the legacy Date#toString() format exactly as stored in the existing database", () => {
        expect(parseBirthdayDate("Fri Dec 19 2026 00:00:00 GMT+0000 (Coordinated Universal Time)")).toStrictEqual({ year: 2026, month: 12, day: 19 });
    });

    it("ignores the GMT offset in legacy strings, including servers east of UTC", () => {
        const expected = { year: 1990, month: 12, day: 19 };
        expect(parseBirthdayDate("Wed Dec 19 1990 00:00:00 GMT-0700 (Mountain Standard Time)")).toStrictEqual(expected);
        expect(parseBirthdayDate("Wed Dec 19 1990 00:00:00 GMT-0500 (Eastern Standard Time)")).toStrictEqual(expected);
        // converting these to UTC would give Dec 18 and fire the birthday a day early
        expect(parseBirthdayDate("Wed Dec 19 1990 00:00:00 GMT+0100 (Central European Standard Time)")).toStrictEqual(expected);
        expect(parseBirthdayDate("Wed Dec 19 1990 00:00:00 GMT+0900 (Japan Standard Time)")).toStrictEqual(expected);
        expect(parseBirthdayDate("Wed Dec 19 1990 00:00:00 GMT+1300 (New Zealand Daylight Time)")).toStrictEqual(expected);
    });

    it("reads legacy first and last day of every month", () => {
        const names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        const weekdays = ["Mon", "Tue", "Wed"]; // weekday is irrelevant to the parser
        DAYS_IN_MONTH_2026.forEach((last, i) => {
            for (const day of [1, last]) {
                const s = `${weekdays[i % 3]} ${names[i]} ${String(day).padStart(2, "0")} 2026 00:00:00 GMT+0000 (Coordinated Universal Time)`;
                expect(parseBirthdayDate(s), s).toStrictEqual({ year: 2026, month: i + 1, day });
            }
        });
    });

    it("round-trips what the OLD birthday_add wrote, whatever timezone this process runs in", () => {
        // Old main stored new Date("M/D/YYYY").toString(): local midnight in the server's timezone.
        // Run the suite under several TZ values (see the "test:tz" script) to cover many writers.
        DAYS_IN_MONTH_2026.forEach((last, i) => {
            for (const day of [1, last]) {
                const legacy = new Date(`${i + 1}/${day}/1990`).toString();
                expect(parseBirthdayDate(legacy), legacy).toStrictEqual({ year: 1990, month: i + 1, day });
            }
        });
        const leapDay = new Date("2/29/2000").toString();
        expect(parseBirthdayDate(leapDay), leapDay).toStrictEqual({ year: 2000, month: 2, day: 29 });
    });

    it("returns null for unreadable or impossible dates", () => {
        expect(parseBirthdayDate("")).toBe(null);
        expect(parseBirthdayDate("not a date")).toBe(null);
        expect(parseBirthdayDate("12/19/1990")).toBe(null);
        expect(parseBirthdayDate("1990-02-30")).toBe(null);
        expect(parseBirthdayDate("1990-13-01")).toBe(null);
        expect(parseBirthdayDate("1990-00-10")).toBe(null);
        expect(parseBirthdayDate("2026-02-29")).toBe(null);
        expect(parseBirthdayDate("Wed Foo 19 1990 00:00:00 GMT+0000 (Coordinated Universal Time)")).toBe(null);
        expect(parseBirthdayDate("Invalid Date")).toBe(null);
    });
});

describe("formatBirthdayDate", () => {
    it("formats both storage formats as MM/DD/YYYY", () => {
        expect(formatBirthdayDate("1990-12-19")).toBe("12/19/1990");
        expect(formatBirthdayDate("Wed Dec 19 1990 00:00:00 GMT+0900 (Japan Standard Time)")).toBe("12/19/1990");
    });

    it("pads the first day of a month and shows the last", () => {
        expect(formatBirthdayDate("1990-01-01")).toBe("01/01/1990");
        expect(formatBirthdayDate("1990-01-31")).toBe("01/31/1990");
        expect(formatBirthdayDate("1990-12-31")).toBe("12/31/1990");
    });

    it("does not throw on garbage", () => {
        expect(formatBirthdayDate("garbage")).toBe("Invalid date");
    });
});

describe("getLocalDate", () => {
    it("rolls forward into the next month and year for zones ahead of UTC", () => {
        expect(getLocalDate(utc(2026, 12, 31, 20), 5)).toStrictEqual({ year: 2027, month: 1, day: 1 });
        expect(getLocalDate(utc(2026, 1, 31, 12), 12)).toStrictEqual({ year: 2026, month: 2, day: 1 });
        expect(getLocalDate(utc(2027, 2, 28, 23), 1)).toStrictEqual({ year: 2027, month: 3, day: 1 });
    });

    it("rolls back into the previous month and year for zones behind UTC", () => {
        expect(getLocalDate(utc(2027, 1, 1, 2), -5)).toStrictEqual({ year: 2026, month: 12, day: 31 });
        expect(getLocalDate(utc(2026, 3, 1, 3), -12)).toStrictEqual({ year: 2026, month: 2, day: 28 });
        expect(getLocalDate(utc(2028, 3, 1, 3), -5)).toStrictEqual({ year: 2028, month: 2, day: 29 });
    });

    it("is the identity at offset 0", () => {
        expect(getLocalDate(utc(2026, 12, 19, 0, 0, 0), 0)).toStrictEqual({ year: 2026, month: 12, day: 19 });
        expect(getLocalDate(utc(2026, 12, 19, 23, 59, 59), 0)).toStrictEqual({ year: 2026, month: 12, day: 19 });
    });
});

describe("isInFuture", () => {
    const now = utc(2026, 12, 19, 20, 48);

    it("today and the past are not in the future", () => {
        expect(isInFuture(2026, 12, 19, 0, now)).toBe(false);
        expect(isInFuture(2026, 12, 18, 0, now)).toBe(false);
        expect(isInFuture(1990, 12, 31, 0, now)).toBe(false);
    });

    it("tomorrow is in the future", () => {
        expect(isInFuture(2026, 12, 20, 0, now)).toBe(true);
    });

    it("judges 'today' in the user's timezone, not UTC", () => {
        // 20:48 UTC on Dec 19 is already Dec 20 for someone at UTC+5
        expect(isInFuture(2026, 12, 20, 5, now)).toBe(false);
        // ...and still Dec 19 at UTC-7
        expect(isInFuture(2026, 12, 20, -7, now)).toBe(true);
    });

    it("handles the last day of a year and the first day of the next", () => {
        const newYearsEveLate = utc(2026, 12, 31, 23);
        expect(isInFuture(2026, 12, 31, 0, newYearsEveLate)).toBe(false);
        expect(isInFuture(2027, 1, 1, 0, newYearsEveLate)).toBe(true);
        expect(isInFuture(2027, 1, 1, 5, newYearsEveLate)).toBe(false); // already Jan 1 at UTC+5
    });

    it("handles the first day of a month still being the previous month elsewhere", () => {
        const justAfterMidnightUtc = utc(2027, 1, 1, 0, 30);
        expect(isInFuture(2027, 1, 1, -5, justAfterMidnightUtc)).toBe(true); // still Dec 31 at UTC-5
        expect(isInFuture(2027, 1, 1, 0, justAfterMidnightUtc)).toBe(false);
    });
});

describe("isBirthdayToday", () => {
    describe("first and last day of every month", () => {
        DAYS_IN_MONTH_2026.forEach((last, i) => {
            const month = i + 1;
            for (const day of [1, last]) {
                const date = toDateString(1990, month, day);
                it(`${date} matches only on ${month}/${day} (offset 0)`, () => {
                    expect(isBirthdayToday(bday(date, 0), utc(2026, month, day, 0)), "start of day").toBe(true);
                    expect(isBirthdayToday(bday(date, 0), utc(2026, month, day, 23, 59, 59)), "end of day").toBe(true);

                    const before = new Date(utc(2026, month, day).getTime() - 1000);
                    const after = new Date(utc(2026, month, day, 23, 59, 59).getTime() + 1000);
                    expect(isBirthdayToday(bday(date, 0), before), "1s before midnight").toBe(false);
                    expect(isBirthdayToday(bday(date, 0), after), "1s after the day ends").toBe(false);
                });
            }
        });
    });

    describe("month and year boundaries with timezone offsets", () => {
        it("Jan 1 birthday at UTC-5 starts at 05:00 UTC, not midnight UTC", () => {
            const b = bday("1990-01-01", -5);
            expect(isBirthdayToday(b, utc(2027, 1, 1, 4, 59, 59))).toBe(false); // still Dec 31 there
            expect(isBirthdayToday(b, utc(2027, 1, 1, 5, 0, 0))).toBe(true);
            expect(isBirthdayToday(b, utc(2027, 1, 2, 4, 59, 59))).toBe(true);
            expect(isBirthdayToday(b, utc(2027, 1, 2, 5, 0, 0))).toBe(false);
        });

        it("Dec 31 birthday at UTC-7 is still on at 06:59:59 UTC the next day", () => {
            const b = bday("1990-12-31", -7);
            expect(isBirthdayToday(b, utc(2026, 12, 31, 6, 59, 59))).toBe(false); // still Dec 30 there
            expect(isBirthdayToday(b, utc(2026, 12, 31, 7, 0, 0))).toBe(true);
            expect(isBirthdayToday(b, utc(2027, 1, 1, 6, 59, 59))).toBe(true);
            expect(isBirthdayToday(b, utc(2027, 1, 1, 7, 0, 0))).toBe(false);
        });

        it("Jan 31 birthday at UTC+12 starts at 12:00 UTC the day before", () => {
            const b = bday("1990-01-31", 12);
            expect(isBirthdayToday(b, utc(2027, 1, 30, 11, 59, 59))).toBe(false);
            expect(isBirthdayToday(b, utc(2027, 1, 30, 12, 0, 0))).toBe(true);
            expect(isBirthdayToday(b, utc(2027, 1, 31, 11, 59, 59))).toBe(true);
            expect(isBirthdayToday(b, utc(2027, 1, 31, 12, 0, 0))).toBe(false);
        });

        it("Mar 1 birthday does not fire on Feb 28 (non-leap) or Feb 29 (leap)", () => {
            const b = bday("1990-03-01", -5);
            expect(isBirthdayToday(b, utc(2027, 3, 1, 4, 59, 59))).toBe(false); // Feb 28 local
            expect(isBirthdayToday(b, utc(2027, 3, 1, 5, 0, 0))).toBe(true);
            expect(isBirthdayToday(b, utc(2028, 3, 1, 4, 59, 59))).toBe(false); // Feb 29 local
            expect(isBirthdayToday(b, utc(2028, 3, 1, 5, 0, 0))).toBe(true);
        });

        it("Feb 28 birthday still fires on Feb 28 in a leap year, and not on Feb 29", () => {
            const b = bday("1990-02-28", 0);
            expect(isBirthdayToday(b, utc(2028, 2, 28, 12))).toBe(true);
            expect(isBirthdayToday(b, utc(2028, 2, 29, 12))).toBe(false);
        });
    });

    describe("Feb 29 birthdays", () => {
        const b = bday("2000-02-29", 0);

        it("fires on Feb 29 in a leap year", () => {
            expect(isBirthdayToday(b, utc(2028, 2, 29, 12))).toBe(true);
            expect(isBirthdayToday(b, utc(2028, 2, 28, 12))).toBe(false);
            expect(isBirthdayToday(b, utc(2028, 3, 1, 12))).toBe(false);
        });

        it("is celebrated on Feb 28 in a non-leap year", () => {
            expect(isBirthdayToday(b, utc(2027, 2, 28, 12))).toBe(true);
            expect(isBirthdayToday(b, utc(2027, 3, 1, 12))).toBe(false);
        });
    });

    describe("timezone offset handling", () => {
        it("treats offset 0 (UTC) as a real value, not as 'missing'", () => {
            // the old `offset || -5` turned 0 into -5, which makes this Dec 18 and returns false
            expect(isBirthdayToday(bday("1990-12-19", 0), utc(2026, 12, 19, 0, 30))).toBe(true);
        });

        it("falls back to UTC-5 when no offset is stored", () => {
            const noOffset = { date: "1990-12-19" } as unknown as { date: string; utcTimezoneOffset: number };
            expect(isBirthdayToday(noOffset, utc(2026, 12, 19, 4, 59))).toBe(false);
            expect(isBirthdayToday(noOffset, utc(2026, 12, 19, 5, 0))).toBe(true);
        });

        it("ignores the birth year", () => {
            expect(isBirthdayToday(bday("1961-12-19", -7), utc(2026, 12, 19, 19))).toBe(true);
            expect(isBirthdayToday(bday("2024-12-19", -7), utc(2026, 12, 19, 19))).toBe(true);
        });
    });

    describe("existing database timestamps (legacy format)", () => {
        const legacyUtc = "Fri Dec 19 2026 00:00:00 GMT+0000 (Coordinated Universal Time)";

        it("still works for the exact example string", () => {
            expect(isBirthdayToday(bday(legacyUtc, 0), utc(2026, 12, 19, 12))).toBe(true);
            expect(isBirthdayToday(bday(legacyUtc, 0), utc(2026, 12, 18, 23, 59, 59))).toBe(false);
            expect(isBirthdayToday(bday(legacyUtc, 0), utc(2026, 12, 20, 0, 0, 0))).toBe(false);
        });

        it("respects the stored user offset, not the offset inside the string", () => {
            const b = bday(legacyUtc, -7);
            expect(isBirthdayToday(b, utc(2026, 12, 19, 6, 59, 59))).toBe(false);
            expect(isBirthdayToday(b, utc(2026, 12, 19, 7, 0, 0))).toBe(true);
        });

        it("gives the same answer no matter which timezone the old server wrote it in", () => {
            const writers = [
                "Wed Dec 19 1990 00:00:00 GMT-0700 (Mountain Standard Time)",
                "Wed Dec 19 1990 00:00:00 GMT+0000 (Coordinated Universal Time)",
                "Wed Dec 19 1990 00:00:00 GMT+0100 (Central European Standard Time)",
                "Wed Dec 19 1990 00:00:00 GMT+0900 (Japan Standard Time)",
                "Wed Dec 19 1990 00:00:00 GMT+1300 (New Zealand Daylight Time)",
            ];
            for (const date of writers) {
                expect(isBirthdayToday(bday(date, -7), utc(2026, 12, 19, 19)), date).toBe(true);
                expect(isBirthdayToday(bday(date, -7), utc(2026, 12, 18, 19)), date).toBe(false);
            }
        });

        it("works for legacy first/last day of month", () => {
            const jan1 = "Mon Jan 01 1990 00:00:00 GMT+0000 (Coordinated Universal Time)";
            const dec31 = "Mon Dec 31 1990 00:00:00 GMT+0000 (Coordinated Universal Time)";
            expect(isBirthdayToday(bday(jan1, 0), utc(2027, 1, 1, 12))).toBe(true);
            expect(isBirthdayToday(bday(dec31, 0), utc(2026, 12, 31, 12))).toBe(true);
            expect(isBirthdayToday(bday(dec31, 0), utc(2027, 1, 1, 12))).toBe(false);
        });
    });

    it("an unreadable date is never a birthday", () => {
        expect(isBirthdayToday(bday("garbage", 0), utc(2026, 12, 19, 12))).toBe(false);
        expect(isBirthdayToday(bday("Invalid Date", 0), utc(2026, 12, 19, 12))).toBe(false);
    });
});

describe("decideRoleAction", () => {
    it("adds the role on a birthday when they don't have it", () => {
        expect(decideRoleAction(true, false)).toBe("add");
    });

    it("removes a stale role when it is no longer their birthday", () => {
        expect(decideRoleAction(false, true)).toBe("remove");
    });

    it("does nothing when state already matches (no repeat announcements)", () => {
        expect(decideRoleAction(true, true)).toBe("none");
        expect(decideRoleAction(false, false)).toBe("none");
    });
});

describe("formatBirthdayStatus", () => {
    it("is null when nobody is celebrating", () => {
        expect(formatBirthdayStatus([])).toBe(null);
        expect(formatBirthdayStatus(["", "   "])).toBe(null);
    });

    it("names one person", () => {
        expect(formatBirthdayStatus(["Taylor"])).toBe("Happy Birthday Taylor");
    });

    it("joins two or more people", () => {
        expect(formatBirthdayStatus(["Ann", "Bob"])).toBe("Happy Birthday Ann & Bob");
        expect(formatBirthdayStatus(["Ann", "Bob", "Cy"])).toBe("Happy Birthday Ann, Bob & Cy");
    });

    it("trims names and skips blank ones", () => {
        expect(formatBirthdayStatus(["  Ann ", "", "Bob"])).toBe("Happy Birthday Ann & Bob");
    });

    it("stays within Discord's 128 character limit", () => {
        const status = formatBirthdayStatus(["x".repeat(100), "y".repeat(100)]);
        expect(status).not.toBe(null);
        expect(status!.length).toBeLessThanOrEqual(128);
    });
});

describe("decideStatusAction", () => {
    it("sets the status when a birthday starts", () => {
        expect(decideStatusAction("Happy Birthday Ann", null)).toBe("set");
    });

    it("updates the status when the set of people changes", () => {
        expect(decideStatusAction("Happy Birthday Ann & Bob", "Happy Birthday Ann")).toBe("set");
    });

    it("clears the status once the birthday is over", () => {
        expect(decideStatusAction(null, "Happy Birthday Ann")).toBe("clear");
    });

    it("does nothing when state already matches (no hourly re-sets, no wiping a /presence status)", () => {
        expect(decideStatusAction("Happy Birthday Ann", "Happy Birthday Ann")).toBe("none");
        expect(decideStatusAction(null, null)).toBe("none");
    });
});

describe("updateBirthdayStatus", () => {
    it("sets Online + a custom status on the birthday, then clears it afterwards", () => {
        const setPresence = vi.fn();
        const client = { user: { setPresence } } as unknown as Client;

        // birthday starts
        updateBirthdayStatus(client, ["Ann"]);
        expect(setPresence).toHaveBeenCalledTimes(1);
        expect(setPresence).toHaveBeenLastCalledWith({
            status: PresenceUpdateStatus.Online,
            activities: [{ name: "Custom Status", type: ActivityType.Custom, state: "Happy Birthday Ann" }],
        });

        // later hourly checks during the same birthday don't touch the presence again
        updateBirthdayStatus(client, ["Ann"]);
        expect(setPresence).toHaveBeenCalledTimes(1);

        // birthday is over
        updateBirthdayStatus(client, []);
        expect(setPresence).toHaveBeenCalledTimes(2);
        expect(setPresence).toHaveBeenLastCalledWith({
            status: PresenceUpdateStatus.Online,
            activities: [],
        });

        // nothing celebrating and nothing set by the bot: leave the presence alone
        updateBirthdayStatus(client, []);
        expect(setPresence).toHaveBeenCalledTimes(2);
    });

    it("does nothing if the client has no user yet", () => {
        const client = { user: null } as unknown as Client;
        expect(() => updateBirthdayStatus(client, ["Ann"])).not.toThrow();
    });
});
