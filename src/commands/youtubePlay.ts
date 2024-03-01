import { Client, CommandInteraction, SlashCommandBuilder } from "discord.js";

import { YoutubeManager } from "../youtubeManager";

const OPTION_NAME = "youtube_url"

export const data = new SlashCommandBuilder()
    .setName("yt_play")
    .setDescription("Immediately plays the given video")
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

    if (!client || !client.user) {
        // typescript complains but this should never happen since
        // the client is only ever null when it's not logged in
        return;
    }

    const youtubeUrl = interaction.options.get(OPTION_NAME);
    if (!youtubeUrl) {
        return;
    }

    interaction.reply({
        content: "Playing...",
        allowedMentions: { repliedUser: false },
    });

    // @ts-ignore
    YoutubeManager.play(guild, voiceChannel, youtubeUrl.value as string);
}