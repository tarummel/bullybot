import { Client, Events, GatewayIntentBits, MessageReaction, PartialMessageReaction, PartialUser, Partials, User } from "discord.js";
import { deployCommands } from "./deployCommands";
import { commands } from "./commands";
import { modalSubmissions } from "./modalSubmits";
import { config } from "./config";
import db from "./dbManager";
import { getErrorMessage, replaceRedditUrls, replaceTiktokUrls, replaceTwitterUrls } from "./helpers";


const RETRY_DELAY = 1000 * 15;
let countdown = 10;

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.GuildMessageReactions,
        GatewayIntentBits.DirectMessages,
        GatewayIntentBits.MessageContent,
    ],
    partials: [
        Partials.Message,
        Partials.Reaction,
        Partials.User,
    ],
});

client.on(Events.MessageCreate, async (message) => {
    // ignore bot messages
    if (message.author.id === client.user?.id) {
        return;
    }

    if (message.partial) {
        try {
            await message.fetch();
        } catch (error: unknown) {
            console.error("Something went wrong when fetching the message:", error);
            return;
        }
    }

    // collect URLs
    let urlsToReply: string[] = [];
    urlsToReply = urlsToReply.concat(replaceTwitterUrls(message.content));
    urlsToReply = urlsToReply.concat(replaceRedditUrls(message.content));
    urlsToReply = urlsToReply.concat(replaceTiktokUrls(message.content));

    if (urlsToReply.length) {
        console.log(`Changed URL(s) to [${urlsToReply}]`);
        await message.reply(`Fixed the URL(s) 4 u ❤️ - ${urlsToReply.join(" ")}`);
    }
});

async function handleMessageReaction(type: string, reaction: MessageReaction | PartialMessageReaction, user: User | PartialUser) {
    // sometimes Discord sends a partial which we need to check for
    if (reaction.partial) {
        try {
            await reaction.fetch();
        } catch (error: unknown) {
            console.error("Something went wrong while fetching from PartialMessageReaction:", getErrorMessage(error));
            return;
        }
    }

    const reactionRoleMessage = db.getReactionRoleMessage(reaction.message.id);

    // the message reacted to isn't one that we are tracking
    if (!reactionRoleMessage) {
        return;
    }

    if (user.partial) {
        try {
            await user.fetch();
        } catch (error: unknown) {
            console.error("Something went wrong when fetching from PartialUser:", getErrorMessage(error));
            return;
        }
    }

    // skip any messages sent by the bot
    if (reaction.message.author && reaction.message.author.id === user.id) {
        return;
    }

    if (!reaction.message.guildId) {
        console.error("Reaction message guildId was missing");
        return;
    }

    const guild = client.guilds.cache.get(reaction.message.guildId);
    if (!guild) {
        console.error("Failed to get guild using reaction.message.guildId", reaction.message.guildId)
        return;
    }

    // get the GuildMember associated with the global Discord User profile reacting
    const member = guild.members.cache.get(user.id);
    if (!member) {
        console.error("Couldn't get GuildMember from User", user.id);
        return;
    }

    for (const reactionRole of reactionRoleMessage.reactionRoles) {
        const { emoji, roleIds } = reactionRole;
        if (reaction.emoji.name === emoji && roleIds.length > 0) {
            // TODO: get and set all roles but for now we'll take the first
            const guildRole = guild.roles.cache.find(role => role.id === roleIds[0]);
            if (guildRole) {
                if (type === "add") {
                    await member.roles.add(guildRole);
                } else {
                    await member.roles.remove(guildRole);
                }
            }
        }
    }
}

client.on(Events.MessageReactionAdd, async (reaction, user) => {
    handleMessageReaction("add", reaction, user);
});

client.on(Events.MessageReactionRemove, async (reaction, user) => {
    handleMessageReaction("remove", reaction, user);
});

// when initialling joining a server
client.on(Events.GuildCreate, async (guild) => {
    console.log("Adding commands to new guild ID:", guild.id);
    await deployCommands({ guildId: guild.id });
});

// are /commands like /tableflip
client.on(Events.InteractionCreate, async (interaction) => {
    if (interaction.isCommand()) {
        const { commandName } = interaction;
        if (commands[commandName as keyof typeof commands]) {
            commands[commandName as keyof typeof commands].execute(client, interaction);
        }
        return;
    }

    if (interaction.isModalSubmit()) {
        const { customId } = interaction;
        if (modalSubmissions[customId as keyof typeof modalSubmissions]) {
            modalSubmissions[customId as keyof typeof modalSubmissions].execute(client, interaction);
        }
    }
});

function sleep(delay: number): Promise<any> {
    return new Promise((resolve) => setTimeout(resolve, delay));
}

function reconnect() {
    countdown--;
    console.warn("Destroying old session");
    client.destroy().then(() => {
        console.warn(`Waiting ${RETRY_DELAY / 1000}s...`);
        sleep(RETRY_DELAY);
        client.login(config.TOKEN)
    });
}

client.once(Events.ClientReady, async () => {
    console.log("Discord bot ready");

    const guildIds = client.guilds.cache.map(guild => guild.id);
    if (!guildIds) {
        console.error("Failed to get guildIds for command refresh");
        console.warn("Attempting to reconnect...");
        reconnect();
    }

    console.log("Refreshing commands on existing servers...");
    for (const guildId of guildIds) {
        console.log("Refreshed Guild: ", guildId);
        await deployCommands({ guildId: guildId});
    }
});

async function main() {
    while (countdown) {
        console.log("Starting discord bot");

        try {
            await client.login(config.TOKEN);
            countdown = 0;
            console.log("Shutting down...");
        } catch (error: unknown) {
            console.error("Fatal error:", getErrorMessage(error));
            countdown -= 1;
            console.warn(`Waiting ${RETRY_DELAY / 1000}s...`);
            sleep(RETRY_DELAY);
            console.log("Attempting to restart...");
        }
    } 
}

main();
