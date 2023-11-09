
const key = ".com/";
// http:// and https:// are optional, twitter or x.com
const twitterRegex = /(https:\/\/(twitter|x)\.com\/[a-zA-Z0-9_]{1,15}\/status\/[0-9]{19})/g;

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

export function findTwitterUrls(content: string): string[] {
    return content.match(twitterRegex) || [];
}

export function updateTwitterUrls(oldUrls: string[]): string[] {
    return oldUrls.map((o) => {
        const shift = o.indexOf(key) + key.length;
        return "https://vxtwitter.com/" + o.slice(shift);
    });
}
