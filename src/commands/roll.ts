import { CommandInteraction, SlashCommandBuilder } from "discord.js";

const DEFAULT_MAX_VALUE = 20;
const MAX = "max";

export const data = new SlashCommandBuilder()
    .setName("create_reaction_role")
    .setDescription("Opens the Reaction Role modal")
    .addIntegerOption(option => option
        .setName(MAX)
        .setDescription("Max value (default 20)")
        .setRequired(false)
        .setMinValue(0)
        .setMaxValue(Number.MAX_VALUE)
    );

export async function execute(client: any, interaction: CommandInteraction) {
    // Typescript doesn't detect the options, maybe because they're accessed by string name?
    // @ts-ignore
    const maxValue = interaction.options.getNumber(MAX)?.value || DEFAULT_MAX_VALUE;
    const result = (Math.random() * maxValue) + 1;
    await interaction.reply(`You rolled: ${result}`);
}
