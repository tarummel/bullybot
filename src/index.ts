import { Client, Events, GatewayIntentBits, MessageReaction, PartialMessageReaction, PartialUser, Partials, User } from "discord.js";
import { deployCommands } from "./deployCommands";
import { commands } from "./commands";
import { config } from "./config";
import db from "./dbManager";
import helpers from "./helpers";

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.GuildMessageReactions,
        GatewayIntentBits.GuildVoiceStates,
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
    // ignore DMs
    if (!message.guild) {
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

    // ignore itself
    if (message.author.bot) {
        return;
    }

    // filter message for special URLs to redirect to for better embeds
    let urlsToReply: string[] = [];
    urlsToReply = urlsToReply.concat(helpers.replaceTwitterUrls(message.content));
    urlsToReply = urlsToReply.concat(helpers.replaceRedditUrls(message.content));
    urlsToReply = urlsToReply.concat(helpers.replaceTiktokUrls(message.content));

    if (urlsToReply.length) {
        console.log(`Changed URL(s) to [${urlsToReply}]`);
        await message.reply({
            content: urlsToReply.join(" "),
            allowedMentions: { repliedUser: false },
        });
        await message.suppressEmbeds(true);
    }
});

client.on(Events.MessageDelete, async (message) => {
    // ignore DMs
    if (!message.guild) {
        return;
    }

    if (db.getReactionRoleMessage(message.id)) {
        console.log(`Reaction Role Message ${message.id} deleted, clearing from DB`)
        db.deleteReactionRoleMessage(message.id);
        db.save();
    }
});

async function handleMessageReaction(type: string, reaction: MessageReaction | PartialMessageReaction, user: User | PartialUser) {
    // sometimes Discord sends a partial which we need to check for
    if (reaction.partial) {
        try {
            await reaction.fetch();
        } catch (error: unknown) {
            console.error("Something went wrong while fetching from PartialMessageReaction:", helpers.getErrorMessage(error));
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
            console.error("Something went wrong when fetching from PartialUser:", helpers.getErrorMessage(error));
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
        console.error("Failed to get guild using reaction.message.guildId", reaction.message.guildId);
        return;
    }

    // get the GuildMember associated with the global Discord User profile reacting
    const member = guild.members.cache.get(user.id);
    if (!member) {
        console.error("Couldn't get GuildMember from User", user.id);
        return;
    }

    for (const reactionRole of reactionRoleMessage.reactionRoles) {
        const { emoji, roleId } = reactionRole;
        if (reaction.emoji.name === emoji && roleId) {
            // TODO: get and set all roles but for now we'll take the first
            const guildRole = guild.roles.cache.find(role => role.id === roleId);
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

// When someone reactions to a message
client.on(Events.MessageReactionAdd, async (reaction, user) => {
    handleMessageReaction("add", reaction, user);
});

// When someone removes their reaction
client.on(Events.MessageReactionRemove, async (reaction, user) => {
    handleMessageReaction("remove", reaction, user);
});

// On any Guild Member change
// client.on(Events.GuildMemberUpdate, async (oldMember, newMember) => {
//     return;
// });

// when initializing joining a server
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
});

// function sleep(delay: number): Promise<any> {
//     return new Promise((resolve) => setTimeout(resolve, delay));
// }

// function reconnect() {
//     console.warn("Destroying old session");
//     client.destroy().then(() => {
//         console.warn(`Waiting ${RETRY_DELAY / 1000}s...`);
//         sleep(RETRY_DELAY);
//         client.login(config.TOKEN);
//     });
// }

// Runs when the client is connected and ready
client.once(Events.ClientReady, async () => {
    console.log("Discord bot ready");

    const guildIds = client.guilds.cache.map(guild => guild.id);
    if (!guildIds.length) {
        console.error("Failed to get guildIds for command refresh");
        return;
    }

    for (let guildId of guildIds) {
        console.log("Refreshed Guild: ", guildId);
        await deployCommands({ guildId: guildId});
    }

    console.log("Starting birthday cronjob...");
    helpers.startBirthdayCronjob(client);
});

async function main() {
    console.log("Starting discord bot");
    await client.login(config.TOKEN);
    console.log("Exitting discord bot");
}

main();
