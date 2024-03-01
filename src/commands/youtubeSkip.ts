import { Client, CommandInteraction, SlashCommandBuilder } from "discord.js";

import { YoutubeManager } from "../youtubeManager";

export const data = new SlashCommandBuilder()
    .setName("yt_skip")
    .setDescription("Skips whatever is currently playing");

export async function execute(client: Client, interaction: CommandInteraction) {
    if (!interaction.guildId) {
        return;
    }

    interaction.reply({
        content: "Skipping...",
        allowedMentions: { repliedUser: false },
    });

    YoutubeManager.skip(interaction.guildId);
}