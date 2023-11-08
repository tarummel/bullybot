import { ActionRowBuilder, CommandInteraction, ModalBuilder, RoleSelectMenuBuilder, SlashCommandBuilder, StringSelectMenuBuilder, StringSelectMenuOptionBuilder, TextInputBuilder, TextInputStyle } from "discord.js";

export const data = new SlashCommandBuilder()
    .setName("coinflip")
    .setDescription("Flips a coin");

export async function execute(client: any, interaction: CommandInteraction) {
    const result = Math.random() * 2 ? "heads" : "tails";
    await interaction.reply(result);
}
