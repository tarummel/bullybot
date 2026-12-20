import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// birthdays.ts pulls in config + the database at import time, so give them harmless values first.
// require() (not import) so this runs before the module loads instead of being hoisted above it.
const dir = mkdtempSync(join(tmpdir(), "bullybot-test-"));
const dbPath = join(dir, "db.json");
writeFileSync(dbPath, JSON.stringify({ birthdays: {}, createdRoles: {}, reactionRoleMessages: {} }));
process.env.NODE_ENV = "development";
process.env.DISCORD_TOKEN = "test";
process.env.APPLICATION_ID = "test";
process.env.DB_PATH = dbPath;

const {
    decideRoleAction,
    formatBirthdayDate,
    getLocalDate,
    isBirthdayToday,
    isInFuture,
    isLeapYear,
    isRealCalendarDate,
    parseBirthdayDate,
    toDateString,
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- must run after the env vars above are set; an import would be hoisted above them
} = require("../birthdays") as typeof import("../birthdays");

// Build a UTC instant: utc(2026, 12, 31, 23, 59, 59)
const utc = (y: number, m: number, d: number, h = 0, min = 0, s = 0) =>
    new Date(Date.UTC(y, m - 1, d, h, min, s));

const bday = (date: string, utcTimezoneOffset: number) => ({ date, utcTimezoneOffset });

// non-leap year day counts, used to check the first and last day of every month
const DAYS_IN_MONTH_2026 = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

describe("isLeapYear", () => {
    it("follows the Gregorian rules", () => {
        assert.equal(isLeapYear(2024), true);
        assert.equal(isLeapYear(2026), false);
        assert.equal(isLeapYear(1900), false);
        assert.equal(isLeapYear(2000), true);
        assert.equal(isLeapYear(2100), false);
    });
});

describe("isRealCalendarDate", () => {
    it("accepts the first and last day of every month", () => {
        DAYS_IN_MONTH_2026.forEach((last, i) => {
            assert.equal(isRealCalendarDate(2026, i + 1, 1), true, `2026-${i + 1}-1`);
            assert.equal(isRealCalendarDate(2026, i + 1, last), true, `2026-${i + 1}-${last}`);
            assert.equal(isRealCalendarDate(2026, i + 1, last + 1), false, `2026-${i + 1}-${last + 1}`);
            assert.equal(isRealCalendarDate(2026, i + 1, 0), false, `2026-${i + 1}-0`);
        });
    });

    it("handles Feb 29", () => {
        assert.equal(isRealCalendarDate(2024, 2, 29), true);
        assert.equal(isRealCalendarDate(2000, 2, 29), true);
        assert.equal(isRealCalendarDate(2026, 2, 29), false);
        assert.equal(isRealCalendarDate(1900, 2, 29), false);
    });

    it("rejects impossible months", () => {
        assert.equal(isRealCalendarDate(2026, 0, 1), false);
        assert.equal(isRealCalendarDate(2026, 13, 1), false);
    });
});

describe("toDateString", () => {
    it("zero-pads to YYYY-MM-DD", () => {
        assert.equal(toDateString(1990, 1, 1), "1990-01-01");
        assert.equal(toDateString(2026, 12, 31), "2026-12-31");
        assert.equal(toDateString(1961, 2, 9), "1961-02-09");
    });
});

describe("parseBirthdayDate", () => {
    it("reads the current YYYY-MM-DD format", () => {
        assert.deepEqual(parseBirthdayDate("1990-12-19"), { year: 1990, month: 12, day: 19 });
        assert.deepEqual(parseBirthdayDate("2000-02-29"), { year: 2000, month: 2, day: 29 });
    });

    it("tolerates a full ISO timestamp and uses only the date part", () => {
        assert.deepEqual(parseBirthdayDate("1990-12-19T00:00:00.000Z"), { year: 1990, month: 12, day: 19 });
    });

    it("reads the legacy Date#toString() format exactly as stored in the existing database", () => {
        assert.deepEqual(
            parseBirthdayDate("Fri Dec 19 2026 00:00:00 GMT+0000 (Coordinated Universal Time)"),
            { year: 2026, month: 12, day: 19 },
        );
    });

    it("ignores the GMT offset in legacy strings, including servers east of UTC", () => {
        const expected = { year: 1990, month: 12, day: 19 };
        assert.deepEqual(parseBirthdayDate("Wed Dec 19 1990 00:00:00 GMT-0700 (Mountain Standard Time)"), expected);
        assert.deepEqual(parseBirthdayDate("Wed Dec 19 1990 00:00:00 GMT-0500 (Eastern Standard Time)"), expected);
        // converting these to UTC would give Dec 18 and fire the birthday a day early
        assert.deepEqual(parseBirthdayDate("Wed Dec 19 1990 00:00:00 GMT+0100 (Central European Standard Time)"), expected);
        assert.deepEqual(parseBirthdayDate("Wed Dec 19 1990 00:00:00 GMT+0900 (Japan Standard Time)"), expected);
        assert.deepEqual(parseBirthdayDate("Wed Dec 19 1990 00:00:00 GMT+1300 (New Zealand Daylight Time)"), expected);
    });

    it("reads legacy first and last day of every month", () => {
        const names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        const weekdays = ["Mon", "Tue", "Wed"]; // weekday is irrelevant to the parser
        DAYS_IN_MONTH_2026.forEach((last, i) => {
            for (const day of [1, last]) {
                const s = `${weekdays[i % 3]} ${names[i]} ${String(day).padStart(2, "0")} 2026 00:00:00 GMT+0000 (Coordinated Universal Time)`;
                assert.deepEqual(parseBirthdayDate(s), { year: 2026, month: i + 1, day }, s);
            }
        });
    });

    it("round-trips what the OLD birthday_add wrote, whatever timezone this process runs in", () => {
        // Old main stored new Date("M/D/YYYY").toString(): local midnight in the server's timezone.
        // Run the suite under several TZ values (see the "test:tz" script) to cover many writers.
        DAYS_IN_MONTH_2026.forEach((last, i) => {
            for (const day of [1, last]) {
                const legacy = new Date(`${i + 1}/${day}/1990`).toString();
                assert.deepEqual(parseBirthdayDate(legacy), { year: 1990, month: i + 1, day }, legacy);
            }
        });
        const leapDay = new Date("2/29/2000").toString();
        assert.deepEqual(parseBirthdayDate(leapDay), { year: 2000, month: 2, day: 29 }, leapDay);
    });

    it("returns null for unreadable or impossible dates", () => {
        assert.equal(parseBirthdayDate(""), null);
        assert.equal(parseBirthdayDate("not a date"), null);
        assert.equal(parseBirthdayDate("12/19/1990"), null);
        assert.equal(parseBirthdayDate("1990-02-30"), null);
        assert.equal(parseBirthdayDate("1990-13-01"), null);
        assert.equal(parseBirthdayDate("1990-00-10"), null);
        assert.equal(parseBirthdayDate("2026-02-29"), null);
        assert.equal(parseBirthdayDate("Wed Foo 19 1990 00:00:00 GMT+0000 (Coordinated Universal Time)"), null);
        assert.equal(parseBirthdayDate("Invalid Date"), null);
    });
});

describe("formatBirthdayDate", () => {
    it("formats both storage formats as MM/DD/YYYY", () => {
        assert.equal(formatBirthdayDate("1990-12-19"), "12/19/1990");
        assert.equal(formatBirthdayDate("Wed Dec 19 1990 00:00:00 GMT+0900 (Japan Standard Time)"), "12/19/1990");
    });

    it("pads the first day of a month and shows the last", () => {
        assert.equal(formatBirthdayDate("1990-01-01"), "01/01/1990");
        assert.equal(formatBirthdayDate("1990-01-31"), "01/31/1990");
        assert.equal(formatBirthdayDate("1990-12-31"), "12/31/1990");
    });

    it("does not throw on garbage", () => {
        assert.equal(formatBirthdayDate("garbage"), "Invalid date");
    });
});

describe("getLocalDate", () => {
    it("rolls forward into the next month and year for zones ahead of UTC", () => {
        assert.deepEqual(getLocalDate(utc(2026, 12, 31, 20), 5), { year: 2027, month: 1, day: 1 });
        assert.deepEqual(getLocalDate(utc(2026, 1, 31, 12), 12), { year: 2026, month: 2, day: 1 });
        assert.deepEqual(getLocalDate(utc(2027, 2, 28, 23), 1), { year: 2027, month: 3, day: 1 });
    });

    it("rolls back into the previous month and year for zones behind UTC", () => {
        assert.deepEqual(getLocalDate(utc(2027, 1, 1, 2), -5), { year: 2026, month: 12, day: 31 });
        assert.deepEqual(getLocalDate(utc(2026, 3, 1, 3), -12), { year: 2026, month: 2, day: 28 });
        assert.deepEqual(getLocalDate(utc(2028, 3, 1, 3), -5), { year: 2028, month: 2, day: 29 });
    });

    it("is the identity at offset 0", () => {
        assert.deepEqual(getLocalDate(utc(2026, 12, 19, 0, 0, 0), 0), { year: 2026, month: 12, day: 19 });
        assert.deepEqual(getLocalDate(utc(2026, 12, 19, 23, 59, 59), 0), { year: 2026, month: 12, day: 19 });
    });
});

describe("isInFuture", () => {
    const now = utc(2026, 12, 19, 20, 48);

    it("today and the past are not in the future", () => {
        assert.equal(isInFuture(2026, 12, 19, 0, now), false);
        assert.equal(isInFuture(2026, 12, 18, 0, now), false);
        assert.equal(isInFuture(1990, 12, 31, 0, now), false);
    });

    it("tomorrow is in the future", () => {
        assert.equal(isInFuture(2026, 12, 20, 0, now), true);
    });

    it("judges 'today' in the user's timezone, not UTC", () => {
        // 20:48 UTC on Dec 19 is already Dec 20 for someone at UTC+5
        assert.equal(isInFuture(2026, 12, 20, 5, now), false);
        // ...and still Dec 19 at UTC-7
        assert.equal(isInFuture(2026, 12, 20, -7, now), true);
    });

    it("handles the last day of a year and the first day of the next", () => {
        const newYearsEveLate = utc(2026, 12, 31, 23);
        assert.equal(isInFuture(2026, 12, 31, 0, newYearsEveLate), false);
        assert.equal(isInFuture(2027, 1, 1, 0, newYearsEveLate), true);
        assert.equal(isInFuture(2027, 1, 1, 5, newYearsEveLate), false); // already Jan 1 at UTC+5
    });

    it("handles the first day of a month still being the previous month elsewhere", () => {
        const justAfterMidnightUtc = utc(2027, 1, 1, 0, 30);
        assert.equal(isInFuture(2027, 1, 1, -5, justAfterMidnightUtc), true); // still Dec 31 at UTC-5
        assert.equal(isInFuture(2027, 1, 1, 0, justAfterMidnightUtc), false);
    });
});

describe("isBirthdayToday", () => {
    describe("first and last day of every month", () => {
        DAYS_IN_MONTH_2026.forEach((last, i) => {
            const month = i + 1;
            for (const day of [1, last]) {
                const date = toDateString(1990, month, day);
                it(`${date} matches only on ${month}/${day} (offset 0)`, () => {
                    assert.equal(isBirthdayToday(bday(date, 0), utc(2026, month, day, 0)), true, "start of day");
                    assert.equal(isBirthdayToday(bday(date, 0), utc(2026, month, day, 23, 59, 59)), true, "end of day");

                    const before = new Date(utc(2026, month, day).getTime() - 1000);
                    const after = new Date(utc(2026, month, day, 23, 59, 59).getTime() + 1000);
                    assert.equal(isBirthdayToday(bday(date, 0), before), false, "1s before midnight");
                    assert.equal(isBirthdayToday(bday(date, 0), after), false, "1s after the day ends");
                });
            }
        });
    });

    describe("month and year boundaries with timezone offsets", () => {
        it("Jan 1 birthday at UTC-5 starts at 05:00 UTC, not midnight UTC", () => {
            const b = bday("1990-01-01", -5);
            assert.equal(isBirthdayToday(b, utc(2027, 1, 1, 4, 59, 59)), false); // still Dec 31 there
            assert.equal(isBirthdayToday(b, utc(2027, 1, 1, 5, 0, 0)), true);
            assert.equal(isBirthdayToday(b, utc(2027, 1, 2, 4, 59, 59)), true);
            assert.equal(isBirthdayToday(b, utc(2027, 1, 2, 5, 0, 0)), false);
        });

        it("Dec 31 birthday at UTC-7 is still on at 06:59:59 UTC the next day", () => {
            const b = bday("1990-12-31", -7);
            assert.equal(isBirthdayToday(b, utc(2026, 12, 31, 6, 59, 59)), false); // still Dec 30 there
            assert.equal(isBirthdayToday(b, utc(2026, 12, 31, 7, 0, 0)), true);
            assert.equal(isBirthdayToday(b, utc(2027, 1, 1, 6, 59, 59)), true);
            assert.equal(isBirthdayToday(b, utc(2027, 1, 1, 7, 0, 0)), false);
        });

        it("Jan 31 birthday at UTC+12 starts at 12:00 UTC the day before", () => {
            const b = bday("1990-01-31", 12);
            assert.equal(isBirthdayToday(b, utc(2027, 1, 30, 11, 59, 59)), false);
            assert.equal(isBirthdayToday(b, utc(2027, 1, 30, 12, 0, 0)), true);
            assert.equal(isBirthdayToday(b, utc(2027, 1, 31, 11, 59, 59)), true);
            assert.equal(isBirthdayToday(b, utc(2027, 1, 31, 12, 0, 0)), false);
        });

        it("Mar 1 birthday does not fire on Feb 28 (non-leap) or Feb 29 (leap)", () => {
            const b = bday("1990-03-01", -5);
            assert.equal(isBirthdayToday(b, utc(2027, 3, 1, 4, 59, 59)), false); // Feb 28 local
            assert.equal(isBirthdayToday(b, utc(2027, 3, 1, 5, 0, 0)), true);
            assert.equal(isBirthdayToday(b, utc(2028, 3, 1, 4, 59, 59)), false); // Feb 29 local
            assert.equal(isBirthdayToday(b, utc(2028, 3, 1, 5, 0, 0)), true);
        });

        it("Feb 28 birthday still fires on Feb 28 in a leap year, and not on Feb 29", () => {
            const b = bday("1990-02-28", 0);
            assert.equal(isBirthdayToday(b, utc(2028, 2, 28, 12)), true);
            assert.equal(isBirthdayToday(b, utc(2028, 2, 29, 12)), false);
        });
    });

    describe("Feb 29 birthdays", () => {
        const b = bday("2000-02-29", 0);

        it("fires on Feb 29 in a leap year", () => {
            assert.equal(isBirthdayToday(b, utc(2028, 2, 29, 12)), true);
            assert.equal(isBirthdayToday(b, utc(2028, 2, 28, 12)), false);
            assert.equal(isBirthdayToday(b, utc(2028, 3, 1, 12)), false);
        });

        it("is celebrated on Feb 28 in a non-leap year", () => {
            assert.equal(isBirthdayToday(b, utc(2027, 2, 28, 12)), true);
            assert.equal(isBirthdayToday(b, utc(2027, 3, 1, 12)), false);
        });
    });

    describe("timezone offset handling", () => {
        it("treats offset 0 (UTC) as a real value, not as 'missing'", () => {
            // the old `offset || -5` turned 0 into -5, which makes this Dec 18 and returns false
            assert.equal(isBirthdayToday(bday("1990-12-19", 0), utc(2026, 12, 19, 0, 30)), true);
        });

        it("falls back to UTC-5 when no offset is stored", () => {
            const noOffset = { date: "1990-12-19" } as unknown as { date: string; utcTimezoneOffset: number };
            assert.equal(isBirthdayToday(noOffset, utc(2026, 12, 19, 4, 59)), false);
            assert.equal(isBirthdayToday(noOffset, utc(2026, 12, 19, 5, 0)), true);
        });

        it("ignores the birth year", () => {
            assert.equal(isBirthdayToday(bday("1961-12-19", -7), utc(2026, 12, 19, 19)), true);
            assert.equal(isBirthdayToday(bday("2024-12-19", -7), utc(2026, 12, 19, 19)), true);
        });
    });

    describe("existing database timestamps (legacy format)", () => {
        const legacyUtc = "Fri Dec 19 2026 00:00:00 GMT+0000 (Coordinated Universal Time)";

        it("still works for the exact example string", () => {
            assert.equal(isBirthdayToday(bday(legacyUtc, 0), utc(2026, 12, 19, 12)), true);
            assert.equal(isBirthdayToday(bday(legacyUtc, 0), utc(2026, 12, 18, 23, 59, 59)), false);
            assert.equal(isBirthdayToday(bday(legacyUtc, 0), utc(2026, 12, 20, 0, 0, 0)), false);
        });

        it("respects the stored user offset, not the offset inside the string", () => {
            const b = bday(legacyUtc, -7);
            assert.equal(isBirthdayToday(b, utc(2026, 12, 19, 6, 59, 59)), false);
            assert.equal(isBirthdayToday(b, utc(2026, 12, 19, 7, 0, 0)), true);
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
                assert.equal(isBirthdayToday(bday(date, -7), utc(2026, 12, 19, 19)), true, date);
                assert.equal(isBirthdayToday(bday(date, -7), utc(2026, 12, 18, 19)), false, date);
            }
        });

        it("works for legacy first/last day of month", () => {
            const jan1 = "Mon Jan 01 1990 00:00:00 GMT+0000 (Coordinated Universal Time)";
            const dec31 = "Mon Dec 31 1990 00:00:00 GMT+0000 (Coordinated Universal Time)";
            assert.equal(isBirthdayToday(bday(jan1, 0), utc(2027, 1, 1, 12)), true);
            assert.equal(isBirthdayToday(bday(dec31, 0), utc(2026, 12, 31, 12)), true);
            assert.equal(isBirthdayToday(bday(dec31, 0), utc(2027, 1, 1, 12)), false);
        });
    });

    it("an unreadable date is never a birthday", () => {
        assert.equal(isBirthdayToday(bday("garbage", 0), utc(2026, 12, 19, 12)), false);
        assert.equal(isBirthdayToday(bday("Invalid Date", 0), utc(2026, 12, 19, 12)), false);
    });
});

describe("decideRoleAction", () => {
    it("adds the role on a birthday when they don't have it", () => {
        assert.equal(decideRoleAction(true, false), "add");
    });

    it("removes a stale role when it is no longer their birthday", () => {
        assert.equal(decideRoleAction(false, true), "remove");
    });

    it("does nothing when state already matches (no repeat announcements)", () => {
        assert.equal(decideRoleAction(true, true), "none");
        assert.equal(decideRoleAction(false, false), "none");
    });
});
