import { Client, CommandInteraction, SlashCommandBuilder } from "discord.js";

import { YoutubeManager } from "../youtubeManager";

const OPTION_NAME = "video_index";

export const data = new SlashCommandBuilder()
    .setName("yt_shuffle")
    .setDescription("Removes the queued video (see /youtube_queue_list)")
    .addNumberOption(option => option
        .setName(OPTION_NAME)
        .setDescription("Song position as a NUMBER")
        .setRequired(true)
    );

export async function execute(client: Client, interaction: CommandInteraction) {

    if (!interaction.guildId) {
        return;
    }

    const guild = client.guilds.cache.get(interaction.guildId);
    if (!guild) {
        return;
    }

    const index = interaction.options.get(OPTION_NAME)?.value;
    if (!index) {
        return;
    }

    YoutubeManager.shuffleQueue(guild);
    interaction.reply({
        content: "Queue shuffled",
        allowedMentions: { repliedUser: false },
    });
}