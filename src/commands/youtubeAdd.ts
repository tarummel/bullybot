import { Client, CommandInteraction, SlashCommandBuilder } from "discord.js";

import { YoutubeManager } from "../youtubeManager";

const OPTION_NAME = "youtube_url";

export const data = new SlashCommandBuilder()
    .setName("yt_add")
    .setDescription("Adds a video to the queue")
    .addStringOption(option => option
        .setName(OPTION_NAME)
        .setDescription("Must be a valid Youtube URL")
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

    const youtubeUrl = interaction.options.get(OPTION_NAME)?.value;
    if (!youtubeUrl) {
        return;
    }

    const queuedVideo = await YoutubeManager.addToQueue(guild, youtubeUrl as string);
    if (queuedVideo) {
        interaction.reply({
            content: `Queued: ${queuedVideo.youtubeTitle}`,
            allowedMentions: { repliedUser: false },
        });
    } else {
        interaction.reply({
            content: "Something went wrong! Are you sure the URL is valid?",
            allowedMentions: { repliedUser: false },
        });
    }
}

    