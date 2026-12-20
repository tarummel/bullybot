import {  Client, ColorResolvable, ChatInputCommandInteraction, EmbedBuilder, PartialGroupDMChannel, SlashCommandBuilder, TextBasedChannel, TextChannel } from "discord.js";
import db from "../dbManager";
import helpers from "../helpers";

const TITLE_OPTION = "subject";
const DESCRIPTION_OPTION = "description";
const COLOR_OPTION = "color";

export const data = new SlashCommandBuilder()
    .setName("rr_build")
    .setDescription("Generate a new Reaction Role (you can edit this later)")
    .addStringOption((option) => option
        .setName(TITLE_OPTION)
        .setDescription("The main subject that will appear at the top in bold")
        .setRequired(true)
    )
    .addStringOption((option) => option
        .setName(DESCRIPTION_OPTION)
        .setDescription("The description that will appear below the title")
        .setRequired(true)
    )
    .addStringOption((option) => option
        .setName(COLOR_OPTION)
        .setDescription("as HEX value e.g. #12AB34")
        .setRequired(true)
    );

export async function execute(client: Client, interaction: ChatInputCommandInteraction) {
    const title = interaction.options.get(TITLE_OPTION)?.value as string;
    const description = interaction.options.get(DESCRIPTION_OPTION)?.value as string;
    const color = interaction.options.get(COLOR_OPTION)?.value as ColorResolvable;

    if (!title || !description || !color) {
        // make typescript shut up
        return;
    }

    const multilineDesc = helpers.injectEmbedNewlines(description);

    const embed = new EmbedBuilder()
        .setTitle(title)
        .setDescription(multilineDesc);
    try {
        embed.setColor(color);
    } catch (e: unknown) {
        embed.setColor(0xFFFFFF);
    }

    const channel = interaction.channel as TextChannel;
    if (!channel) {
        interaction.reply({ content: "Something went seriously wrong!", ephemeral: true });
        console.error("Unexpected no channel found on interaction:", interaction);
        return;
    }

    let rr = null;
    try {
        rr = await channel.send({ embeds: [embed] });
    } catch (e: any) {
        await interaction.reply({ content: "Something went wrong. Try redo-ing that command again (try up-arrow key to preview history)", ephemeral: true });
        console.error(`Something went wrong responding to ${channel.name}`);
        return;
    }

    db.addReactionRoleMessage(rr.id, []);
    db.save();

    await interaction.reply({ content: `This Reaction Role ID is **${rr.id}**. You can also find this by right-clicking the message and selecting "**Copy Message ID**" at any time.`, ephemeral: true });
}
