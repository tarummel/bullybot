const TWITTER_NAME_LENGTH = 15;
const REDDIT_NAME_LENGTH = 21;
const TIKTOK_NAME_LENGTH = 24;
const CONTENT_ID_LENGTH = 19;

// Character Sets
const ALPHANUM_UNDERSCORE = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_";
const NUMBERS = "0123456789";

function randomStringFromSet(characterSet: string, length: number): string {
    let output = "";
    for (let i = 0; i < length; i++) {
        output += characterSet.charAt(Math.floor(Math.random() * characterSet.length));
    }
    return output;
}

export function generateTwitterUrl(twitterOrX: string = "twitter"): string {
    const nameSize = (Math.random() * TWITTER_NAME_LENGTH) + 1;
    const name = randomStringFromSet(ALPHANUM_UNDERSCORE, nameSize);
    const contentId = randomStringFromSet(NUMBERS, CONTENT_ID_LENGTH);
    return `https://${twitterOrX}.com/${name}/status/${contentId}`;
}

export function generateRedditUrl(): string {
    const subredditSize = (Math.random() * REDDIT_NAME_LENGTH) + 1;
    const subreddit = randomStringFromSet(ALPHANUM_UNDERSCORE, subredditSize);
    const commentId = randomStringFromSet(NUMBERS, 7);
    const contentId = randomStringFromSet(NUMBERS, CONTENT_ID_LENGTH);
    return `https://reddit.com/r/${subreddit}/comments/${commentId}/${contentId}/`;
}

// https://tiktok.com/@[username]/video/[contentId]/
export function generateTiktokUrl(): string {
    const nameSize = (Math.random() * TIKTOK_NAME_LENGTH) + 1;
    const name = randomStringFromSet(ALPHANUM_UNDERSCORE, nameSize);
    const contentId = randomStringFromSet(NUMBERS, CONTENT_ID_LENGTH);
    return `https://vxtiktok.com/@${name}/video/${contentId}/`;
}

export default {
    generateTwitterUrl,
    generateRedditUrl,
    generateTiktokUrl
};