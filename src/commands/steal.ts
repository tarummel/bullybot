import { Client, CommandInteraction, Emoji, SlashCommandBuilder } from "discord.js";
import helpers from "src/helpers";

const OPTION_NAME = "emoji";

export const data = new SlashCommandBuilder()
    .setName("steal")
    .setDescription("Copy an emoji to this server")
    .addStringOption(option => option
        .setName(OPTION_NAME)
        .setDescription("Emoji to copy")
        .setRequired(true)
    );

export async function execute(client: Client, interaction: CommandInteraction) {

    if (!interaction.guildId) {
        return;
    }

    const guild = client.guilds.cache.get(interaction.guildId);
    if (!guild) {
        return;
    }

    // format as <:name:id>
    const discordEmoji = interaction.options.get(OPTION_NAME)?.value as string;
    const nameId = discordEmoji.slice(2, -1).split(":");
    const newEmoji = await guild.emojis.create({ attachment: `https://cdn.discordapp.com/emojis/${nameId[1]}`, name: nameId[0] });    
   
    if (!newEmoji) {
        console.error("Error when trying to steal emoji", nameId, newEmoji)
        interaction.reply({ content: "👎"});
        return;
    }

    interaction.reply({
        content: `${newEmoji}`,
        allowedMentions: { repliedUser: false },
    });
}