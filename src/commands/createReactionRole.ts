import { ActionRowBuilder, CommandInteraction, ModalBuilder, RoleSelectMenuBuilder, SlashCommandBuilder, StringSelectMenuBuilder, StringSelectMenuOptionBuilder, TextInputBuilder, TextInputStyle } from "discord.js";

export const data = new SlashCommandBuilder()
    .setName("create_reaction_role")
    .setDescription("Opens the Reaction Role modal");

export async function execute(client: any, interaction: CommandInteraction) {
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
    
    const r1 = new ActionRowBuilder().addComponents(nameInput);
    const r2 = new ActionRowBuilder().addComponents(descriptionInput);
    const r3 = new ActionRowBuilder().addComponents(dataInput);

    // @ts-ignore
    modal.addComponents(r1, r2, r3);
    
    await interaction.showModal(modal);
}
