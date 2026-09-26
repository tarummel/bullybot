import { ChannelType, Client, Guild, TextChannel } from "discord.js";
import db, { CreatedRoleTypes } from "./dbManager";
import cron from "node-cron";
import axios from "axios";

function getErrorMessage(error: unknown): string {
    let msg;
  
    if (error instanceof Error) {
        msg = error.message;
    } else if (error && typeof error === "object" && "message" in error) {
        msg = String(error.message);
    } else if (typeof error === "string") {
        msg = error;
    } else {
        msg = "Something went horribly wrong.";
    }
  
    return msg;
}

function _findAndReplaceUrls(regex: RegExp, content: string, replacementUrl: string, targetKey: string) : string[] {
    const oldUrls = content.match(regex) || [];
    return oldUrls.map((url) => {
        const shift = url.indexOf(targetKey) + targetKey.length;
        return replacementUrl + url.slice(shift);
    });
}

function filterHiddenContent(messageContent: string): string {
    let copy = messageContent;
    let left = -1;
    let right = -1;
    while (true) {
        left = copy.indexOf("||");
        if (left != -1) {
            right = copy.indexOf("||", left + 2);
            if (right != -1) {
                copy = copy.slice(0, left) + copy.slice(right + 1);
                continue;
            }
        }
        break;
    }
    
    return copy;
}

// https://x.com/[username]/status/contentId/
const TWITTER_REGEX = /https:\/\/(twitter|x)\.com\/[a-zA-Z0-9_]{1,15}\/status\/[0-9]{19}/g;
// https://reddit.com/r/[subredditName]/comments/[commentId]/[contentId]/
const REDDIT_REGEX = /(https:\/\/(www\.)?)reddit\.com\/r\/[a-zA-Z0-9_]{3,21}\/comments\/[a-z0-9]{7}\/[a-zA-Z0-9]*/g;
// https://tiktok.com/@[username]/video/[contentId]/
const TIKTOK_REGEX = /https:\/\/(www\.)?tiktok\.com\/@[a-zA-Z0-9_]{1,24}\/video\/[0-9]{19}/g;
// https://bsky.app/profile/[username].bsky.social/post/[contentId]
const BLUESKY_REGEX = /https:\/\/bsky\.app\/profile\/.{1,50}\/post\/[a-zA-Z0-9]{13}/g;
// https://bsky.app/profile/[username].bsky.social/post/[contentId]
const INSTAGRAM_REGEX = /https:\/\/(www\.)?instagram\.com\/reel\/[a-zA-Z0-9_]{11}/g;

function replaceAllSpecialUrls(messageContent: string): string[] {
    const filtered = filterHiddenContent(messageContent);
    let u: string[] = [];
    u = u.concat(_findAndReplaceUrls(TWITTER_REGEX, filtered, 'https://vxtwitter.com/', '.com/'));
    u = u.concat(_findAndReplaceUrls(REDDIT_REGEX, filtered, 'https://rxddit.com/', '.com/'));
    u = u.concat(_findAndReplaceUrls(TIKTOK_REGEX, filtered, 'https://tnktok.com/', '.com/'));
    u = u.concat(_findAndReplaceUrls(BLUESKY_REGEX, filtered, 'https://bskyx.app/', '.app/'));
    u = u.concat(_findAndReplaceUrls(INSTAGRAM_REGEX, filtered, 'https://kkinstagram.com/', '.com/'));
    return u;
}

function startBirthdayCronjob(client: Client) {
    console.log("Enabling birthday cronjob");
    cron.schedule("0 * * * *", async () => {
        console.log("Running scheduled birthday cronjob...");
        const utcNow = new Date();

        // TODO: change this when each bot runs more than one server
        const guild = client.guilds.cache.at(0) as Guild;

        const bdays = db.getBirthdays();
        for (const id in bdays) {
            const b = bdays[id];
            const bdate = new Date(b.date);
            const tzOffset = b.utcTimezoneOffset || -5; // fallback east coast

            // midnight for user's TZ from UTC TZ in hours (as millseconds)
            const utcAdjusted = new Date();
            utcAdjusted.setTime(utcNow.getTime() + (tzOffset*60*60*1000));

            // admin-defined system channel OR fallback to the first text channel we can find
            const channel = guild.systemChannel || guild.channels.cache.filter(c => c.type === ChannelType.GuildText).at(0) as TextChannel;
            if (!channel) {
                const msg = "No channel found to send birthday message!";
                console.error(msg, "guild", guild.toJSON(), "birthday", b);
                throw new Error(msg);
            }

            // the server owner is not in the members list
            const member = await guild.members.fetch(b.memberId) || await guild.fetchOwner();
            if (!member) {
                const msg = "Couldn't get birthday member from cache";
                console.error(msg, "guild", guild.toJSON(), "memberId", b.memberId);
                continue;
            }

            const birthdayRole = db.getCreatedRolesByType(CreatedRoleTypes.Birthday)[0] || null;
            const hasRole = !!member.roles.cache.get(birthdayRole.id);
            const isBirthday = bdate.getMonth() === utcAdjusted.getMonth() &&
                    bdate.getDate() === utcAdjusted.getDate();

            // clear out old birthday havers
            if (hasRole && !isBirthday) {
                console.log("Removing outdated birthday for ", member.user.globalName);
                member.roles.remove(birthdayRole.id);
                continue;
            }

            try {
                // celebrate!
                if (isBirthday && !hasRole) {
                    console.log(`Happy birthday to ${member.id}`);
                    await channel.send(`🎉 It's ${member.user.globalName}'s birthday @everyone !!! 🎉`);
                    // await channel.send(`Here's your present 🎁 https://itsyourbirthday.today/?name=${b.firstName} 🎁`);
                    await member.roles.add(birthdayRole.id);
                }
            } catch(error: unknown) {
                console.error(getErrorMessage(error));
            }
        }
    });
}

function startTwitchOnlineCronjob(client: Client) {
    console.log("Enabling Twitch status cronjob");
    cron.schedule("*/1 * * * *", async () => {
        const nickname = "keychaindasdada";
        try {
            const response = await axios.request({
                method: "HEAD",
                url: `https://static-cdn.jtvnw.net/previews-ttv/live_user_${nickname}-1x1.jpg`,
                maxRedirects: 0,
                validateStatus: function(status) {
                    return status == 200 || status == 302
                }
            });
        } catch (e: unknown) {
            console.error("twitch status error", e);
        }


    });
}

function startCatCronjob(client: Client) {
    console.log('Enabling 19th Cat cronjob');
    cron.schedule("0 8 19 * *", async () => {
        console.log('Posting 19th cat');
        // TODO: change this when each bot runs more than one server
        const guild = client.guilds.cache.at(0) as Guild;
        const channel = guild.systemChannel as TextChannel;
        await channel.send('https://tenor.com/bVgiq.gif');
    });
}

const newlineRegex = /\\n/g;
function injectEmbedNewlines(text: string) {
    return text.replace(newlineRegex, "\n");
}

export default {
    getErrorMessage,
    replaceAllSpecialUrls,
    startBirthdayCronjob,
    startTwitchOnlineCronjob,
    startCatCronjob,
    injectEmbedNewlines,
};