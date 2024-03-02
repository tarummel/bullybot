import { config } from "../config";
import { Client, CommandInteraction, SlashCommandBuilder } from "discord.js";

export const data = new SlashCommandBuilder()
    .setName("restart")
    .setDescription("Restart the bot");

export async function execute(client: Client, interaction: CommandInteraction) {
    const username = interaction.user.tag;
    console.log("RESTART COMMAND ISSUED BY: ", username);

    interaction.reply("Restarting...")
        .then(() => client.destroy())
        .then(() => client.login(config.TOKEN));
}