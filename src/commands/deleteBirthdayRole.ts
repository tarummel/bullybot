import { ColorResolvable, CommandInteraction, GuildMember, SlashCommandBuilder } from "discord.js";
import db, { CreatedRoleTypes } from "../dbManager";

export const data = new SlashCommandBuilder()
    .setName("create_birthday_role")
    .setDescription("Creates a Birthday role if there isn't one already");

export async function execute(client: any, interaction: CommandInteraction) {
    const bdays = db.getBirthdays();
    const member = interaction.member as GuildMember;
    for (const id in bdays) {
        console.log(id)
        const b = bdays[id];
        if (b.memberId === member.id) {
            const msg = "Deleted birthday role!";
            console.log(data.name, msg, member.id);
            db.deleteBirthday(b.id);
            db.save();
            return interaction.reply(msg);
        }
    }
    
    const msg = "Birthday not found!";
    console.log(msg, member.id);
    return interaction.reply(msg);
}
