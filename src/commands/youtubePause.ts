import { Client, CommandInteraction, SlashCommandBuilder } from "discord.js";

import { YoutubeManager } from "../youtubeManager";

export const data = new SlashCommandBuilder()
    .setName("yt_pause")
    .setDescription("Pause or unpause the bot");

export async function execute(client: Client, interaction: CommandInteraction) {
    if (!interaction.guildId) {
        return;
    }

    YoutubeManager.pause(interaction.guildId);

    interaction.reply({
        content: "Pausing (use /yt_start to resume playing)",
        allowedMentions: { repliedUser: false },
    });
}
