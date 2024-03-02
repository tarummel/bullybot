import { Client, ColorResolvable, CommandInteraction, SlashCommandBuilder } from "discord.js";
import db, { CreatedRoleTypes } from "../dbManager";

export const data = new SlashCommandBuilder()
    .setName("birthday_role_create")
    .setDescription("Creates the bot-managed birthday role");

export async function execute(client: Client, interaction: CommandInteraction) {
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
            await interaction.reply(msg);
            return;
        }
    }

    const role = await guild.roles.create({
        name: " 🎂",
        color: "LuminousVividPink" as ColorResolvable,
        reason: "Automated Bullybot birthday role created from /birthday_role_create.",
        hoist: true,
    });

    const msg = `Saving birthday role [guildId: ${guild.id}, roleId: ${role.id}]`;
    console.log(__filename, msg);

    // const member = interaction.member as GuildMember;
    db.addCreatedRole(CreatedRoleTypes.Birthday, guild.id, role.id);
    db.save();

    await interaction.reply(msg);
}
