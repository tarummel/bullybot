import { Client, CommandInteraction, SlashCommandBuilder } from "discord.js";

const MAX_POLL_SIZE = 9;
const INT_TO_EMOJI = new Map<number, string>([
    [0, "0️⃣"],
    [1, "1️⃣"],
    [2, "2️⃣"],
    [3, "3️⃣"],
    [4, "4️⃣"],
    [5, "5️⃣"],
    [6, "6️⃣"],
    [7, "7️⃣"],
    [8, "8️⃣"],
    [9, "9️⃣"],
]);
const INT_TO_DISCORD_EMOJI = new Map<number, string>([
    [0, ":zero:"],
    [1, ":one:"],
    [2, ":two:"],
    [3, ":three:"],
    [4, ":four:"],
    [5, ":five:"],
    [6, ":six:"],
    [7, ":seven:"],
    [8, ":eight:"],
    [9, ":nine:"],
]);

export const data = new SlashCommandBuilder()
    .setName("poll_create")
    .setDescription("Create a poll")
    .addStringOption(option => option
        .setName("option_1")
        .setDescription("option 1 | required")
        .setRequired(true)
        .setMinLength(1)
    )
    .addStringOption(option => option
        .setName("option_2")
        .setDescription("option 2 | required")
        .setRequired(true)
        .setMinLength(1)
    )
    .addStringOption(option => option
        .setName("option_3")
        .setDescription("option 3 | optional")
        .setRequired(false)
        .setMinLength(1)
    )
    .addStringOption(option => option
        .setName("option_4")
        .setDescription("option 4 | optional")
        .setRequired(false)
        .setMinLength(1)
    )
    .addStringOption(option => option
        .setName("option_5")
        .setDescription("option 5 | optional")
        .setRequired(false)
        .setMinLength(1)
    )
    .addStringOption(option => option
        .setName("option_6")
        .setDescription("option 6 | optional")
        .setRequired(false)
        .setMinLength(1)
    )
    .addStringOption(option => option
        .setName("option_7")
        .setDescription("option 7 | optional")
        .setRequired(false)
        .setMinLength(1)
    )
    .addStringOption(option => option
        .setName("option_8")
        .setDescription("option 8 | optional")
        .setRequired(false)
        .setMinLength(1)
    )
    .addStringOption(option => option
        .setName("option_9")
        .setDescription("option 9 | optional")
        .setRequired(false)
        .setMinLength(1)
    );

// @typescript-eslint/no-unused-vars
export async function execute(client: Client, interaction: CommandInteraction) {
    
    const options = [];
    for (let i = 1; i <= MAX_POLL_SIZE; i++) {
        const option = interaction.options.get(`option_${i}`)?.value;
        if (option) {
            options.push(`${INT_TO_EMOJI.get(i)}: ${option}`);
        }
    }

    const msg = await interaction.reply({
        content: `\`\`\`${options.join("\n")}\`\`\``,
        fetchReply: true,
    });

    for (let i = 1; i <= options.length; i++) {
        const emoji = INT_TO_EMOJI.get(i);
        if (emoji) {
            try {
                await msg.react(emoji);
            } catch (e: unknown) {
                await msg.react(emoji);
            }
        }
    }
}
