import { Client, ChatInputCommandInteraction, SlashCommandBuilder } from "discord.js";

const DEFAULT_MAX_VALUE = 20;
const MAX = "max";

export const data = new SlashCommandBuilder()
    .setName("roll")
    .setDescription("Roll a dice (default d20)")
    .addIntegerOption(option => option
        .setName(MAX)
        .setDescription("Overrides the default max roll")
        .setRequired(false)
        .setMinValue(0)
        .setMaxValue(Number.MAX_SAFE_INTEGER)
    );

export async function execute(client: Client, interaction: ChatInputCommandInteraction) {
    const input = interaction.options.get(MAX)?.value as string;
    const maxLimit = parseInt(input) || DEFAULT_MAX_VALUE;
    const resultant = Math.floor(Math.random() * maxLimit) + 1;
    await interaction.reply(`**${resultant}**`);
}