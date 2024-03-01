import db from "../dbManager";
import { Client, CommandInteraction, GuildMember, SlashCommandBuilder } from "discord.js";

export const data = new SlashCommandBuilder()
    .setName("birthday_delete")
    .setDescription("Deletes your birthday from the server");

export async function execute(client: Client, interaction: CommandInteraction) {
    const member = interaction.member as GuildMember;
    
    console.log(`Deleting birthday [memberId: ${member.id}]`);
    const deleted = db.deleteBirthday(member.id);
    if (!deleted) {
        await interaction.reply("No birthday found.");
        return;
    }

    db.save();
    await interaction.reply("Birthday deleted :)");
}
