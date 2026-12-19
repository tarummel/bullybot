import db from "../dbManager";
import { Client, ChatInputCommandInteraction, GuildMember, SlashCommandBuilder } from "discord.js";

export const data = new SlashCommandBuilder()
    .setName("birthday_add")
    .setDescription("Add your birthday to get notifs on your birthday")
    .addStringOption(option => option
        .setName("first_name")
        .setDescription("first name")
        .setRequired(true)
        .setMinLength(1)
    )
    .addIntegerOption(option => option
        .setName("month")
        .setDescription("month")
        .setRequired(true)
        .addChoices(
            { name: 'January', value: 1 },
            { name: 'Febuary', value: 2 },
            { name: 'March', value: 3 },
            { name: 'April', value: 4 },
            { name: 'May', value: 5 },
            { name: 'June', value: 6 },
            { name: 'July', value: 7 },
            { name: 'August', value: 8 },
            { name: 'September', value: 9 },
            { name: 'October', value: 10 },
            { name: 'November', value: 11 },
            { name: 'December', value: 12 },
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
            { name: "International Date Line West (UTC-12)", value: -12, },
            { name: "Samoa Time (UTC-11)", value: -11, },
            { name: "French Polynesia Time (UTC-10)", value: -10, },
            { name: "Alaska Time (UTC-9)", value: -9, },
            { name: "Pacific Standard Time (UTC-8)", value: -8, },
            { name: "Mountain Standard Time (UTC-7)", value: -7, },
            { name: "Central Standard Time (UTC-6)", value: -6, },
            { name: "Eastern Standard Time (UTC-5)", value: -5, },
            { name: "Atlantic Standard Time (UTC-4)", value: -4, },
            { name: "Argentina/Brazil Time (UTC-3)", value: -3, },
            { name: "Greenland Standard Time  (UTC-2)", value: -2, },
            { name: "Cape Verde Time (UTC-1)", value: -1, },
            { name: "Coodinated Universal Time (UTC)", value: 0, },
            { name: "Central European Time (UTC+1)", value: 1, },
            { name: "Eastern European Time (UTC+2)", value: 2, },
            { name: "Moscow Standard Time (UTC+3)", value: 3, },
            { name: "Gulf Standard Time  (UTC+4)", value: 4, },
            { name: "Uzbekistan Time  (UTC+5)", value: 5, },
            { name: "Bangledesh Standard Time (UTC+6)", value: 6, },
            { name: "Western Indonesian Time (UTC+7)", value: 7, },
            { name: "China Standard Time (UTC+8)", value: 8, },
            { name: "Japan Standard Time (UTC+9)", value: 9, },
            { name: "Australian Eastern Standard Time (UTC+10)", value: 10, },
            { name: "Australian Eastern Standard Time +1 (UTC+11)", value: 11, },
            { name: "Anadyr Time (UTC+12)", value: 12, }
        )
    );
    

// @typescript-eslint/no-unused-vars
export async function execute(client: Client, interaction: ChatInputCommandInteraction) {
    const name = interaction.options.get("first_name")?.value as string;
    const month = interaction.options.get("month")?.value as number;
    const day = interaction.options.get("day")?.value as number;
    const year = interaction.options.get("year")?.value as number;
    const offset = interaction.options.get("timezone")?.value as number;

    const bday = [month, day, year].join("/");
    // MM/DD/YYYY valid format
    const date = new Date(bday).toString();
    if (date === "Invalid Date") {
        console.warn("Invalid date given", bday);
        await interaction.reply("Invalid date given");
        return;
    }

    // hour displacement from UTC e.g. east coast is -5 hours
    // let tz;
    // try {
    //     tz = parseInt(timezone);
    // } catch (error: unknown) {
    //     console.warn("Invalid timezone format given", timezone);
    //     await interaction.reply("Invalid timezone given");
    //     return;
    // }

    // // UTC lower and upper bounds
    // if (-11 < tz || tz < 14) {
    //     console.warn("Invalid timezone number given", timezone);
    //     await interaction.reply("Invalid timezone number given");
    //     return;
    // }

    const guild = interaction.guild;
    if (!guild) {
        console.error("Error getting guild");
        interaction.reply("Error with Discord API. Please try again.");
        return;
    }

    const member = interaction.member as GuildMember;
    console.log(`Adding birthday [guildId: ${interaction.guild.id}, memberId: ${member.id}, utcOffset: ${offset}, date: ${date}]`);
    db.addBirthday(interaction.guild.id, member.id, date, name, offset);
    db.save();

    await interaction.reply("Birthday added!")
}
