// backend/jest.config.js
/** @type {import('jest').Config} */
module.exports = {
  testEnvironment: "node",
  roots: ["<rootDir>/tests"],
  testMatch: ["**/*.test.js"],
  clearMocks: true,
  setupFiles: ["<rootDir>/tests/setup.js"],
};