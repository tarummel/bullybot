import { Client, CommandInteraction, SlashCommandBuilder } from "discord.js";

import { YoutubeManager } from "../youtubeManager";

const OPTION_NAME = "keywords_or_url";

export const data = new SlashCommandBuilder()
    .setName("yt_add")
    .setDescription("Add a Youtube URL to the back of the queue")
    .addStringOption(option => option
        .setName(OPTION_NAME)
        .setDescription("Youtube URL")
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

    const keywordsOrUrl = interaction.options.get(OPTION_NAME)?.value as string;
    const queuedVideo = await YoutubeManager.addToQueue(guild, keywordsOrUrl);

    if (!queuedVideo) {
        interaction.reply({
            content: "Something went wrong! Are you sure the URL is valid?",
            allowedMentions: { repliedUser: false },
        });
        return;
    }

    interaction.reply({
        content: `Queued - ${queuedVideo.title}`,
        allowedMentions: { repliedUser: false },
    });
}
