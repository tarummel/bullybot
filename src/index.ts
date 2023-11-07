import { Client, Events, GatewayIntentBits, Partials } from "discord.js";
import { deployCommands } from "./deployer";
import { commands } from "./commands";
import { modalSubmissions } from "./modalSubmits";
import { config } from "./config";
import db from "./dbManager";


const RETRY_DELAY = 1000 * 15;

const twitterRegex = /(https?:\/\/)?(twitter|x)\.com\/[a-zA-Z0-9_]{1,15}\/status\/[0-9]{19}/g;

function fixTwitterLink(url: string): string {
    const index = url.indexOf(".com/")
    return "https://fxtwitter" + url.slice(index);
}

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
    ],
});

client.once("ready", async () => {
    console.log("Discord bot ready");

    const guildIds = client.guilds.cache.map(guild => guild.id);

    console.log("Refreshing commands on existing servers...");
    for (const guildId of guildIds) {
        console.log("Refreshed: ", guildId);
        await deployCommands({ guildId: guildId})
    }
});

client.on("guildCreate", async (guild) => {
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

    // if twitter.com or x.com content link
    if (twitterRegex.test(message.content)) {
        await message.reply("Fixed the URL 4u ❤️ - " + fixTwitterLink(message.content));
    }
});

client.on("interactionCreate", async (interaction) => {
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

    return;
});

// Event entirely used for handling adding a reaction role to a member
client.on(Events.MessageReactionAdd, async (reaction, user) => {

    if (reaction.partial) {
        try {
            await reaction.fetch();
        } catch (error: unknown) {
            console.error("Something went wrong when fetching the reaction:", error);
            return;
        }
    }

    const reactionRoleMessage = db.getReactionRoleMessage(reaction.message.id);

    // unrelated message
    if (!reactionRoleMessage) {
        return;
    }

    // if the reaction came from the bot we skip
    if (reaction.message.author && reaction.message.author.id === user.id) {
        return;
    }

    // get the GuildMember from the global User id
    if (!reaction.message.guildId) {
        console.error("Reaction message guildId missing");
        return;
    }

    const guild = client.guilds.cache.get(reaction.message.guildId);

    if (!guild) {
        console.error("Failed to get guild using reaction.message.guildId:", reaction.message.guildId)
        return;
    }

    const member = guild.members.cache.get(user.id);

    if (!member) {
        console.error("Couldn't get GuildMember from User.id");
        return;
    }

    for (const reactionRole of reactionRoleMessage.reactionRoles) {
        const { emoji, roleIds } = reactionRole;
        if (reaction.emoji.name === emoji && roleIds.length > 0) {
            // TODO: get and set all roles but for now we'll take the first
            const guildRole = guild.roles.cache.find(role => role.id === roleIds[0]);
            if (guildRole) {
                await member.roles.add(guildRole);
            }
        }
    }
});

// Event entirely used for handling a reaction role removal
client.on(Events.MessageReactionRemove, async (reaction, user) => {
    if (reaction.partial) {
        try {
            await reaction.fetch();
        } catch (error: unknown) {
            console.error("Something went wrong when fetching the reaction:", error);
            return;
        }
    }

    const reactionRoleMessage = db.getReactionRoleMessage(reaction.message.id);

    if (!reaction.message.guildId) {
        console.error("Reaction message guildId missing");
        return;
    }

    const guild = client.guilds.cache.get(reaction.message.guildId);

    if (!guild) {
        console.error("Failed to get guild using reaction.message.guildId:", reaction.message.guildId)
        return;
    }

    const member = guild.members.cache.get(user.id);
    if (!member) {
        console.error("Couldn't get GuildMember from User.id");
        return;
    }

    for (const reactionRole of reactionRoleMessage.reactionRoles) {
        // console.log("inside iter reactionRole", reactionRole);
        const { emoji, roleIds } = reactionRole;
        // console.log("emoji", emoji, "roleIds", roleIds);
        // console.log("reaction.emoji", reaction.emoji)
        if (reaction.emoji.name === emoji && roleIds.length > 0) {
            // TODO: get and set all roles but for now we'll take the first
            const guildRole = guild.roles.cache.find(role => role.id === roleIds[0]);
            if (guildRole) {
                await member.roles.remove(guildRole);
            }
        }
    }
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
