import { CommandInteraction, SlashCommandBuilder } from "discord.js";

const DEFAULT_MAX_VALUE = 20;
const MAX = "max";

export const data = new SlashCommandBuilder()
    .setName("roll")
    .setDescription("Roll a random number")
    .addIntegerOption(option => option
        .setName(MAX)
        .setDescription(`Max (default ${DEFAULT_MAX_VALUE})`)
        .setRequired(false)
        .setMinValue(0)
        .setMaxValue(Number.MAX_SAFE_INTEGER)
    );

export async function execute(client: any, interaction: CommandInteraction) {
    // @ts-ignore
    const maxLimit = parseInt(interaction.options.get(MAX)?.value) || DEFAULT_MAX_VALUE;
    const resultant = Math.floor(Math.random() * maxLimit) + 1;
    await interaction.reply(`**${resultant}**`);
}