import { Client, GuildMember, ModalSubmitInteraction } from "discord.js";
import db from "../dbManager";

export async function execute(client: Client, interaction: ModalSubmitInteraction) {
    const bday = interaction.fields.getTextInputValue("birthdayDateInput");
    const name = interaction.fields.getTextInputValue("firstNameInput");

    // MM/DD/YYYY valid format
    const date = new Date(bday).toString();
    if (date === "Invalid Date") {
        console.warn("Invalid date given", bday);
        await interaction.reply("Invalid date given");
        return;
    }

    const guild = interaction.guild;
    if (!guild) {
        console.error("Error getting guild");
        interaction.reply("Error with Discord API. Please try again.");
        return;
    }

    const member = interaction.member as GuildMember;
    console.log(`Adding birthday [guildId: ${interaction.guild.id}, memberId: ${member.id}. date: ${date}]`);
    db.addBirthday(interaction.guild.id, member.id, date, name);
    db.save();

    await interaction.reply("Birthday added!");
}