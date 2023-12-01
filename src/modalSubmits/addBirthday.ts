import { Client, GuildMember, ModalSubmitInteraction } from "discord.js";
import db from "../dbManager";

export async function execute(client: Client, interaction: ModalSubmitInteraction) {
    const bday = interaction.fields.getTextInputValue("birthdayDateInput");
    const name = interaction.fields.getTextInputValue("firstNameInput");

    const mdy = bday.split("/");
    // clear 0 padded month and days
    if (mdy[0].length == 2 && mdy[0].charAt(0) == "0") {
        mdy[0] = mdy[0].charAt(1);
    }
    if (mdy[1].length == 2 && mdy[1].charAt(0) == "0") {
        mdy[1] = mdy[1].charAt(1);
    }

    // MM/DD/YYYY valid format
    const date = new Date(mdy.join("/")).toString();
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