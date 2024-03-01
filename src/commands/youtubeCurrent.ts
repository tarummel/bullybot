import { Client, CommandInteraction, SlashCommandBuilder } from "discord.js";

import { YoutubeManager } from "../youtubeManager";

export const data = new SlashCommandBuilder()
    .setName("yt_current")
    .setDescription("Shows whats playing now");

export async function execute(client: Client, interaction: CommandInteraction) {
    if (!interaction.guildId) {
        return;
    }

    const video = YoutubeManager.getCurrentlyPlaying(interaction.guildId);

    interaction.reply({
        content: `Currently playing: ${JSON.stringify(video, undefined, 4)}`,
        allowedMentions: { repliedUser: false },
    });
}