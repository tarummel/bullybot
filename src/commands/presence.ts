import { Client, ChatInputCommandInteraction, SlashCommandBuilder } from "discord.js";


const ONLINE_STATUS = "status";
const ACTIVITY_NAME = "name";
const ACTIVITY_TYPE = "type";

const TYPE_STR_TO_NUM = new Map<string, number>([
    ["Playing", 0],
    ["Streaming", 1],
    ["Listening", 2],
    ["Watching", 3],
    ["Competing", 5],
    ["Custom", 4],
]);

const TYPE_NUM_TO_STRING = new Map<number, string>([
    [0, "Playing"],
    [1, "Streaming"],
    [2, "Listening"],
    [3, "Watching"],
    [4, "Custom"],
    [5, "Competing"],
]);

export const data = new SlashCommandBuilder()
    .setName("presence")
    .setDescription("Set the bot's online status, activity status and name")
    .addStringOption(option => option
        .setName("status")
        .setDescription("Online Status")
        .setRequired(true)
        .addChoices(
            { name: "Online", value: "online" },
            // { name: "Invisible", value: "invisible" },
            { name: "Idle", value: "idle" },
            { name: "Do Not Disturb", value: "dnd" },
        )
    )
    .addIntegerOption(option => option
        .setName("type")
        .setDescription("Activity Type")
        .setRequired(true)
        .addChoices(
            { name: "Playing", value: 0 },
            { name: "Streaming", value: 1 },
            { name: "Listening", value: 2 },
            { name: "Watching", value: 3 },
            { name: "Competing", value: 5 },
            { name: "Custom", value: 4 },        
        )
    )
    .addStringOption(option => option
        .setName("name")
        .setDescription("Activity Name")
        .setRequired(true)
    );

export async function execute(client: Client, interaction: ChatInputCommandInteraction) {
    const status = interaction.options.get(ONLINE_STATUS)?.value as string;
    const type = interaction.options.get(ACTIVITY_TYPE)?.value as number;
    const name = interaction.options.get(ACTIVITY_NAME)?.value as string;

    if (!client.user) {
        return;
    }

    client.user.setPresence({
        // @ts-ignore
        status,
        activities: [{
            name,
            type,
        }]
    });

    interaction.reply({
        content: `Setting presence to [${status}] [${TYPE_NUM_TO_STRING.get(type)}] [${name}] - this may take a while`,
        allowedMentions: { repliedUser: false },
    });
}
