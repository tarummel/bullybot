import db from "../dbManager";
import { Client, ChatInputCommandInteraction, MessageFlags, SlashCommandBuilder } from "discord.js";
 
export const data = new SlashCommandBuilder()
    .setName("birthday_add")
    .setDescription("Add your birthday to get notifs on your birthday")
    .addStringOption(option => option
        .setName("first_name")
        .setDescription("first name")
        .setRequired(true)
        .setMinLength(1)
        .setMaxLength(100)
    )
    .addIntegerOption(option => option
        .setName("month")
        .setDescription("month")
        .setRequired(true)
        .addChoices(
            { name: "January", value: 1 },
            { name: "February", value: 2 },
            { name: "March", value: 3 },
            { name: "April", value: 4 },
            { name: "May", value: 5 },
            { name: "June", value: 6 },
            { name: "July", value: 7 },
            { name: "August", value: 8 },
            { name: "September", value: 9 },
            { name: "October", value: 10 },
            { name: "November", value: 11 },
            { name: "December", value: 12 },
        )
    )
    .addIntegerOption(option => option
        .setName("day")
        .setDescription("day")
        .setRequired(true)
        .setMinValue(1)
        .setMaxValue(31)
    )
    .addIntegerOption(option => option
        .setName("year")
        .setDescription("year")
        .setRequired(true)
        .setMinValue(1961)
    )
    .addIntegerOption(option => option
        .setName("timezone")
        .setDescription("timezone")
        .setRequired(true)
        .addChoices(
            { name: "International Date Line West (UTC-12)", value: -12 },
            { name: "Samoa Time (UTC-11)", value: -11 },
            { name: "French Polynesia Time (UTC-10)", value: -10 },
            { name: "Alaska Time (UTC-9)", value: -9 },
            { name: "Pacific Standard Time (UTC-8)", value: -8 },
            { name: "Mountain Standard Time (UTC-7)", value: -7 },
            { name: "Central Standard Time (UTC-6)", value: -6 },
            { name: "Eastern Standard Time (UTC-5)", value: -5 },
            { name: "Atlantic Standard Time (UTC-4)", value: -4 },
            { name: "Argentina/Brazil Time (UTC-3)", value: -3 },
            { name: "Greenland Standard Time (UTC-2)", value: -2 },
            { name: "Cape Verde Time (UTC-1)", value: -1 },
            { name: "Coordinated Universal Time (UTC)", value: 0 },
            { name: "Central European Time (UTC+1)", value: 1 },
            { name: "Eastern European Time (UTC+2)", value: 2 },
            { name: "Moscow Standard Time (UTC+3)", value: 3 },
            { name: "Gulf Standard Time (UTC+4)", value: 4 },
            { name: "Uzbekistan Time (UTC+5)", value: 5 },
            { name: "Bangladesh Standard Time (UTC+6)", value: 6 },
            { name: "Western Indonesian Time (UTC+7)", value: 7 },
            { name: "China Standard Time (UTC+8)", value: 8 },
            { name: "Japan Standard Time (UTC+9)", value: 9 },
            { name: "Australian Eastern Standard Time (UTC+10)", value: 10 },
            { name: "Solomon Islands Time (UTC+11)", value: 11 },
            { name: "Anadyr Time (UTC+12)", value: 12 },
        )
    );
 
const HOUR_MS = 60 * 60 * 1000;
 
/**
 * True only if year/month/day is a real calendar date (rejects e.g. Feb 31, Feb 29 in a
 * non-leap year). Uses UTC getters/setters only, so the server's local timezone is irrelevant.
 */
function isRealCalendarDate(year: number, month: number, day: number): boolean {
    const d = new Date(Date.UTC(year, month - 1, day));
    return d.getUTCFullYear() === year && d.getUTCMonth() === month - 1 && d.getUTCDate() === day;
}
 
/**
 * True if the given calendar date is after "today" as seen in the user's timezone.
 * Shifting the current instant by the user's offset and then reading UTC fields gives the
 * user's wall-clock date regardless of what timezone the server clock is set to.
 */
function isInFuture(year: number, month: number, day: number, utcOffsetHours: number): boolean {
    const userNow = new Date(Date.now() + utcOffsetHours * HOUR_MS);
    const todayKey = Date.UTC(userNow.getUTCFullYear(), userNow.getUTCMonth(), userNow.getUTCDate());
    return Date.UTC(year, month - 1, day) > todayKey;
}
 
const pad = (n: number, width = 2) => String(n).padStart(width, "0");
 
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function execute(client: Client, interaction: ChatInputCommandInteraction) {
    const name = interaction.options.getString("first_name", true).trim();
    const month = interaction.options.getInteger("month", true);
    const day = interaction.options.getInteger("day", true);
    const year = interaction.options.getInteger("year", true);
    const offset = interaction.options.getInteger("timezone", true);
 
    if (name.length === 0) {
        await interaction.reply({ content: "Please provide a non-empty name.", flags: MessageFlags.Ephemeral });
        return;
    }
 
    if (!isRealCalendarDate(year, month, day)) {
        console.warn("Invalid date given", { year, month, day });
        await interaction.reply({ content: "That date doesn't exist. Please check the month, day and year.", flags: MessageFlags.Ephemeral });
        return;
    }
 
    if (isInFuture(year, month, day, offset)) {
        console.warn("Birthday in the future given", { year, month, day, offset });
        await interaction.reply({ content: "Your birthday can't be in the future.", flags: MessageFlags.Ephemeral });
        return;
    }
 
    const guild = interaction.guild;
    if (!guild) {
        console.error("Error getting guild");
        await interaction.reply({ content: "This command can only be used in a server.", flags: MessageFlags.Ephemeral });
        return;
    }
 
    const memberId = interaction.user.id;
 
    // Store a plain calendar date (YYYY-MM-DD) rather than Date#toString(), which embeds the
    // server's local timezone. The user's UTC offset is stored separately.
    // Note: new Date("YYYY-MM-DD") parses as UTC midnight, so read it back with getUTC* methods.
    const date = `${pad(year, 4)}-${pad(month)}-${pad(day)}`;
 
    console.log(`Adding birthday [guildId: ${guild.id}, memberId: ${memberId}, utcOffset: ${offset}, date: ${date}]`);
 
    try {
        db.addBirthday(guild.id, memberId, date, name, offset);
        db.save();
    } catch (error: unknown) {
        console.error("Failed to save birthday", error);
        await interaction.reply({ content: "Something went wrong saving your birthday. Please try again.", flags: MessageFlags.Ephemeral });
        return;
    }
 
    await interaction.reply("Birthday added!");
}
 