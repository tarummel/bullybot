import { ChatInputCommandInteraction, EmbedBuilder, SlashCommandBuilder } from "discord.js";
import db from "../dbManager";

const TARGET_OPTION = "target";
const TITLE_OPTION = "subject";

export const data = new SlashCommandBuilder()
    .setName("rr_title")
    .setDescription("Edit the title of the Reaction Role message")
    .addStringOption((option) => option
        .setName(TARGET_OPTION)
        .setDescription("Reaction Role message ID")
        .setRequired(true)
    )
    .addStringOption((option) => option
        .setName(TITLE_OPTION)
        .setDescription("The main subject that will appear at the top in bold")
        .setRequired(true)
    );

export async function execute(client: any, interaction: ChatInputCommandInteraction) {
    const rrId = interaction.options.get(TARGET_OPTION)?.value as string;
    const title = interaction.options.get(TITLE_OPTION)?.value as string;

    if (!rrId || !title) {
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
        .setTitle(title);

    await message.edit({ embeds: [embed] });
    await interaction.reply({ content: `Editted ${rrId} title`, ephemeral: true });
}
