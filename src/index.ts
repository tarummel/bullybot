import { ChannelType, Client, Events, GatewayIntentBits, Guild, MessageReaction, PartialMessageReaction, PartialUser, Partials, TextChannel, User } from "discord.js";
import { deployCommands } from "./deployCommands";
import { commands } from "./commands";
import { modalSubmissions } from "./modalSubmits";
import { config } from "./config";
import db, { CreatedRoleTypes } from "./dbManager";
import { getErrorMessage, replaceRedditUrls, replaceTiktokUrls, replaceTwitterUrls } from "./helpers";
import cron from "node-cron";

// const RETRY_DELAY = 1000 * 15;
// let countdown = 10;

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
        await message.reply({
            content: urlsToReply.join(" "),
            allowedMentions: { repliedUser: false },
        });
        await message.suppressEmbeds(true);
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

    if (interaction.isModalSubmit()) {
        const { customId } = interaction;
        if (modalSubmissions[customId as keyof typeof modalSubmissions]) {
            modalSubmissions[customId as keyof typeof modalSubmissions].execute(client, interaction);
        }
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
        console.warn("Attempting to reconnect...");
        // reconnect();
        return;
    }

    // TODO: change this when a bot instance manages more than one server
    console.log("Refreshing commands on existing servers...");
    await deployCommands({ guildId: guildIds[0]});
    
    // for (let guildId of guildIds) {
    //     console.log("Refreshed Guild: ", guildId);
    //     // TODO: dont shortcut and properly store guilds this works 
    //     // because each bot is specific to one server
    //     gId = guildId
    //     await deployCommands({ guildId: guildId});
    // }

    console.log("Starting birthday cronjob...");
    // cronjob that runs every hour on the hour
    cron.schedule("0 * * * *", async () => {
        console.log("Running scheduled birthday cronjob...");
        const bdays = db.getBirthdays();
        const utcNow = new Date();

        // check for a birthday
        for (const id in bdays) {
            const b = bdays[id];
            const bdate = new Date(b.date);
            const tzOffset = b.utcTimezoneOffset || -5; // fallback east coast

            const utcAdjusted = new Date();
            // midnight for user's TZ from UTC in hours (as millseconds)
            utcAdjusted.setTime(utcNow.getTime() + (tzOffset*60*60*1000));
            // console.log("utcAdjusted", utcAdjusted.toString());
            // TODO: change this when each bot runs more than one server
            const guild = client.guilds.cache.at(0) as Guild;
            
            // admin-defined system channel OR fallback to the first text channel we can find
            const channel = guild.systemChannel || guild.channels.cache.filter(c => c.type === ChannelType.GuildText).at(0) as TextChannel;
            if (!channel) {
                const msg = "No channel found to send birthday message!";
                console.error(msg);
                console.error("guild", guild.toJSON(), "birthday", b);
                throw new Error(msg);
            }

            // the server owner is not in the members list 
            const member = await guild.members.fetch(b.memberId) || await guild.fetchOwner();
            if (!member) {
                const msg = "Couldn't get birthday member from cache";
                console.error(msg);
                console.error("guild", guild.toJSON(), "memberId", b.memberId);
                throw new Error(msg);
            }
            
            const birthdayRole = db.getCreatedRolesByType(CreatedRoleTypes.Birthday)[0] || null;
            const hasRole = !!member.roles.cache.get(birthdayRole.id);
            const isBirthday = bdate.getMonth() === utcAdjusted.getMonth() &&
                    bdate.getDate() === utcAdjusted.getDate();

            // clear out old birthday havers
            if (hasRole && !isBirthday) {
                console.log("Removing outdated birthday for ", member.user.globalName);
                member.roles.remove(birthdayRole.id);
                break;
            }

            try {
                // celebrate!
                if (isBirthday && !hasRole) {
                    console.log(`Happy birthday to ${member.id}`);
                    await channel.send(`🎉 It's ${member.user.globalName}'s birthday @everyone !!! 🎉`);
                    await channel.send(`Here's your present 🎁 https://itsyourbirthday.today/?name=${b.firstName} 🎁`);
                    await member.roles.add(birthdayRole.id);
                }
            } catch(error: unknown) {
                console.error(getErrorMessage(error));
            }
        }
    });
});

async function main() {
    console.log("Starting discord bot");
    await client.login(config.TOKEN);
    console.log("Exitting discord bot");
}

main();
