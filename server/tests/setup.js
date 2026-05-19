// Mock node-cron globally so background tasks don't auto-execute or cause side effects during testing
jest.mock('node-cron', () => {
  const scheduledJobs = {};
  return {
    schedule: jest.fn((pattern, fn) => {
      // Store the cron handler callback by pattern so we can trigger it manually in test suites if needed
      scheduledJobs[pattern] = fn;
      return {
        start: jest.fn(),
        stop: jest.fn(),
      };
    }),
    // Helper to let test files retrieve and invoke the scheduled callbacks for unit testing
    _getJob: (pattern) => scheduledJobs[pattern],
  };
});

// Configure test environment variables
process.env.PORT = '3002';
process.env.DATABASE_URL = 'postgresql://mockuser:mockpass@localhost:5432/mockdb?schema=public';
