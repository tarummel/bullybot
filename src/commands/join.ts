import { Client, CommandInteraction, SlashCommandBuilder } from "discord.js";

import { YoutubeManager } from "../youtubeManager";

export const data = new SlashCommandBuilder()
    .setName("yt_join")
    .setDescription("Make the bot join your current voice channel");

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
        interaction.reply("This command only works if you're in a voice channel!");
        return;
    }

    interaction.reply({
        content: "Joining...",
        allowedMentions: { repliedUser: false },
    });
    // @ts-expect-error: VoiceBasedChannel may be a StageChannel, but join() takes a VoiceChannel
    YoutubeManager.join(guild.id, voiceChannel);
}
