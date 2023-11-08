import 'dotenv/config';

const { TOKEN, APPLICATION_ID } = process.env;

if (!TOKEN || !APPLICATION_ID) {
    const msg = "missing TOKEN and/or APPLICATION_ID env vars";
    console.error(msg);
    throw new ReferenceError(msg);
}

export const config = {
    TOKEN,
    APPLICATION_ID,
};
