import { Client, CommandInteraction, SlashCommandBuilder } from "discord.js";

import { YoutubeManager } from "../youtubeManager";

const OPTION_NAME = "youtube_url"

export const data = new SlashCommandBuilder()
    .setName("yt_play")
    .setDescription("Play the given URL")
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

    const youtubeUrl = interaction.options.get(OPTION_NAME)?.value;
    if (!youtubeUrl) {
        return;
    }

    await interaction.reply({
        content: "Playing...",
        allowedMentions: { repliedUser: false },
    });

    // @ts-ignore
    YoutubeManager.play(interaction.guildId, voiceChannel, youtubeUrl);
}
