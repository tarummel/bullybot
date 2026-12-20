import "dotenv/config";

const NODE_ENV_STATES = ["development", "staging", "production"];
const { 
    NODE_ENV,
    DISCORD_TOKEN, 
    APPLICATION_ID, 
    DB_PATH, 
    YOUTUBE_API_KEY, 
    W2G_URL,
    ENABLE_BIRTHDAY_CRONJOB,
    ENABLE_CAT_CRONJOB,
    ENABLE_TWITCH_ALERTS_CRONJOB,
    ENABLE_EVENT_NOTIFICATIONS,
    ENABLE_EVENT_REMINDER,
    EVENT_REMINDER_LEAD_TIME_MINUTES,
} = process.env;

if (!NODE_ENV) {
    throw new ReferenceError("NODE_ENV not specified");
}

if (!NODE_ENV_STATES.includes(NODE_ENV)) {
    throw new ReferenceError(`NODE_ENV must be one of [${NODE_ENV_STATES.join(", ")}]`);
}

if (!DISCORD_TOKEN || !APPLICATION_ID) {
    throw new ReferenceError("Missing Discord TOKEN and/or APPLICATION_ID credentials");
}

if (!DB_PATH) {
    throw new ReferenceError("DB_PATH not specified");
}

if (!YOUTUBE_API_KEY) {
    console.warn("WARNING! YOUTUBE_API_KEY not found in .env. Youtube queries will not work!");
}

// if (!YOUTUBE_ACCESS_KEY) {
//     console.warn("WARNING! YOUTUBE_ACCESS_KEY not found in .env!")
// }

if (!W2G_URL) {
    console.warn("WARNING: W2G_URL not found in .env. /w2g is DISABLED");
}

const enableBirthdayCronjob = ENABLE_BIRTHDAY_CRONJOB === "true";
const enableCatCronjob = ENABLE_CAT_CRONJOB === "true";
const enableTwitchCronjob = ENABLE_TWITCH_ALERTS_CRONJOB === "true";

// master switch: starts scheduled events on time and pings the people interested in them
const enableEventNotifications = ENABLE_EVENT_NOTIFICATIONS === "true";
// extra on top of the master switch: also ping ahead of the start
const enableEventReminder = ENABLE_EVENT_REMINDER === "true";

const DEFAULT_EVENT_REMINDER_LEAD_TIME_MINUTES = 30;
let eventReminderLeadTimeMinutes = DEFAULT_EVENT_REMINDER_LEAD_TIME_MINUTES;
if (EVENT_REMINDER_LEAD_TIME_MINUTES) {
    const parsed = Number(EVENT_REMINDER_LEAD_TIME_MINUTES);
    if (Number.isInteger(parsed) && parsed > 0) {
        eventReminderLeadTimeMinutes = parsed;
    } else {
        console.warn(`WARNING: EVENT_REMINDER_LEAD_TIME_MINUTES must be a positive whole number, got "${EVENT_REMINDER_LEAD_TIME_MINUTES}". Using ${DEFAULT_EVENT_REMINDER_LEAD_TIME_MINUTES}`);
    }
}

if (!enableBirthdayCronjob) {
    console.warn("WARNING: Birthday cronjob is DISABLED");
}
if (!enableCatCronjob) {
    console.warn("WARNING: Cat cronjob is DISABLED");
}
if (!enableTwitchCronjob) {
    console.warn("WARNING: Twitch alerts cronjob is DISABLED");
}
if (!enableEventNotifications) {
    console.warn("WARNING: Event notifications are DISABLED");
    if (enableEventReminder) {
        console.warn("WARNING: ENABLE_EVENT_REMINDER has no effect while ENABLE_EVENT_NOTIFICATIONS is off");
    }
}

const isYoutubeAPIAvailable = !!YOUTUBE_API_KEY; // && !!YOUTUBE_ACCESS_KEY;

export const config = {
    DISCORD_TOKEN,
    APPLICATION_ID,
    DB_PATH,
    isYoutubeAPIAvailable,
    YOUTUBE_API_KEY,
    // YOUTUBE_ACCESS_KEY,
    W2G_URL,
    enableBirthdayCronjob,
    enableCatCronjob,
    enableTwitchCronjob,
    enableEventNotifications,
    enableEventReminder,
    eventReminderLeadTimeMinutes,
};
