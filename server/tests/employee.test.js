const request = require('supertest');
const app = require('../index');
const prisma = require('../lib/prisma');

// Mock Prisma Client
jest.mock('../lib/prisma', () => ({
  employee: {
    findMany: jest.fn(),
    create: jest.fn(),
  },
  activityLog: {
    findMany: jest.fn(),
  },
}));

describe('Employee Dashboard API Endpoints', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /api/employees', () => {
    test('should fetch all employees ordered by name ascending', async () => {
      const mockEmployees = [
        { id: '1', name: 'Alice', role: 'Designer' },
        { id: '2', name: 'Bob', role: 'Developer' },
      ];

      prisma.employee.findMany.mockResolvedValue(mockEmployees);

      const response = await request(app).get('/api/employees');

      expect(response.status).toBe(200);
      expect(response.body).toEqual(mockEmployees);
      expect(prisma.employee.findMany).toHaveBeenCalledWith({
        orderBy: { name: 'asc' },
      });
    });

    test('should return 500 when database fails to fetch employees', async () => {
      prisma.employee.findMany.mockRejectedValue(new Error('Database error'));

      const response = await request(app).get('/api/employees');

      expect(response.status).toBe(500);
      expect(response.body).toEqual({ error: 'Failed to fetch employees' });
    });
  });

  describe('POST /api/employees', () => {
    test('should create a new employee successfully', async () => {
      const newEmployeeData = { name: 'Charlie', role: 'Product Manager' };
      const createdEmployee = { id: '3', ...newEmployeeData, token: 'mock-token' };

      prisma.employee.create.mockResolvedValue(createdEmployee);

      const response = await request(app)
        .post('/api/employees')
        .send(newEmployeeData);

      expect(response.status).toBe(200);
      expect(response.body).toEqual(createdEmployee);
      expect(prisma.employee.create).toHaveBeenCalledWith({
        data: newEmployeeData,
      });
    });

    test('should return 400 Bad Request if name is missing', async () => {
      const response = await request(app)
        .post('/api/employees')
        .send({ role: 'Developer' });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: 'Name and role are required' });
      expect(prisma.employee.create).not.toHaveBeenCalled();
    });

    test('should return 400 Bad Request if role is missing', async () => {
      const response = await request(app)
        .post('/api/employees')
        .send({ name: 'Charlie' });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: 'Name and role are required' });
      expect(prisma.employee.create).not.toHaveBeenCalled();
    });

    test('should return 500 when employee creation fails in DB', async () => {
      prisma.employee.create.mockRejectedValue(new Error('Prisma Unique Constraint Violation'));

      const response = await request(app)
        .post('/api/employees')
        .send({ name: 'Charlie', role: 'Product Manager' });

      expect(response.status).toBe(500);
      expect(response.body).toEqual({ error: 'Failed to create employee' });
    });
  });

  describe('GET /api/employees/:id/logs', () => {
    const employeeId = 'emp-123';

    test('should fetch all logs for a specific employee without date filter', async () => {
      const mockLogs = [
        { id: 'l1', employeeId, status: 'active', totalWorkSecs: 300, loggedAt: '2026-05-19T10:00:00Z' },
        { id: 'l2', employeeId, status: 'idle', totalWorkSecs: 300, loggedAt: '2026-05-19T09:30:00Z' },
      ];

      prisma.activityLog.findMany.mockResolvedValue(mockLogs);

      const response = await request(app).get(`/api/employees/${employeeId}/logs`);

      expect(response.status).toBe(200);
      expect(response.body).toEqual(mockLogs);
      expect(prisma.activityLog.findMany).toHaveBeenCalledWith({
        where: { employeeId },
        orderBy: { loggedAt: 'desc' },
      });
    });

    test('should filter logs by date when date query parameter is provided', async () => {
      const targetDate = '2026-05-19';
      const mockLogs = [
        { id: 'l1', employeeId, status: 'active', totalWorkSecs: 300, loggedAt: '2026-05-19T10:00:00Z' },
      ];

      prisma.activityLog.findMany.mockResolvedValue(mockLogs);

      const response = await request(app)
        .get(`/api/employees/${employeeId}/logs`)
        .query({ date: targetDate });

      expect(response.status).toBe(200);
      expect(response.body).toEqual(mockLogs);

      const start = new Date(targetDate);
      const end = new Date(targetDate);
      end.setDate(end.getDate() + 1);

      expect(prisma.activityLog.findMany).toHaveBeenCalledWith({
        where: {
          employeeId,
          loggedAt: {
            gte: start,
            lt: end,
          },
        },
        orderBy: { loggedAt: 'desc' },
      });
    });

    test('should return 500 when logs retrieval fails', async () => {
      prisma.activityLog.findMany.mockRejectedValue(new Error('Failed to retrieve logs'));

      const response = await request(app).get(`/api/employees/${employeeId}/logs`);

      expect(response.status).toBe(500);
      expect(response.body).toEqual({ error: 'Failed to fetch logs' });
    });
  });

  describe('GET /api/employees/:id/history', () => {
    const employeeId = 'emp-123';

    test('should calculate and return 30-day work and idle seconds history correctly', async () => {
      const mockLogs = [
        // Day 1 logs (Active peak work seconds: 600, Idle logs: 2 logs = 60s idle)
        { id: '1', employeeId, status: 'active', totalWorkSecs: 300, loggedAt: '2026-05-19T08:00:00.000Z' },
        { id: '2', employeeId, status: 'active', totalWorkSecs: 600, loggedAt: '2026-05-19T09:00:00.000Z' },
        { id: '3', employeeId, status: 'idle', totalWorkSecs: 600, loggedAt: '2026-05-19T09:30:00.000Z' },
        { id: '4', employeeId, status: 'idle', totalWorkSecs: 600, loggedAt: '2026-05-19T09:30:30.000Z' },

        // Day 2 logs (Active peak work seconds: 1200, Idle logs: 1 log = 30s idle)
        { id: '5', employeeId, status: 'active', totalWorkSecs: 1200, loggedAt: '2026-05-18T10:00:00.000Z' },
        { id: '6', employeeId, status: 'idle', totalWorkSecs: 1200, loggedAt: '2026-05-18T10:05:00.000Z' },
      ];

      prisma.activityLog.findMany.mockResolvedValue(mockLogs);

      const response = await request(app).get(`/api/employees/${employeeId}/history`);

      expect(response.status).toBe(200);

      // Verify the calculations and grouping
      // 2026-05-19 should have totalWorkSecs = 600, totalIdleSecs = 60
      // 2026-05-18 should have totalWorkSecs = 1200, totalIdleSecs = 30
      const history = response.body;
      expect(history).toHaveLength(2);

      expect(history[0]).toEqual({
        date: '2026-05-19',
        totalWorkSecs: 600,
        totalIdleSecs: 60,
      });

      expect(history[1]).toEqual({
        date: '2026-05-18',
        totalWorkSecs: 1200,
        totalIdleSecs: 30,
      });
    });

    test('should return 500 when history retrieval fails', async () => {
      prisma.activityLog.findMany.mockRejectedValue(new Error('Failed history retrieval'));

      const response = await request(app).get(`/api/employees/${employeeId}/history`);

      expect(response.status).toBe(500);
      expect(response.body).toEqual({ error: 'Failed history retrieval' });
    });
  });
});
