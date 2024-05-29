import { Client, CommandInteraction, SlashCommandBuilder } from "discord.js";

import { YoutubeManager } from "../youtubeManager";

const OPTION_NAME = "youtube_url";

export const data = new SlashCommandBuilder()
    .setName("yt_add")
    .setDescription("Search for a video (by keywords or Youtube URL) and add it to the queue")
    .addStringOption(option => option
        .setName(OPTION_NAME)
        .setDescription("Space-seperated list of keywords or a valid Youtube URL")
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
            content: `Queued - ${queuedVideo.title}`,
            allowedMentions: { repliedUser: false },
        });
    } else {
        interaction.reply({
            content: "Something went wrong! Are you sure the URL/keywords are valid?",
            allowedMentions: { repliedUser: false },
        });
    }
}
