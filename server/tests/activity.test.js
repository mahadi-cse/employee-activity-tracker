const request = require('supertest');
const app = require('../index');
const prisma = require('../lib/prisma');

// Mock the Prisma Client exported by lib/prisma
jest.mock('../lib/prisma', () => ({
  employee: {
    findUnique: jest.fn(),
    update: jest.fn(),
  },
  activityLog: {
    create: jest.fn(),
  },
}));

describe('POST /api/activity', () => {
  const mockActivity = {
    employeeId: 'emp-123',
    status: 'active',
    totalWorkSeconds: 1200,
    timestamp: '2026-05-19T12:00:00Z',
  };

  afterEach(() => {
    jest.clearAllMocks();
  });

  test('should return 401 Unauthorized if authorization token is missing', async () => {
    const response = await request(app)
      .post('/api/activity')
      .send({
        status: 'active',
        totalWorkSeconds: 1200,
        timestamp: '2026-05-19T12:00:00Z',
      });

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: 'Unauthorized' });
    expect(prisma.employee.findUnique).not.toHaveBeenCalled();
  });

  test('should return 401 Unauthorized if token is invalid/not found in database', async () => {
    // Mock database lookup returning null (not found)
    prisma.employee.findUnique.mockResolvedValue(null);

    const response = await request(app)
      .post('/api/activity')
      .set('Authorization', 'Bearer invalid-token')
      .send(mockActivity);

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: 'Invalid token' });
    expect(prisma.employee.findUnique).toHaveBeenCalledWith({
      where: { token: 'invalid-token' },
    });
  });

  test('should log activity and return 200 OK when authorized via Bearer token', async () => {
    const mockEmployee = {
      id: 'emp-123',
      name: 'John Doe',
      role: 'Developer',
      token: 'valid-token',
      status: 'disconnected',
      totalWorkSecs: 0,
      lastSeenAt: new Date(),
    };

    prisma.employee.findUnique.mockResolvedValue(mockEmployee);
    prisma.employee.update.mockResolvedValue({ ...mockEmployee, status: 'active', totalWorkSecs: 1200 });
    prisma.activityLog.create.mockResolvedValue({
      id: 'log-456',
      employeeId: 'emp-123',
      status: 'active',
      totalWorkSecs: 1200,
      loggedAt: new Date(mockActivity.timestamp),
    });

    const response = await request(app)
      .post('/api/activity')
      .set('Authorization', 'Bearer valid-token')
      .send(mockActivity);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ success: true });

    // Assert employee update was triggered with correct parameters
    expect(prisma.employee.update).toHaveBeenCalledWith({
      where: { id: mockEmployee.id },
      data: {
        status: mockActivity.status,
        totalWorkSecs: mockActivity.totalWorkSeconds,
        lastSeenAt: new Date(mockActivity.timestamp),
      },
    });

    // Assert activity log creation was triggered
    expect(prisma.activityLog.create).toHaveBeenCalledWith({
      data: {
        employeeId: mockEmployee.id,
        status: mockActivity.status,
        totalWorkSecs: mockActivity.totalWorkSeconds,
        loggedAt: new Date(mockActivity.timestamp),
      },
    });
  });

  test('should fallback to employeeId parameter in body if authorization header is missing', async () => {
    const mockEmployee = {
      id: 'emp-123',
      name: 'John Doe',
      token: 'emp-123',
    };

    prisma.employee.findUnique.mockResolvedValue(mockEmployee);
    prisma.employee.update.mockResolvedValue(mockEmployee);
    prisma.activityLog.create.mockResolvedValue({});

    const response = await request(app)
      .post('/api/activity')
      .send(mockActivity); // contains employeeId which will act as the token fallback

    expect(response.status).toBe(200);
    expect(prisma.employee.findUnique).toHaveBeenCalledWith({
      where: { token: 'emp-123' },
    });
  });

  test('should return 500 Internal Server Error when a database error occurs', async () => {
    prisma.employee.findUnique.mockRejectedValue(new Error('DB Connection Timeout'));

    const response = await request(app)
      .post('/api/activity')
      .set('Authorization', 'Bearer valid-token')
      .send(mockActivity);

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ error: 'Internal server error' });
  });
});
