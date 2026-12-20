import { Client, ChatInputCommandInteraction, SlashCommandBuilder } from "discord.js";

import { YoutubeManager } from "../youtubeManager";

const AUTOPLAY = "autoplay";

export const data = new SlashCommandBuilder()
    .setName("yt_autoplay")
    .setDescription("Enable or disable queue autoplay")
    .addIntegerOption(option => option
        .setName(AUTOPLAY)
        .setDescription("Should autoplay?")
        .setRequired(true)
        .addChoices(
            { name: "Yes", value: 1 },
            { name: "No", value: 0 },
        )
    );

export async function execute(client: Client, interaction: ChatInputCommandInteraction) {
    if (!interaction.guildId) {
        return;
    }
    
    const autoplayFlag = interaction.options.get(AUTOPLAY)?.value as number;
    YoutubeManager.setAutoPlay(interaction.guildId, !!autoplayFlag);

    const msg = autoplayFlag ? "Autoplay ENABLED" : "Autoplay DISABLED";
    interaction.reply({
        content: msg,
        allowedMentions: { repliedUser: false },
    });
}
