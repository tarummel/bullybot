import { Client, CommandInteraction, SlashCommandBuilder } from "discord.js";


const GOOD_ANSWERS = [
    "It is certain",
    "It is decidedly so",
    "Without a doubt",
    "Yes definitely",
    "You may rely on it",
    "As I see it, yes",
    "Most likely",
    "Outlook good",
    "Yes",
    "Signs point to yes",
];

const NEUTRAL_ANSWERS = [
    "Maybe so",
    "Ask again later",
    "Better not tell you now",
    "Cannot predict now",
    "Outlook uncertain",
];

const BAD_ANSWERS = [
    "Don't count on it",
    "My reply is no",
    "My sources say no",
    "Outlook not so good",
    "Very doubtful",
];

const ANSWERS = [GOOD_ANSWERS, NEUTRAL_ANSWERS, BAD_ANSWERS];
const TYPE_EMOJI = ["😊", "😐", "😞"];
const QUESTION = "question";

export const data = new SlashCommandBuilder()
    .setName("magic_8_ball")
    .setDescription("Ask the Magic-8 Ball a question and receive an answer...")
    .addStringOption(option => option
        .setName(QUESTION)
        .setDescription("Your question for The Magic 8-Ball")
        .setRequired(false)
    );

// @typescript-eslint/no-unused-vars
export async function execute(client: Client, interaction: CommandInteraction) {
    const question = interaction.options.get(QUESTION)?.value;
    const type = Math.floor(Math.random() * ANSWERS.length);
    const answer = Math.floor(Math.random() * ANSWERS[type].length);
    const msg = question
        ? `> ${question}\n**${ANSWERS[type][answer]}** ${TYPE_EMOJI[type]}`
        : `You shake The Magic 8-Ball and... **${ANSWERS[type][answer]}** ${TYPE_EMOJI[type]}`;
    await interaction.reply(msg);
}
