/** @type {import('jest').Config} */
module.exports = {
  preset: "ts-jest",
  testEnvironment: "node",
  rootDir: ".",
  testMatch: ["<rootDir>/test/**/*.spec.ts"],
  setupFiles: ["<rootDir>/test/env.setup.ts"],
  testTimeout: 30000,
  maxWorkers: 1,
  // Prisma's query engine keeps a native handle alive past $disconnect() in some
  // versions, so the process won't exit on its own even after every suite's
  // afterAll has run and all tests have passed. Tests still fail normally on
  // assertion or timeout; this only forces the exit once Jest itself is done.
  forceExit: true,
};
