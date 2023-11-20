import { ActionRowBuilder, Client, CommandInteraction, ModalBuilder, SlashCommandBuilder, TextInputBuilder, TextInputStyle } from "discord.js";

export const data = new SlashCommandBuilder()
    .setName("add_birthday")
    .setDescription("Opens a window to input your birthday");

// @typescript-eslint/no-unused-vars
export async function execute(client: Client, interaction: CommandInteraction) {
    const modal = new ModalBuilder()
        .setCustomId("addBirthdayModal")
        .setTitle("Create Reaction Role");
    const firstNameInput = new TextInputBuilder()
        .setCustomId("firstNameInput")
        .setLabel("First Name (aka michael):")
        .setStyle(TextInputStyle.Short)
        .setMaxLength(16)
        .setRequired(true);
    const birthdayDateInput = new TextInputBuilder()
        .setCustomId("birthdayDateInput")
        .setLabel("Birthday (MM/DD/YYYY):")
        .setStyle(TextInputStyle.Short)
        .setMinLength(8)
        .setMaxLength(10)
        .setRequired(true);
    
    const r1 = new ActionRowBuilder<TextInputBuilder>().addComponents(firstNameInput);
    const r2 = new ActionRowBuilder<TextInputBuilder>().addComponents(birthdayDateInput);

    modal.addComponents(r1, r2);
    await interaction.showModal(modal);
}
