import db from "../dbManager";
import { CommandInteraction, GuildMember, SlashCommandBuilder } from "discord.js";

export const data = new SlashCommandBuilder()
    .setName("delete_birthday")
    .setDescription("Removes your birthday from the server");

export async function execute(client: any, interaction: CommandInteraction) {
    const member = interaction.member as GuildMember;
    
    console.log(`Deleting birthday [memberId: ${member.id}]`);
    const deleted = db.deleteBirthday(member.id);
    if (!deleted) {
        return await interaction.reply("No birthday found.");
    }

    db.save();
    return await interaction.reply("Birthday deleted :)");
}
