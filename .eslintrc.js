/* eslint-env node */
module.exports = {
  "extends": ['eslint:recommended', 'plugin:@typescript-eslint/recommended'],
  "parser": '@typescript-eslint/parser',
  "plugins": ['@typescript-eslint'],
  "root": true,
  "rules": {
    // TODO: remove this rule
    "no-explicit-any": "off",
    "indent": ["error", 4],
    "linebreak-style": ["error", "unix"],
    "quotes": ["error", "double"],
    "semi": ["error", "always"],
  },
};
