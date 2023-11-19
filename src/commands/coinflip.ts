import { CommandInteraction, SlashCommandBuilder } from "discord.js";

export const data = new SlashCommandBuilder()
    .setName("coinflip")
    .setDescription("Flips a coin");

export async function execute(client: any, interaction: CommandInteraction) {
    const result = Math.random() * 2 ? "it's **HEADS**" :"it's **TAILS**";
    await interaction.reply(result);
}
