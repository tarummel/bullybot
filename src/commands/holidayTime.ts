import { Client, ChatInputCommandInteraction, SlashCommandBuilder } from "discord.js";

const ROLE1_OPTION = "role1";
const ROLE2_OPTION = "role2";
const ROLE3_OPTION = "role3";

export const data = new SlashCommandBuilder()
    .setName("holiday_time")
    .setDescription("Group users by holiday theme roles!")
    .addRoleOption((option) => option
        .setName(ROLE1_OPTION)
        .setDescription("1st role group")
        .setRequired(true)
    )
    .addRoleOption((option) => option
        .setName(ROLE2_OPTION)
        .setDescription("2nd role group")
        .setRequired(true)
    )
    .addRoleOption((option) => option
        .setName(ROLE3_OPTION)
        .setDescription("3rd role group")
        .setRequired(true)
    );

export async function execute(client: Client, interaction: ChatInputCommandInteraction) {
    const first = interaction.options.get(ROLE1_OPTION)?.value as string;
    const second = interaction.options.get(ROLE2_OPTION)?.value as string;
    const third = interaction.options.get(ROLE3_OPTION)?.value as string;

    if (!first || !second || !third) {
        return;
    }

    if (!interaction.guildId) {
        return;
    }

    const guild = client.guilds.cache.get(interaction.guildId);
    if (!guild || !interaction.member) {
        return;
    }

    const members = Array.from(guild.members.cache.values());
    if (!members.length) {
        interaction.reply({
            content: "Something went wrong! Try again?",
            allowedMentions: { repliedUser: false },
        });
        return;
    }
    
    const buckets = [first, second, third];

    while (members.length > 0) {
        const targetBucket = members.length % buckets.length;
        const memberIndex = Math.floor((Math.random() * members.length));
        const member = members[memberIndex];
        await member.roles.add(buckets[targetBucket]);
        members.splice(memberIndex, 1);
    }

    await interaction.reply({
        content: "Holiday users have been shuffled!",
    });
}
  