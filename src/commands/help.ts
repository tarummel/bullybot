import { commands } from "../commands";
import { Client, CommandInteraction, SlashCommandBuilder } from "discord.js";

const TITLE = "List of Commands:";
const COLUMN_DELIMITER = " - ";
// const CMD_PAGING = 20;

// function buildRow(columns: string[]) {
//     return columns.map((c) => {
//         const diff = CMD_PAGING - c.length;
//         return c.padEnd(diff);
//     }).join(COLUMN_DELIMITER);
// }

export const data = new SlashCommandBuilder()
    .setName("help")
    .setDescription("Lists all commands");

export async function execute(client: Client, interaction: CommandInteraction) {
    const cmdOutputList = [];
    for (const name in commands) {
        if (commands[name as keyof typeof commands]) {
            const desc = commands[name as keyof typeof commands].data.description;
            // add / prefix and add 1 to length
            const cmdOutput = `/${name}${COLUMN_DELIMITER}${desc}`;
            cmdOutputList.push(cmdOutput);
        }
    }

    const msg = `${TITLE}\n${cmdOutputList.join("\n")}`;
    // markdown
    await interaction.reply("```" + msg + "```");
}
