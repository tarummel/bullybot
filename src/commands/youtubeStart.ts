import { Client, CommandInteraction, SlashCommandBuilder } from "discord.js";

import { YoutubeManager } from "../youtubeManager";

export const data = new SlashCommandBuilder()
    .setName("yt_start")
    .setDescription("Starts playing from queue");

export async function execute(client: Client, interaction: CommandInteraction) {
    if (!interaction.guildId) {
        return;
    }

    interaction.reply({
        content: "Starting...",
        allowedMentions: { repliedUser: false },
    });

    YoutubeManager.start(interaction.guildId);
}