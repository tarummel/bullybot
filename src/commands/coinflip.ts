import { Client, CommandInteraction, SlashCommandBuilder } from "discord.js";

export const data = new SlashCommandBuilder()
    .setName("coinflip")
    .setDescription("Flips a coin");

export async function execute(client: Client, interaction: CommandInteraction) {
    const result = Math.floor(Math.random() * 2) ? "HEADS" : "TAILS";
    await interaction.reply(`You flip a coin and... **${result}**`);
}
