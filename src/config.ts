import 'dotenv/config';

const { TOKEN, CLIENT_ID } = process.env;

if (!TOKEN || !CLIENT_ID) {
    const msg = "missing args";
    console.error(msg);
    throw new Error(msg);
}

export const config = {
    TOKEN,
    CLIENT_ID,
};
