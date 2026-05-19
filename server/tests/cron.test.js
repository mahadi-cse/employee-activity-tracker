const cron = require('node-cron');
const prisma = require('../lib/prisma');

// Mock Prisma Client
jest.mock('../lib/prisma', () => ({
  employee: {
    updateMany: jest.fn(),
  },
}));

// Load the app to trigger job registration with the mock cron
require('../index');

describe('Background Cron Jobs', () => {
  let originalConsoleLog;
  let originalConsoleError;

  beforeAll(() => {
    // Suppress console.log / console.error logs during tests to keep output clean
    originalConsoleLog = console.log;
    originalConsoleError = console.error;
    console.log = jest.fn();
    console.error = jest.fn();
  });

  afterAll(() => {
    console.log = originalConsoleLog;
    console.error = originalConsoleError;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('Disconnection Logic Cron Job (*/5 * * * *)', () => {
    test('should register the disconnection check cron job', () => {
      const disconnectionJob = cron._getJob('*/5 * * * *');
      expect(disconnectionJob).toBeDefined();
      expect(typeof disconnectionJob).toBe('function');
    });

    test('should set un-updated employees (older than 5 minutes and not locked) to disconnected status', async () => {
      const disconnectionJob = cron._getJob('*/5 * * * *');
      
      // Mock successful DB update
      prisma.employee.updateMany.mockResolvedValue({ count: 5 });

      // Run the cron handler manually
      await disconnectionJob();

      // Assert that updateMany was triggered with correct arguments
      expect(prisma.employee.updateMany).toHaveBeenCalledWith({
        where: {
          lastSeenAt: {
            lt: expect.any(Date),
          },
          status: {
            not: 'locked',
          },
        },
        data: {
          status: 'disconnected',
        },
      });

      // Verify timeframe calculation is roughly 5 minutes ago
      const callArgs = prisma.employee.updateMany.mock.calls[0][0];
      const fiveMinutesAgoLimit = new Date(Date.now() - 5 * 60 * 1000);
      const passedLimit = callArgs.where.lastSeenAt.lt;

      // Allow a small difference of 100ms in execution times
      expect(Math.abs(passedLimit.getTime() - fiveMinutesAgoLimit.getTime())).toBeLessThan(100);
    });

    test('should log an error if updateMany fails during disconnection check', async () => {
      const disconnectionJob = cron._getJob('*/5 * * * *');
      const mockError = new Error('Database connection failed');
      
      prisma.employee.updateMany.mockRejectedValue(mockError);

      await disconnectionJob();

      expect(console.error).toHaveBeenCalledWith('Disconnection Check Error:', mockError);
    });
  });

  describe('Midnight Reset Cron Job (0 0 * * *)', () => {
    test('should register the midnight reset cron job', () => {
      const midnightResetJob = cron._getJob('0 0 * * *');
      expect(midnightResetJob).toBeDefined();
      expect(typeof midnightResetJob).toBe('function');
    });

    test('should reset totalWorkSecs to 0 for all employees', async () => {
      const midnightResetJob = cron._getJob('0 0 * * *');
      
      prisma.employee.updateMany.mockResolvedValue({ count: 10 });

      await midnightResetJob();

      expect(prisma.employee.updateMany).toHaveBeenCalledWith({
        data: {
          totalWorkSecs: 0,
        },
      });
    });

    test('should log an error if updateMany fails during midnight reset', async () => {
      const midnightResetJob = cron._getJob('0 0 * * *');
      const mockError = new Error('Database write error');
      
      prisma.employee.updateMany.mockRejectedValue(mockError);

      await midnightResetJob();

      expect(console.error).toHaveBeenCalledWith('Midnight Reset Error:', mockError);
    });
  });
});
