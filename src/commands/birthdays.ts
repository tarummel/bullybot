import { Client, CommandInteraction, SlashCommandBuilder } from "discord.js";
import db from "../dbManager";


const UTC_TIMEZONE_OFFSET = new Map<number, string>([
    [-12, "International Date Line West"],
    [-11, "Samoa Time"],
    [-10, "French Polynesia Time"],
    [-9, "Alaska Time"],
    [-8, "Pacific Standard Time"],
    [-7, "Mountain Standard Time"],
    [-6, "Central Standard Time"],
    [-5, "Eastern Standard Time"],
    [-4, "Atlantic Standard Time"],
    [-3, "Argentina/Brazil Time"],
    [-2, "Greenland Standard Time"],
    [-1, "Cape Verde Time"],
    [0, "Coodinated Universal Time"],
    [1, "Central European Time"],
    [2, "Eastern European Time"],
    [3, "Moscow Standard Time"],
    [4, "Gulf Standard Time"],
    [5, "Uzbekistan Time"],
    [6, "Bangledesh Standard Time"],
    [7, "Western Indonesian Time"],
    [8, "China Standard Time"],
    [9, "Japan Standard Time"],
    [10, "Australian Eastern Standard Time"],
    [11, "Australian Eastern Standard Time +1"],
    [12, "Anadyr Time"],
]);

export const data = new SlashCommandBuilder()
    .setName("birthdays")
    .setDescription("Prints the list of birthdays");

export async function execute(client: Client, interaction: CommandInteraction) {
    const prettyBdays = [];
    const bdays = db.getBirthdays();

    for (const id in bdays) {
        const b = bdays[id];
        const date = new Date(b.date);

        const year = date.getFullYear();
        let month = (1 + date.getMonth()).toString();
        month = month.length > 1 ? month : '0' + month;
        let day = date.getDate().toString();
        day = day.length > 1 ? day : '0' + day;
        const dateFormat = month + '/' + day + '/' + year;

        const timezone = UTC_TIMEZONE_OFFSET.get(b.utcTimezoneOffset);

        prettyBdays.push(`${b.firstName} - ${dateFormat} (${timezone})`)
    }

    interaction.reply({
        content: `\`\`\`${prettyBdays.join('\n')}\`\`\``,
        allowedMentions: { repliedUser: false },
    });
}
