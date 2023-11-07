import 'dotenv/config';

const { TOKEN, APPLICATION_ID } = process.env;

if (!TOKEN || !APPLICATION_ID) {
    const msg = "missing args";
    console.error(msg);
    throw new Error(msg);
}

export const config = {
    TOKEN,
    APPLICATION_ID,
};
