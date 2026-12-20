import { Client, ChatInputCommandInteraction, MessageFlags, SlashCommandBuilder } from "discord.js";


const OPTION_NAME = "message_id";
const SNOWFLAKE_REGEX = /^\d{17,20}$/;
// custom emoji are formatted as <[a]:[name]:[id]>, the "a" flag is only present for animated emoji
const CUSTOM_EMOJI_REGEX = /<(a?):(\w{2,32}):(\d{17,20})>/g;

export const data = new SlashCommandBuilder()
    .setName("steal_other")
    .setDescription("Copy the emoji from another message to this server")
    .addStringOption(option => option
        .setName(OPTION_NAME)
        .setDescription("ID of a message in this channel to copy emoji from")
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

    const messageId = (interaction.options.getString(OPTION_NAME, true)).trim();
    if (!SNOWFLAKE_REGEX.test(messageId) || !interaction.channel) {
        await interaction.reply({
            content: "That doesn't look like a message ID. Right click a message and choose Copy Message ID.",
            flags: MessageFlags.Ephemeral,
        });
        return;
    }

    // creating several emoji can take longer than the 3 seconds Discord allows for a reply
    await interaction.deferReply();

    let content: string;
    try {
        const message = await interaction.channel.messages.fetch(messageId);
        content = message.content;
    } catch (e) {
        console.error(`Error when fetching message ${messageId} for stealing. Error: ${e}`);
        await interaction.editReply({ content: "👎 Couldn't find that message in this channel" });
        return;
    }

    // dedupe by emoji id in case the same emoji is used more than once
    const found = new Map<string, { name: string, animated: boolean }>();
    for (const [, flag, name, id] of Array.from(content.matchAll(CUSTOM_EMOJI_REGEX))) {
        found.set(id, { name, animated: flag === "a" });
    }

    if (!found.size) {
        await interaction.editReply({ content: "👎 No custom emoji found in that message" });
        return;
    }

    const added: string[] = [];
    const failed: string[] = [];
    for (const [id, { name, animated }] of Array.from(found.entries())) {
        try {
            const emoji = await guild.emojis.create({
                attachment: `https://cdn.discordapp.com/emojis/${id}.${animated ? "gif" : "png"}`,
                name,
            });
            added.push(`${emoji}`);
        } catch (e) {
            console.error(`Error when stealing ${name}:${id} from message ${messageId}. Error: ${e}`);
            failed.push(name);
        }
    }

    const lines = [];
    if (added.length) {
        lines.push(`Added ${added.join(" ")}`);
    }
    if (failed.length) {
        lines.push(`👎 Couldn't add ${failed.join(", ")}`);
    }
    await interaction.editReply({ content: lines.join("\n") });
}
