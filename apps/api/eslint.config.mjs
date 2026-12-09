import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["dist/**", "node_modules/**"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
    },
  },
  {
    // Sequelize CLI loads these as plain Node CommonJS modules — they are
    // not part of the TypeScript/ESM app code, so require()/module.exports
    // and the Node globals they rely on are the correct, not a legacy, form.
    files: [
      "src/database/migrations/**/*.js",
      "src/database/seeders/**/*.js",
      "src/config/sequelize-cli.js",
    ],
    languageOptions: {
      sourceType: "commonjs",
      globals: globals.node,
    },
    rules: {
      "@typescript-eslint/no-require-imports": "off",
    },
  }
);
