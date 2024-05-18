import { Client, CommandInteraction, SlashCommandBuilder } from "discord.js";
import { config } from "../config";

export const data = new SlashCommandBuilder()
    .setName("w2g")
    .setDescription("Posts the permanent w2g URL")

export async function execute(client: Client, interaction: CommandInteraction) {
    const content = config.W2G_URL ? config.W2G_URL : "Looks like the Bot didn't set up the w2g like a clown"
    await interaction.reply({
        content: config.W2G_URL,
    });
}