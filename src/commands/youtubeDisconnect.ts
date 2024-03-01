import { Client, CommandInteraction, SlashCommandBuilder } from "discord.js";

import { YoutubeManager } from "../youtubeManager";

const LEAVE_MESSAGES = [
    "Goodbye",
    "Adios",
    "Sayonara",
    "Bye bye",
];

export const data = new SlashCommandBuilder()
    .setName("yt_disconnect")
    .setDescription("Disconnects the bot from voice");

export async function execute(client: Client, interaction: CommandInteraction) {
    if (!interaction.guildId) {
        return;
    }

    const msg = LEAVE_MESSAGES[Math.floor(Math.random() * LEAVE_MESSAGES.length)];

    YoutubeManager.disconnect(interaction.guildId);

    interaction.reply({
        content: msg,
        allowedMentions: { repliedUser: false },
    });
}