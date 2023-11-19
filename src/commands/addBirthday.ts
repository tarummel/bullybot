import { ActionRowBuilder, CommandInteraction, ModalBuilder, SlashCommandBuilder, TextInputBuilder, TextInputStyle } from "discord.js";

export const data = new SlashCommandBuilder()
    .setName("add_birthday")
    .setDescription("Add your birthday to the server");

export async function execute(client: any, interaction: CommandInteraction) {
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
        .setLabel("Birthday (DD-MM-YYYY):")
        .setStyle(TextInputStyle.Short)
        .setMinLength(8)
        .setMaxLength(10)
        .setRequired(true);
    
    const r1 = new ActionRowBuilder().addComponents(firstNameInput);
    const r2 = new ActionRowBuilder().addComponents(birthdayDateInput);

    // @ts-ignore
    modal.addComponents(r1, r2);
    await interaction.showModal(modal);
}
