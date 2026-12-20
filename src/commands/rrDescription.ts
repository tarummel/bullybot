import { ChatInputCommandInteraction, EmbedBuilder, SlashCommandBuilder } from "discord.js";
import db from "../dbManager";
import helpers from "../helpers";

const TARGET_OPTION = "target";
const DESCRIPTION_TARGET = "description";

export const data = new SlashCommandBuilder()
    .setName("rr_description")
    .setDescription("Edit the description of the Reaction Role message")
    .addStringOption((option) => option
        .setName(TARGET_OPTION)
        .setDescription("The Reaction Role message ID")
        .setRequired(true)
    )
    .addStringOption((option) => option
        .setName(DESCRIPTION_TARGET)
        .setDescription("New description")
        .setRequired(true)
    );

export async function execute(client: any, interaction: ChatInputCommandInteraction) {
    const rrId = interaction.options.get(TARGET_OPTION)?.value as string;
    const description = interaction.options.get(DESCRIPTION_TARGET)?.value as string;

    if (!rrId || !description) {
        return;
    }

    const message = await interaction.channel?.messages.fetch(rrId);
    if (!message || !message.author.bot) {
        return;
    }

    if (!db.getReactionRoleMessage(rrId) || message.embeds.length != 1) {
        await interaction.reply({ content: "No internal Reaction Role message found. If this is wrong, you should delete it and /rr_build again.", ephemeral: true });
        return;
    }

    const incEmbed = message.embeds[0];
    const multilineDesc = helpers.injectEmbedNewlines(description);
    const embed = EmbedBuilder.from(incEmbed)
        .setDescription(multilineDesc);

    await message.edit({ embeds: [embed] });
    await interaction.reply({ content: `Editted ${rrId} description`, ephemeral: true });
}