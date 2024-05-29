import { Client, CommandInteraction, SlashCommandBuilder } from "discord.js";

import { YoutubeManager } from "../youtubeManager";

const SEARCH_OPTION = "search";

export const data = new SlashCommandBuilder()
    .setName("yt_search")
    .setDescription("Search for a video by keywords or Youtube URL")
    .addStringOption(option => option
        .setName(SEARCH_OPTION)
        .setDescription("Space-seperated list of keywords or a valid Youtube URL")
        .setRequired(true)
    );

export async function execute(client: Client, interaction: CommandInteraction) {
    if (!interaction.guildId) {
        return;
    }

    const keywordsOrUrl = interaction.options.get(SEARCH_OPTION)?.value as string;
    if (!keywordsOrUrl) {
        return;
    }

    const video = await YoutubeManager.getVideoMetaDataByUrl(keywordsOrUrl);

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
