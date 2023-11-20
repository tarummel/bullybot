import { Client, CommandInteraction, GuildMember, SlashCommandBuilder } from "discord.js";
import db from "../dbManager";

export const data = new SlashCommandBuilder()
    .setName("create_birthday_role")
    .setDescription("Deletes the bot-managed birthday role");

export async function execute(client: Client, interaction: CommandInteraction) {
    const bdays = db.getBirthdays();
    const member = interaction.member as GuildMember;
    for (const id in bdays) {
        console.log(id);
        const b = bdays[id];
        if (b.memberId === member.id) {
            const msg = "Deleted birthday role!";
            console.log(data.name, msg, member.id);
            db.deleteBirthday(b.id);
            db.save();
            await interaction.reply(msg);
            return;
        }
    }
    
    const msg = "Birthday not found!";
    console.log(msg, member.id);
    await interaction.reply(msg);
}
