import 'dotenv/config';

const DEFAULT_DB_PATH = "../db.json"; // in /src
const NODE_ENV_STATES = ["development", "staging", "production"];
const { NODE_ENV, TOKEN, APPLICATION_ID, DB_PATH } = process.env;

if (!NODE_ENV) {
    throw new ReferenceError("NODE_ENV not specified");
}

if (!NODE_ENV_STATES.includes(NODE_ENV)) {
    throw new ReferenceError("NODE_ENV must be one of " + NODE_ENV_STATES.join(", "));
}

if (!TOKEN || !APPLICATION_ID) {
    throw new ReferenceError("Missing Discord TOKEN and/or APPLICATION_ID credentials");
}

if (!DB_PATH) {
    throw new ReferenceError("DB_PATH not specified");
}

export const config = {
    TOKEN,
    APPLICATION_ID,
    DB_PATH,
};
