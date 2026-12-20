import { Client, CommandInteraction, SlashCommandBuilder } from "discord.js";

import { YoutubeManager } from "../youtubeManager";

export const data = new SlashCommandBuilder()
    .setName("yt_shuffle")
    .setDescription("Shuffle the queue");

export async function execute(client: Client, interaction: CommandInteraction) {

    if (!interaction.guildId) {
        return;
    }

    YoutubeManager.shuffleQueue(interaction.guildId);

    interaction.reply({
        content: "Queue shuffled",
        allowedMentions: { repliedUser: false },
    });
}
