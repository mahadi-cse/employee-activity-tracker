module.exports = {
  // Use Node.js environment
  testEnvironment: 'node',

  // Automatically clear mock calls, instances, contexts and results before every test
  clearMocks: true,

  // Automatically restore mock state and sandboxes before every test
  restoreMocks: true,

  // Indicates whether each individual test should be reported during the run
  verbose: true,

  // The paths to modules that run some code to configure or set up the testing environment before each test
  setupFilesAfterEnv: ['./tests/setup.js'],

  // An array of regexp pattern strings that are matched against all test paths, matched tests are skipped
  testPathIgnorePatterns: [
    '/node_modules/'
  ],
};
