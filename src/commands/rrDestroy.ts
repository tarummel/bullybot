import { ChatInputCommandInteraction, SlashCommandBuilder } from "discord.js";
import db from "../dbManager";

const TARGET_OPTION = "target";

export const data = new SlashCommandBuilder()
    .setName("rr_destroy")
    .setDescription("Delete the Reaction Role message")
    .addStringOption((option) => option
        .setName(TARGET_OPTION)
        .setDescription("The Reaction Role message ID")
        .setRequired(true)
    );

export async function execute(client: any, interaction: ChatInputCommandInteraction) {
    const rrId = interaction.options.get(TARGET_OPTION)?.value as string;

    if (!rrId) {
        return;
    }

    const message = await interaction.channel?.messages.fetch(rrId);
    if (!message || !message?.author.bot) {
        return;
    }

    if (db.getReactionRoleMessage(rrId)) {
        
        db.deleteReactionRoleMessage(rrId);
        db.save();

        // do this after clearing the DB to prevent the event handling double-deleting
        await message.delete();

        await interaction.reply({ content: `Deleted message ${rrId}. If this didn't happen, you can safely delete it manually.`, ephemeral: true });
    } else {
        await interaction.reply({ content: `No reaction role message with ID ${rrId} found. If this is wrong, you can safely delete it manually.`, ephemeral: true });
    }   
}
