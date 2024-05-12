import { Client, CommandInteraction, SlashCommandBuilder } from "discord.js";

import { YoutubeManager } from "../youtubeManager";

export const data = new SlashCommandBuilder()
    .setName("yt_clear")
    .setDescription("Empty the queue");

export async function execute(client: Client, interaction: CommandInteraction) {
    if (!interaction.guildId) {
        return;
    }

    interaction.reply({
        content: "Playlist cleared",
        allowedMentions: { repliedUser: false },
    });

    YoutubeManager.clearQueue(interaction.guildId);
}
