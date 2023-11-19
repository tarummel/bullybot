import { CommandInteraction, SlashCommandBuilder } from "discord.js";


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
    "Reply hazy, try again",
    "Ask again later",
    "Better not tell you now",
    "Cannot predict now",
    "Concentrate and ask again",
];

const BAD_ANSWERS = [
    "Don't count on it",
    "My reply is no",
    "My sources say no",
    "Outlook not so good",
    "Very doubtful",
];

const TYPE_EMOJI = [
    "🟩",
    "🟨",
    "🟥",
];

const ANSWERS = [GOOD_ANSWERS, NEUTRAL_ANSWERS, BAD_ANSWERS];

export const data = new SlashCommandBuilder()
    .setName("magic_8_ball")
    .setDescription("Shake the Magic 8-ball and receive an answer...");

export async function execute(client: any, interaction: CommandInteraction) {
    const type = Math.floor(Math.random() * ANSWERS.length);
    const answer = Math.floor(Math.random() * ANSWERS[type].length);
    const msg = `You shake the Magic 8-Ball and... ${TYPE_EMOJI[type]} ${ANSWERS[type][answer]}.`;
    await interaction.reply(msg);
}
