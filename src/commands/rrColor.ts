import { ColorResolvable, ChatInputCommandInteraction, EmbedBuilder, SlashCommandBuilder } from "discord.js";
import db from "../dbManager";

const TARGET_OPTION = "target";
const COLOR_OPTION = "color";

export const data = new SlashCommandBuilder()
    .setName("rr_color")
    .setDescription("Edit the color of the Reaction Role message")
    .addStringOption((option) => option
        .setName(TARGET_OPTION)
        .setDescription("The Reaction Role message ID")
        .setRequired(true)
    )
    .addStringOption((option) => option
        .setName(COLOR_OPTION)
        .setDescription("as HEX value e.g. #12AB34")
        .setRequired(true)
    );

export async function execute(client: any, interaction: ChatInputCommandInteraction) {
    const rrId = interaction.options.get(TARGET_OPTION)?.value as string;
    const color = interaction.options.get(COLOR_OPTION)?.value as ColorResolvable;

    if (!rrId || !color) {
        return;
    }

    const message = await interaction.channel?.messages.fetch(rrId);
    if (!message || !message.author.bot) {
        return;
    }

    if (!db.getReactionRoleMessage(rrId) || message.embeds.length != 1) {
        await interaction.reply({ content: `No internal Reaction Role message found. If this is wrong, you should delete it and /rr_build again.`, ephemeral: true });
        return;
    }

    const incEmbed = message.embeds[0];
    const embed = EmbedBuilder.from(incEmbed)
        .setColor(color);

    await message.edit({ embeds: [embed] });
    await interaction.reply({ content: `Set ${rrId} message color to ${color}`, ephemeral: true });
}
