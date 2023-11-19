import { ColorResolvable, CommandInteraction, GuildMember, SlashCommandBuilder } from "discord.js";
import db, { CreatedRoleTypes } from "../dbManager";

export const data = new SlashCommandBuilder()
    .setName("create_birthday_role")
    .setDescription("Creates a Birthday role if there isn't one already");

export async function execute(client: any, interaction: CommandInteraction) {
    const roles = db.getCreatedRoles();
    const guild = interaction.guild;
    if (!guild) {
        console.error(data.name, "Error getting guild");
        return;
    }

    for (const k in roles) {
        const v = roles[k];
        console.log(v);
        if (v.type == CreatedRoleTypes.Birthday && v.guildId === guild.id) {
            const msg = "Birthday role already exists";
            console.log(data.name, msg);
            return interaction.reply(msg);
        }
    }

    const role = await guild.roles.create({
        name: " 🎂",
        color: "LuminousVividPink" as ColorResolvable,
        reason: "Automated birthday role created when /create_birthday_role is used.",
        hoist: true,
    });

    const msg = `Saving birthday role [guildId: ${guild.id}, roleId: ${role.id}]`;
    console.log(__filename, msg);

    // const member = interaction.member as GuildMember;
    db.addCreatedRole(CreatedRoleTypes.Birthday, guild.id, role.id);
    db.save();

    return interaction.reply(msg);
}
