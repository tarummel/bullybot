import { Client, ChatInputCommandInteraction, SlashCommandBuilder } from "discord.js";
import db from "../dbManager";


const USERNAME_OPTION = "username";
const MESSAGE_OPTION = "message";
const CHANNEL_OPTION = "channel";

export const data = new SlashCommandBuilder()
    .setName("subscribe_twitch_notifications")
    .setDescription("Add your Twitch account to have notifications show up when you streaming!")
    .addStringOption((option) => option
        .setName(USERNAME_OPTION)
        .setDescription("Your account username e.g. https://twitch.tv/[username]")
        .setRequired(true)
    )
    .addStringOption((option) => option
        .setName(MESSAGE_OPTION)
        .setDescription("The alert message when you go live. Can includes @roles or @everyone.")
        .setRequired(true)
    )
    .addChannelOption((option) => option
        .setName(CHANNEL_OPTION)
        .setDescription("The channel these alerts will be sent to")
        .setRequired(true)
    );

export async function execute(client: Client, interaction: ChatInputCommandInteraction) {
    const username = interaction.options.get(USERNAME_OPTION)?.value as string;
    const msg = interaction.options.get(MESSAGE_OPTION)?.value as string;
    const channelId = interaction.options.get(CHANNEL_OPTION)?.value as string;

    if (!username || !msg || !channelId) {
        return;
    }

    // create database object

    await interaction.reply({ content: "", ephemeral: true });
}
