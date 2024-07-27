import { YoutubeManager } from "../youtubeManager";
import { config } from "../config";
import { Client, CommandInteraction, SlashCommandBuilder } from "discord.js";

export const data = new SlashCommandBuilder()
    .setName("restart")
    .setDescription("Restart the bot");

export async function execute(client: Client, interaction: CommandInteraction) {
    if (!interaction.guildId) {
        return;
    }

    const username = interaction.user.tag;
    console.log("RESTART COMMAND ISSUED BY:", username);

    YoutubeManager.disconnect(interaction.guildId);

    interaction.reply("Restarting...")
        .then(() => client.destroy())
        .then(() => client.login(config.DISCORD_TOKEN));
}