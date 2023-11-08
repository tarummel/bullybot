import { Client, Events, GatewayIntentBits, MessageReaction, PartialMessageReaction, PartialUser, Partials, User } from "discord.js";
import { deployCommands } from "./deployer";
import { commands } from "./commands";
import { modalSubmissions } from "./modalSubmits";
import { config } from "./config";
import db from "./dbManager";
import { getErrorMessage } from "./helpers";


const RETRY_DELAY = 1000 * 15;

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

// http:// and https:// are optional, twitter or x.com
const twitterRegex = /https\/\/(twitter|x)\.com\/[a-zA-Z0-9_]{1,15}\/status\/[0-9]{19}/g;

function findTwitterUrls(content: string): string[] | null {
    return content.match(twitterRegex) || null;
}

function updateTwitterUrls(oldUrls: string[]): string[] {
    const newUrls = [];
    const key = "./com/";
    for (let i = 0; i < oldUrls.length; i++) {
        const shift = oldUrls[i].indexOf(key) + key.length;
        newUrls.push("https://vxtwitter.com/" + oldUrls[i].slice(shift));
    }
    return newUrls;
    
}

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

client.once(Events.ClientReady, async () => {
    console.log("Discord bot ready");

    const guildIds = client.guilds.cache.map(guild => guild.id);

    console.log("Refreshing commands on existing servers...");
    for (const guildId of guildIds) {
        console.log("Refreshed: ", guildId);
        await deployCommands({ guildId: guildId})
    }
});

client.on(Events.GuildCreate, async (guild) => {
    console.log("Adding commands to new guild ID:", guild.id);
    await deployCommands({ guildId: guild.id });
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

    // TODO: Remove me later
    console.log(message.content);

    // if twitter.com or x.com content link 
    const oldTwitterUrl = findTwitterUrls(message.content);
    if (oldTwitterUrl) {
        const newUrl = updateTwitterUrls(oldTwitterUrl);
        console.log(`Updating URL from ${oldTwitterUrl} to ${newUrl}`)
        await message.reply(`Fixed the URL 4 u ❤️ - ${newUrl}`);
    }
});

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
        return;
    }
});

client.on(Events.MessageReactionAdd, async (reaction, user) => {
    handleMessageReaction("add", reaction, user);
});

client.on(Events.MessageReactionRemove, async (reaction, user) => {
    handleMessageReaction("remove", reaction, user);
});

function sleep(delay: number): Promise<any> {
    return new Promise((resolve) => setTimeout(resolve, delay));
}

function main(): void {
    let countdown = 10;
    while (countdown) {
        console.log("Starting discord bot...");

        try {
            client.login(config.TOKEN);
            countdown = 0;
            console.log("Shutting down...");
        } catch (error: unknown) {
            console.error("Fatal error:", error);
            countdown -= 1;
            console.warn("Waiting temporarily...");
            sleep(RETRY_DELAY);
            console.log("Attempting to restart...");
        }
    } 
}

main();
