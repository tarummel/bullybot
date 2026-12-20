import { Client, ChatInputCommandInteraction, SlashCommandBuilder } from "discord.js";
import db from "../dbManager";

const TARGET_OPTION = "target";
const EMOJI_OPTION = "emoji";
const ROLE_OPTION = "role";

export const data = new SlashCommandBuilder()
    .setName("rr_add")
    .setDescription("Attach a new reaction role to a reaction role message")
    .addStringOption((option) => option
        .setName(TARGET_OPTION)
        .setDescription("The Reaction Role message ID")
        .setRequired(true)
    )
    .addStringOption((option) => option
        .setName(EMOJI_OPTION)
        .setDescription("The reaction emoji")
        .setRequired(true)
    )
    .addRoleOption((option) => option
        .setName(ROLE_OPTION)
        .setDescription("The role associated with the reaction emoji")
        .setRequired(true)
    );

export async function execute(client: Client, interaction: ChatInputCommandInteraction) {
    const rrId = interaction.options.get(TARGET_OPTION)?.value as string;
    const emoji = interaction.options.get(EMOJI_OPTION)?.value as string;
    const roleId = interaction.options.get(ROLE_OPTION)?.value as string;

    if (!rrId || !emoji || !roleId) {
        return;
    }

    const message = await interaction.channel?.messages.fetch(rrId);
    if (!message || !message?.author.bot) {
        return;
    }

    const existingRR = db.getReactionRoleMessage(rrId);
    if (!existingRR) {
        return;
    }

    const roleName = await interaction.guild?.roles.fetch(roleId) || roleId;

    db.addReactionRole(rrId, emoji, roleId);
    db.save();

    message.react(emoji);
    await interaction.reply({ content: `${emoji} linked to ${roleName}`, ephemeral: true });
}
