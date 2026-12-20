import { Client, Events, GatewayIntentBits, MessageReaction, PartialMessageReaction, PartialUser, Partials, User } from "discord.js";
import { deployCommands } from "./deployCommands";
import { commands } from "./commands";
import { config } from "./config";
import db from "./dbManager";
import helpers from "./helpers";
import { startBirthdayCronjob } from "./birthdays";
import { startEventNotifications } from "./events";
import { YoutubeManager } from "./youtubeManager";


const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.GuildMessageReactions,
        GatewayIntentBits.GuildVoiceStates,
        GatewayIntentBits.DirectMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildScheduledEvents,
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

    const urlsToReply = helpers.replaceAllSpecialUrls(message.content);
    if (urlsToReply.length) {
        console.log(`Changed URL(s) to [${urlsToReply}]`);
        await message.reply({
            content: urlsToReply.join(" "),
            allowedMentions: { repliedUser: false },
        });

        message.suppressEmbeds(true);
        setTimeout(() => {
            message.suppressEmbeds(true);
        }, 2500);
    }
});

// client.on(Events.MessageDelete, async (message) => {
// if (message.partial) {
//     await message.fetch(true);
// }

// // ignore DMs
// if (!message.guild) {
//     return;
// }

// if (db.getReactionRoleMessage(message.id)) {
//     console.log(`Reaction Role Message ${message.id} deleted, clearing from DB`)
//     db.deleteReactionRoleMessage(message.id);
//     db.save();
// }
// });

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

client.on(Events.MessageReactionAdd, async (reaction, user) => {
    handleMessageReaction("add", reaction, user);
});

client.on(Events.MessageReactionRemove, async (reaction, user) => {
    handleMessageReaction("remove", reaction, user);
});

// when users join/leave channel
client.on(Events.VoiceStateUpdate, (oldState, newState) => {
    const clientId = client.user?.id;
    if(!clientId || !oldState.channel) {
        return;
    }

    // disconnect itself if it's the last user in the voice channel
    if (oldState.channel.members.size == 1 && oldState.channel.members.get(clientId)) {
        YoutubeManager.disconnect(newState.guild.id);
    }
});

// when initially joining a server
client.on(Events.GuildCreate, async (guild) => {
    console.log("Adding commands to new guild ID:", guild.id);
    await deployCommands({ guildId: guild.id });
});

// event triggered when /commands like /tableflip are inputted
client.on(Events.InteractionCreate, async (interaction) => {
    if (interaction.isChatInputCommand()) {
        const { commandName } = interaction;
        if (commands[commandName as keyof typeof commands]) {
            commands[commandName as keyof typeof commands].execute(client, interaction);
        }
        return;
    }
});

client.once(Events.ClientReady, async () => {
    console.log("Discord client ready");

    const guildIds = client.guilds.cache.map(guild => guild.id);
    if (!guildIds.length) {
        throw Error("Failed to get guildIds for command refresh");
    }

    for (const guildId of guildIds) {
        console.log("Deploying commands to Guild:", guildId);
        await deployCommands({ guildId: guildId });
    }

    if (config.enableBirthdayCronjob) {
        startBirthdayCronjob(client);
    }
    if (config.enableEventNotifications) {
        await startEventNotifications(client);
    }
    if (config.enableCatCronjob) {
        helpers.startCatCronjob(client);
    }
    if (config.enableTwitchCronjob) {
        helpers.startTwitchOnlineCronjob();
    }
});

async function clientConnect() {
    await client.login(config.DISCORD_TOKEN);
}

client.on(Events.ShardDisconnect, async () => {
    setTimeout(() => {
        console.log("Disconnected. Waiting 60 seconds before trying to reconnect.");
    }, 60 * 1000);
    clientConnect();
});

async function main() {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- loaded here, after the other modules, so it only patches console at startup
    require("./logger");
    clientConnect();
}

main();
