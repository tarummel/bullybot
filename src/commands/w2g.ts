import { Client, CommandInteraction, SlashCommandBuilder } from "discord.js";
import { config } from "../config";

export const data = new SlashCommandBuilder()
    .setName("w2g")
    .setDescription("Posts the permanent w2g URL")

export async function execute(client: Client, interaction: CommandInteraction) {
    if (config.W2G_URL) {
        await interaction.reply({
            content: config.W2G_URL,
        });
    } else {
        await interaction.reply({
            content: "Error: Missing W2G_URL. If you see this then complain to Taylor.",
            allowedMentions: { repliedUser: false },
        });
    }
}