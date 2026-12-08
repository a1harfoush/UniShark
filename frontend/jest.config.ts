import nextJest from "next/jest.js";

const createJestConfig = nextJest({ dir: "./" });

const config = {
  maxWorkers: 2,
  testEnvironment: "jsdom",
  setupFilesAfterEnv: ["<rootDir>/jest.setup.ts"],
  moduleNameMapper: { "^@/(.*)$": "<rootDir>/src/$1" },
};

export default createJestConfig(config);
