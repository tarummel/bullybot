import { Client, CommandInteraction, GuildMember, SlashCommandBuilder } from "discord.js";
import db from "../dbManager";

export const data = new SlashCommandBuilder()
    .setName("birthday_role_delete")
    .setDescription("Deletes the bot-managed birthday role");

export async function execute(client: Client, interaction: CommandInteraction) {
    
    if (!interaction.guild){
        console.warn("Error getting guild ID when deleting role.");
        await interaction.reply("Error getting guild ID when deleting role. Please try again.");
        return;
    }

    const guildId = interaction.guild.id;
    const createdBdayRole = db.getGuildBirthdayRole(guildId);
    if (!createdBdayRole) {
        console.warn("No internal role found for", guildId);
        await interaction.reply("No birthday role found.");
        return;
    }

    
    const guildRole = interaction.guild.roles.cache.find(role => role.id === createdBdayRole.id);
    if (!guildRole) {
        console.warn("No guild role found for", guildId);
        await interaction.reply("No guild birthday role found.");
        return;
    }

    console.log("Deleting birthday role:", createdBdayRole.id, "guildId", guildId);
    await guildRole.delete();
    db.deleteCreatedRole(createdBdayRole.id);
    db.save();

    await interaction.reply("Deleted birthday role!");
}
