import { Client, ChatInputCommandInteraction, SlashCommandBuilder } from "discord.js";

import { YoutubeManager } from "../youtubeManager";

const OPTION_NAME = "video_index";

export const data = new SlashCommandBuilder()
    .setName("yt_remove")
    .setDescription("Remove the queued URL (use /yt_queue to find song number)")
    .addNumberOption(option => option
        .setName(OPTION_NAME)
        .setDescription("Song position as a NUMBER")
        .setRequired(true)
    );

export async function execute(client: Client, interaction: ChatInputCommandInteraction) {

    if (!interaction.guildId) {
        return;
    }

    const guild = client.guilds.cache.get(interaction.guildId);
    if (!guild) {
        return;
    }

    const index = interaction.options.get(OPTION_NAME)?.value;
    if (!index) {
        return;
    }

    const removed = YoutubeManager.removeAtQueue(guild, index as number);
    if (removed) {
        interaction.reply({
            content: `Removing ${removed.title}`,
            allowedMentions: { repliedUser: false },
        });
    } else {
        interaction.reply({
            content: `Nothing in queue found at ${index}`,
            allowedMentions: { repliedUser: false },
        });
    }    
}
