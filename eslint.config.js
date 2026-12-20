/* eslint-env node */
const js = require("@eslint/js");
const tsPlugin = require("@typescript-eslint/eslint-plugin");

module.exports = [
    { ignores: ["build/", "node_modules/"] },
    js.configs.recommended,
    // sets up the TypeScript parser + plugin and the recommended TypeScript rules
    ...tsPlugin.configs["flat/recommended"],
    {
        rules: {
            // TODO: remove this rule
            "@typescript-eslint/no-explicit-any": "off",
            "indent": ["error", 4],
            "linebreak-style": ["error", "unix"],
            "quotes": ["error", "double"],
            "semi": ["error", "always"],
        },
    },
];
