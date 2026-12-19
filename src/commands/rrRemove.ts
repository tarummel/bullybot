import { Client, ChatInputCommandInteraction, SlashCommandBuilder } from "discord.js";
import db from "../dbManager";

const TARGET_OPTION = "target";
const EMOJI_OPTION = "emoji";
const ROLE_OPTION = "role";

export const data = new SlashCommandBuilder()
    .setName("rr_remove")
    .setDescription("Removes and unlinks a reaction role")
    .addStringOption((option) => option
        .setName(EMOJI_OPTION)
        .setDescription("Reaction role emoji to be deleted")
        .setRequired(true)
    )
    .addStringOption((option) => option
        .setName(TARGET_OPTION)
        .setDescription("Reaction Role message ID")
        .setRequired(true)
    );

export async function execute(client: Client, interaction: ChatInputCommandInteraction) {
    const rrId = interaction.options.get(TARGET_OPTION)?.value as string;
    const emoji = interaction.options.get(EMOJI_OPTION)?.value as string;

    if (!rrId || !emoji) {
        return;
    }

    const message = await interaction.channel?.messages.fetch(rrId);
    if (!message || !message?.author.bot) {
        await interaction.reply({ content: `No message found with ID ${rrId}`, ephemeral: true });
        return;
    }

    const existingRR = db.getReactionRoleMessage(rrId);
    if (!existingRR) {
        await interaction.reply({ content: `That isn't a Reaction Role message!`, ephemeral: true });
        return;
    }

    const deleted = db.deleteReactionRole(rrId, emoji);
    if (deleted) {
        db.save();
        message.reactions.cache.get(emoji)?.remove();
        await interaction.reply({ content: `${emoji} deleted`, ephemeral: true });
    } else {
        await interaction.reply({ content: `Reaction not found for ${emoji}`, ephemeral: true });
    }
}
