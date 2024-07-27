import { Client, CommandInteraction, SlashCommandBuilder } from "discord.js";


const ONLINE_STATUS = "status";
const ACTIVITY_NAME = "name";
const ACTIVITY_TYPE = "type";

export const data = new SlashCommandBuilder()
    .setName("presence")
    .setDescription("Set the bot's online status, activity name and status")
    .addStringOption(option => option
        .setName("status")
        .setDescription("Online Status")
        .setRequired(true)
        .addChoices(
            { name: "Online", value: "online" },
            { name: "Invisible", value: "invisible" },
            { name: "Idle", value: "idle" },
            { name: "Do Not Disturb", value: "dnd" },
        )
    )
    .addStringOption(option => option
        .setName("name")
        .setDescription("Activity Name")
        .setRequired(true)
    )
    .addStringOption(option => option
        .setName("type")
        .setDescription("Activity Type")
        .setRequired(true)
        .addChoices(
            { name: "Playing", value: "PLAYING" },
            { name: "Streaming", value: "STREAMING" },
            { name: "Listening", value: "LISTENING" },
            { name: "Watching", value: "WATCHING" },
            { name: "Competing", value: "COMPETING" },
            { name: "Custom", value: "CUSTOM" },
        )
    );

export async function execute(client: Client, interaction: CommandInteraction) {
    const status = interaction.options.get(ONLINE_STATUS)?.value as string;
    const name = interaction.options.get(ACTIVITY_NAME)?.value as string;
    const type = interaction.options.get(ACTIVITY_TYPE)?.value as string;

    if (!client.user) {
        return;
    }

    client.user.setPresence({
        // @ts-ignore
        status,
        activities: [{
            name,
            // @ts-ignore
            type,
        }]
    });

    interaction.reply({
        content: `Presence set to [${status}] [${name}] [${type}]`,
        allowedMentions: { repliedUser: false },
    });
}
