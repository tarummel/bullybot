import { Client, CommandInteraction, SlashCommandBuilder } from "discord.js";

import { YoutubeManager } from "../youtubeManager";

export const data = new SlashCommandBuilder()
    .setName("yt_stop")
    .setDescription("Clears the playlist queue");

export async function execute(client: Client, interaction: CommandInteraction) {
    if (!interaction.guildId) {
        return;
    }

    interaction.reply({
        content: "Stopped (use /yt_start to resume playing)",
        allowedMentions: { repliedUser: false },
    });

    YoutubeManager.stop(interaction.guildId);
}