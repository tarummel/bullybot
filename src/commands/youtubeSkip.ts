import { Client, CommandInteraction, SlashCommandBuilder } from "discord.js";

import { YoutubeManager } from "../youtubeManager";

export const data = new SlashCommandBuilder()
    .setName("yt_skip")
    .setDescription("Skip and play the next in queue");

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
