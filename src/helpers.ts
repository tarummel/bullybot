import { ChannelType, Client, Guild, TextChannel } from "discord.js";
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

/**
 * The channel the bot uses for its announcements (birthdays, event notifications): the
 * admin-defined system channel, otherwise the first text channel we can find.
 */
function getAnnouncementChannel(guild: Guild): TextChannel | undefined {
    return guild.systemChannel ??
        guild.channels.cache.find((c): c is TextChannel => c.type === ChannelType.GuildText);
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
// https://pixiv.net/en/artworks/[contentId]
const PIXIV_REGEX = /https:\/\/(www\.)?pixiv\.net\/en\/artworks\/[a-zA-Z0-9_]{9}/g;

function replaceAllSpecialUrls(messageContent: string): string[] {
    const filtered = filterHiddenContent(messageContent);
    let u: string[] = [];
    u = u.concat(_findAndReplaceUrls(TWITTER_REGEX, filtered, "https://vxtwitter.com/", ".com/"));
    u = u.concat(_findAndReplaceUrls(REDDIT_REGEX, filtered, "https://vxreddit.com/", ".com/"));
    u = u.concat(_findAndReplaceUrls(TIKTOK_REGEX, filtered, "https://tnktok.com/", ".com/"));
    u = u.concat(_findAndReplaceUrls(BLUESKY_REGEX, filtered, "https://bskyx.app/", ".app/"));
    u = u.concat(_findAndReplaceUrls(INSTAGRAM_REGEX, filtered, "https://oginstagram.com/", ".com/"));
    u = u.concat(_findAndReplaceUrls(PIXIV_REGEX, filtered, "https://phixiv.net/", ".net/"));
    return u;
}


function startTwitchOnlineCronjob() {
    console.log("Enabling Twitch status cronjob");
    cron.schedule("*/1 * * * *", async () => {
        const nickname = "keychaindasdada";
        try {
            await axios.request({
                method: "HEAD",
                url: `https://static-cdn.jtvnw.net/previews-ttv/live_user_${nickname}-1x1.jpg`,
                maxRedirects: 0,
                validateStatus: function(status) {
                    return status == 200 || status == 302;
                }
            });
        } catch (e: unknown) {
            console.error("twitch status error", e);
        }


    });
}

function startCatCronjob(client: Client) {
    console.log("Enabling 19th Cat cronjob");
    cron.schedule("0 8 19 * *", async () => {
        console.log("Posting 19th cat");
        // TODO: change this when each bot runs more than one server
        const guild = client.guilds.cache.at(0) as Guild;
        const channel = guild.systemChannel as TextChannel;
        await channel.send("https://tenor.com/bVgiq.gif");
    });
}

const newlineRegex = /\\n/g;
function injectEmbedNewlines(text: string) {
    return text.replace(newlineRegex, "\n");
}

export default {
    getErrorMessage,
    getAnnouncementChannel,
    replaceAllSpecialUrls,
    startTwitchOnlineCronjob,
    startCatCronjob,
    injectEmbedNewlines,
};