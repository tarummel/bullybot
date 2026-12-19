import { Client, ChatInputCommandInteraction, SlashCommandBuilder } from "discord.js";

import { YoutubeManager } from "../youtubeManager";

const OPTION_NAME = "url";

export const data = new SlashCommandBuilder()
    .setName("yt_search")
    .setDescription("Search for a video by keywords or Youtube URL")
    .addStringOption(option => option
        .setName(OPTION_NAME)
        .setDescription("Space-seperated list of keywords or a valid Youtube URL")
        .setRequired(true)
    );

export async function execute(client: Client, interaction: ChatInputCommandInteraction) {
    if (!interaction.guildId) {
        return;
    }

    const keywordsOrUrl = interaction.options.get(OPTION_NAME)?.value as string;
    if (!keywordsOrUrl) {
        return;
    }

    const video = await YoutubeManager.getVideoMetaData(keywordsOrUrl);

    if (video) {
        const lines: string[] = [];
        lines.push(`Channel - ${video.author}`);
        lines.push(`Title - **${video.title}**`);
        lines.push(`URL - <${video.url}>`);
        lines.push(`Desc - ${video.description}`);

        interaction.reply({
            content: lines.join("\n"),
            allowedMentions: { repliedUser: false },
        });
    } else { 
        interaction.reply({
            content: "No result found. Please try again.",
            allowedMentions: { repliedUser: false },
        });
    }
}
