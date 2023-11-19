// import { ActionRowBuilder, CommandInteraction, ModalBuilder, RoleSelectMenuBuilder, SlashCommandBuilder, StringSelectMenuBuilder, StringSelectMenuOptionBuilder, TextInputBuilder, TextInputStyle } from "discord.js";

// export const data = new SlashCommandBuilder()
//     .setName("create_reaction_role")
//     .setDescription("Opens the Reaction Role modal");

// export async function execute(client: any, interaction: CommandInteraction) {
//     const modal = new ModalBuilder()
//         .setCustomId("reactionRoleModal")
//         .setTitle("Create Reaction Role");
//     const descriptionInput = new TextInputBuilder()
//         .setCustomId("descriptionInput")
//         .setLabel("Description")
//         .setStyle(TextInputStyle.Paragraph);
//     const dataInput = new TextInputBuilder()
//         .setCustomId("dataInput")
//         .setLabel("Data mappings")
//         .setStyle(TextInputStyle.Paragraph);
    
//     const row1 = new ActionRowBuilder().addComponents(descriptionInput);
//     const row2 = new ActionRowBuilder().addComponents(dataInput);

//     // @ts-ignore
//     modal.addComponents(row1, row2);
    
//     await interaction.showModal(modal);
// }

export {};