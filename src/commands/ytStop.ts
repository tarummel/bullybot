import { Client, CommandInteraction, SlashCommandBuilder } from "discord.js";

import { YoutubeManager } from "../youtubeManager";

export const data = new SlashCommandBuilder()
    .setName("yt_stop")
    .setDescription("Stop the current playing audio");

export async function execute(client: Client, interaction: CommandInteraction) {
    if (!interaction.guildId) {
        return;
    }

    interaction.reply({
        content: "Stopping (use /yt_start to resume playing if autoplay is disabled)",
        allowedMentions: { repliedUser: false },
    });

    YoutubeManager.stop(interaction.guildId);
}
