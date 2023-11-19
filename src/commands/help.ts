import { commands } from "../commands";
import { CommandInteraction, SlashCommandBuilder } from "discord.js";

export const data = new SlashCommandBuilder()
    .setName("help")
    .setDescription("List all commands");

export async function execute(client: any, interaction: CommandInteraction) {
    console.log("commands", commands);
    console.log();

    const cmdOutputList = [];

    for (const cmd in commands) {
        const name = cmd.toString();
        if (commands[name as keyof typeof commands]) {
            const desc = commands[name as keyof typeof commands].data.description;
            // e.g. /help : List all commands
            const cmdOutput = `- /${name} : ${desc}`;
            cmdOutputList.push(cmdOutput);
        }
    }
    

    const title = "List of Commands";
    const msg = `${title}\n${cmdOutputList.join("\n")}`
    
    // const result = Math.random() * 2 ? "it's **HEADS**" :"it's **TAILS**";
    await interaction.reply("```" + msg + "```");
}
