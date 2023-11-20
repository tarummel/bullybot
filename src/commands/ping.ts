import { Client, CommandInteraction, SlashCommandBuilder } from "discord.js";

export const data = new SlashCommandBuilder()
    .setName("ping")
    .setDescription("Pings the bot for latency information");

export async function execute(client: Client, interaction: CommandInteraction) {
    const latency = Date.now() - interaction.createdTimestamp;
    console.log(`Responding to ping [guildId: ${interaction.guildId}, userId: ${interaction.user.id}] in ${latency}ms`);
    await interaction.reply(`Pong: **${latency}ms**`);
}
