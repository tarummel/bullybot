import { Client, CommandInteraction, SlashCommandBuilder } from "discord.js";

import { YoutubeManager } from "../youtubeManager";
import helpers from "../helpers";

const OPTION_NAME = "youtube_url"

export const data = new SlashCommandBuilder()
    .setName("yt_play")
    .setDescription("Play a video by search keywords or Youtube URL")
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
    if (!guild || !interaction.member) {
        return;
    }

    const member = guild.members.cache.get(interaction.member.user.id);
    if (!member) {
        return;
    }

    const voiceChannel = member.voice.channel;
    if (!voiceChannel) {
        interaction.reply("This command only works if you're in a voice channel!")
        return;
    }

    const youtubeUrl = interaction.options.get(OPTION_NAME)?.value as string;
    if (!youtubeUrl.length) {
        interaction.reply({
            content: "Invalid URL?",
            allowedMentions: { repliedUser: false },
        });
    }

    const video = await YoutubeManager.getVideoMetaDataByUrl(youtubeUrl);

    if (video) {
        interaction.reply({
            content: `Now playing - **${video.title}**`,
            allowedMentions: { repliedUser: false },
        });
    } else {
        interaction.reply({
            content: "No results found :(",
            allowedMentions: { repliedUser: false },
        });
    }

    try {
        // @ts-ignore
        await YoutubeManager.playVideo(interaction.guildId, voiceChannel, video);
    } catch (error: any) {
        console.error("Error during video playback: ", helpers.getErrorMessage(error));
    }
}
