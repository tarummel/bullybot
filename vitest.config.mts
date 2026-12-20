import { defineConfig } from "vitest/config";

// The birthday logic is timezone sensitive, so the whole suite runs once per zone below.
// Each zone is its own Vitest project, which means a plain `vitest run` covers all of them.
const timezones = ["UTC", "America/Chicago"];

export default defineConfig({
    test: {
        projects: timezones.map((tz) => ({
            extends: true,
            test: {
                name: tz,
                environment: "node",
                include: ["src/tests/**/*.test.ts"],
                // runs before each test file so config.ts and dbManager.ts see valid env vars at import time
                setupFiles: ["./src/tests/setup.ts"],
                env: { TZ: tz },
            },
        })),
    },
});
