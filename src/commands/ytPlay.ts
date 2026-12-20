import { Client, ChatInputCommandInteraction, SlashCommandBuilder } from "discord.js";

import { YoutubeManager } from "../youtubeManager";
import helpers from "../helpers";

const OPTION_NAME = "url";

export const data = new SlashCommandBuilder()
    .setName("yt_play")
    .setDescription("Play a video by Youtube URL")
    .addStringOption(option => option
        .setName(OPTION_NAME)
        .setDescription("Youtube URL")
        .setRequired(true)
        .setMinLength(1)
    );

export async function execute(client: Client, interaction: ChatInputCommandInteraction) {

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
        interaction.reply("This command only works if you're in a voice channel!");
        return;
    }

    const keywordsOrUrl = interaction.options.get(OPTION_NAME)?.value as string;
    const video = await YoutubeManager.getVideoMetaData(keywordsOrUrl);

    if (!video) {
        interaction.reply({
            content: "No results found :(",
            allowedMentions: { repliedUser: false },
        });
        return;
    }

    interaction.reply({
        content: `Now playing - **${video.title}**`,
        allowedMentions: { repliedUser: false },
    });

    try {
        // @ts-expect-error: VoiceBasedChannel may be a StageChannel, but playVideo() takes a VoiceChannel
        await YoutubeManager.playVideo(interaction.guildId, voiceChannel, video);
    } catch (error: any) {
        console.error("Error during video playback: ", helpers.getErrorMessage(error));
    }
}
