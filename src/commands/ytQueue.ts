import { Client, CommandInteraction, SlashCommandBuilder } from "discord.js";

import { YoutubeManager } from "../youtubeManager";

const MAX_TITLE_SIZE = 61;

export const data = new SlashCommandBuilder()
    .setName("yt_queue")
    .setDescription("List whats in the queue");

export async function execute(client: Client, interaction: CommandInteraction) {
    if (!interaction.guildId) {
        return;
    }

    const queue = YoutubeManager._getOrCreateQueue(interaction.guildId);
    if (queue.queue.length) {
        const lines = [];
        
        if (queue.currentVideo?.title) {
            lines.push(`Currently playing: ${queue.currentVideo.title}`);
            lines.push("####################################");
        }

        for (let i = 0; i < queue.queue.length; i++) {
            let title = queue.queue[i].title;
            if (title.length > MAX_TITLE_SIZE) {
                title = title.slice(0, MAX_TITLE_SIZE) + "...";
            }
            lines.push(`${i + 1} - ${title}`);
        }

        interaction.reply(`\`\`\`${lines.join("\n")}\`\`\``);
    } else {
        interaction.reply({
            content: "The queue is empty",
            allowedMentions: { repliedUser: false },
        });
    }
}
