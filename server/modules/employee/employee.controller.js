const prisma = require('../../lib/prisma');

/**
 * Fetch all employees ordered by name ascending.
 * GET /api/employees
 */
const getEmployees = async (req, res) => {
    try {
        const employees = await prisma.employee.findMany({
            orderBy: { name: 'asc' }
        });
        res.json(employees);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch employees' });
    }
};

/**
 * Fetch activity logs for a specific employee, optionally filtered by a specific date.
 * GET /api/employees/:id/logs
 */
const getEmployeeLogs = async (req, res) => {
    const { id } = req.params;
    const { date } = req.query; // YYYY-MM-DD
    
    try {
        let dateFilter = {};
        if (date) {
            const start = new Date(date);
            const end = new Date(date);
            end.setDate(end.getDate() + 1);
            dateFilter = {
                loggedAt: {
                    gte: start,
                    lt: end
                }
            };
        }

        const logs = await prisma.activityLog.findMany({
            where: { 
                employeeId: id,
                ...dateFilter
            },
            orderBy: { loggedAt: 'desc' }
        });
        res.json(logs);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch logs' });
    }
};

/**
 * Retrieve and aggregate 30-day active/idle time history for an employee.
 * GET /api/employees/:id/history
 */
const getEmployeeHistory = async (req, res) => {
    const { id } = req.params;
    try {
        const logs = await prisma.activityLog.findMany({
            where: { employeeId: id },
            orderBy: { loggedAt: 'desc' }
        });

        // Group by date and calculate totals
        const historyMap = {};
        logs.forEach(log => {
            const date = new Date(log.loggedAt).toISOString().split('T')[0];
            if (!historyMap[date]) {
                historyMap[date] = { active: 0, idle: 0 };
            }
            
            // For active time, we take the max totalWorkSecs recorded that day
            if (log.totalWorkSecs > historyMap[date].active) {
                historyMap[date].active = log.totalWorkSecs;
            }

            // For idle time, each idle log represents ~30 seconds of inactivity
            if (log.status === 'idle') {
                historyMap[date].idle += 30;
            }
        });

        const history = Object.keys(historyMap).map(date => ({
            date,
            totalWorkSecs: historyMap[date].active,
            totalIdleSecs: historyMap[date].idle
        })).sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 30);

        res.json(history);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

/**
 * Create a new employee database record.
 * POST /api/employees
 */
const createEmployee = async (req, res) => {
    const { name, role } = req.body;
    if (!name || !role) {
        return res.status(400).json({ error: 'Name and role are required' });
    }

    try {
        const employee = await prisma.employee.create({
            data: { name, role }
        });
        res.json(employee);
    } catch (error) {
        res.status(500).json({ error: 'Failed to create employee' });
    }
};

module.exports = {
    getEmployees,
    getEmployeeLogs,
    getEmployeeHistory,
    createEmployee
};
