import { ActionRowBuilder, Client, CommandInteraction, ModalBuilder, SlashCommandBuilder, TextInputBuilder, TextInputStyle } from "discord.js";

export const data = new SlashCommandBuilder()
    .setName("create_reaction_role")
    .setDescription("Opens a window for creating a reaction role");

export async function execute(client: Client, interaction: CommandInteraction) {
    const modal = new ModalBuilder()
        .setCustomId("reactionRoleModal")
        .setTitle("Create Reaction Role");
    const nameInput = new TextInputBuilder()
        .setCustomId("nameInput")
        .setLabel("Name")
        .setStyle(TextInputStyle.Short)
        .setMinLength(4)
        .setMaxLength(32)
        .setRequired(true);
    const descriptionInput = new TextInputBuilder()
        .setCustomId("descriptionInput")
        .setLabel("Description")
        .setStyle(TextInputStyle.Paragraph)
        .setRequired(true);
    const dataInput = new TextInputBuilder()
        .setCustomId("dataInput")
        .setLabel("Data mappings")
        .setStyle(TextInputStyle.Paragraph)
        .setRequired(true);
    
    const r1 = new ActionRowBuilder<TextInputBuilder>().addComponents(nameInput);
    const r2 = new ActionRowBuilder<TextInputBuilder>().addComponents(descriptionInput);
    const r3 = new ActionRowBuilder<TextInputBuilder>().addComponents(dataInput);

    modal.addComponents(r1, r2, r3);
    
    await interaction.showModal(modal);
}
