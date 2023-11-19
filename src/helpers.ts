export function getErrorMessage(error: unknown): string {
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

function findByRegex(regex: RegExp, content: string): string[] {
    return content.match(regex) || [];
}

const key = ".com/";

// https://twitter.com/[username]/status/contentId/
const twitterRegex = /(https:\/\/(twitter|x)\.com\/[a-zA-Z0-9_]{1,15}\/status\/[0-9]{19})/g;

export function replaceTwitterUrls(messageContent: string): string[] {
    const oldUrls = findByRegex(twitterRegex, messageContent);
    return oldUrls.map((o) => {
        const shift = o.indexOf(key) + key.length;
        console.log("test", "https://vxtwitter.com/" + o.slice(shift));
        return "https://vxtwitter.com/" + o.slice(shift);
    });
}

// https://reddit.com/r/[subredditName]/comments/[commentId]/[contentId]/
const redditRegex = /(https:\/\/(www\.)?)reddit\.com\/r\/[a-zA-Z0-9_]{3,21}\/comments\/[a-z0-9]{7}\/[a-zA-Z0-9]*/g;

export function replaceRedditUrls(messageContent: string): string[] {
    const oldUrls = findByRegex(redditRegex, messageContent);
    return oldUrls.map((o) => {
        const shift = o.indexOf(key) + key.length;
        return "https://rxddit.com/" + o.slice(shift);
    });
}

// https://tiktok.com/@[username]/video/[contentId]/
const tiktokRegex = /https:\/\/(www\.)?tiktok\.com\/@[a-zA-Z0-9_]{1,24}\/video\/[0-9]{19}/g;

export function replaceTiktokUrls(messageContent: string): string[] {
    const oldUrls = findByRegex(tiktokRegex, messageContent);
    return oldUrls.map((o) => {
        const shift = o.indexOf(key) + key.length;
        return "https://vxtiktok.com/" + o.slice(shift);
    });
}
