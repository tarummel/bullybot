// import { Client, CommandInteraction, SlashCommandBuilder } from "discord.js";

// const DEFAULT_MAX_VALUE = 20;
// const MAX = "max";

// export const data = new SlashCommandBuilder()
//     .setName("roll")
//     .setDescription("Roll a dice (default d20)")
//     .addStringOption(option => option
//         .setDescription("Overrides the default max roll")
//         .setRequired(true)
//     );
//     .addStringOption(option => option
//         .setDescription("Overrides the default max roll")
//         .setRequired(true)
//     );
//     .addStringOption(option => option
//         .setDescription("Overrides the default max roll")
//         .setRequired(true)
//     );

// export async function execute(client: Client, interaction: CommandInteraction) {
//     const status = interaction.options.get(MAX)?.value as string;

//     if (!client.user) {
//         return;
//     }

//     client.user.setPresence({
//         status,
//         activity: {
//             name,
//             type,
//         }
//     });

//     await interaction.reply(`**${resultant}**`);
// }

export default {};
