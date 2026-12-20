import { Client, ChatInputCommandInteraction, Emoji, SlashCommandBuilder } from "discord.js";


const OPTION_NAME = "emoji";

export const data = new SlashCommandBuilder()
    .setName("steal")
    .setDescription("Copy an emoji to this server")
    .addStringOption(option => option
        .setName(OPTION_NAME)
        .setDescription("Emoji to copy")
        .setRequired(true)
    );

export async function execute(client: Client, interaction: ChatInputCommandInteraction) {

    if (!interaction.guildId) {
        return;
    }

    const guild = client.guilds.cache.get(interaction.guildId);
    if (!guild) {
        return;
    }

    // format as <[flag]:[name]:[id]>
    const discordEmoji = interaction.options.get(OPTION_NAME)?.value as string;
    const [flag, name, id] = discordEmoji.slice(1, -1)?.split(":");

    guild.emojis.create({ attachment: `https://cdn.discordapp.com/emojis/${id}`, name })
        .then((emoji) => {
            interaction.reply({
                content: `Added ${emoji}`,
                allowedMentions: { repliedUser: false },
            });
        }).catch((e) => {
            console.error(`Error when stealing ${flag}:${name}:${id}. Error: ${e}`);
            interaction.reply({ content: "👎"});
        });
}