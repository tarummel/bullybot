import db from "../dbManager";
import { CommandInteraction, GuildMember, SlashCommandBuilder } from "discord.js";

export const data = new SlashCommandBuilder()
    .setName("delete_birthday")
    .setDescription("Removes your birthday from the server");

export async function execute(client: any, interaction: CommandInteraction) {
    const member = interaction.member as GuildMember;
    console.log(`Deleting birthday [memberId: ${member.id}]`);
    db.deleteBirthday(member.id);
    db.save();
    await interaction.reply("Birthday deleted :)");
}
