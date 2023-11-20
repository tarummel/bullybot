import { Client, GuildMember, ModalSubmitInteraction } from "discord.js";
import db from "../dbManager";

export async function execute(client: Client, interaction: ModalSubmitInteraction) {
    const bday = interaction.fields.getTextInputValue("birthdayDateInput");
    const name = interaction.fields.getTextInputValue("firstNameInput");
    const dateArr = bday.split("-");

    if (dateArr.length !== 3) {
        console.warn(__filename, "Malformed birthdate given", dateArr.toString());
        return interaction.reply("Malformed birthdate given!");
    }

    const date = Date.parse(dateArr.reverse().join(" "));
    const guild = interaction.guild;

    if (!guild) {
        console.error("Error getting guild");
        return;
    }

    const member = interaction.member as GuildMember;
    console.log(`Adding birthday [guildId: ${interaction.guild.id}, memberId: ${member.id}. date: ${date}]`);
    db.addBirthday(interaction.guild.id, member.id, date, name);
    db.save();
    await interaction.reply("Birthday added!");
}