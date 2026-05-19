const prisma = require('../../lib/prisma');

/**
 * Handles activity logging and status updates for employees.
 * POST /api/activity
 */
const logActivity = async (req, res) => {
    const { employeeId, status, totalWorkSeconds, timestamp } = req.body;
    
    // Authorization: Bearer <token> or fallback to employeeId
    const token = req.headers.authorization?.split(' ')[1] || employeeId;

    if (!token) {
        return res.status(401).json({ error: 'Unauthorized' });
    }

    try {
        const employee = await prisma.employee.findUnique({
            where: { token: token }
        });

        if (!employee) {
            return res.status(401).json({ error: 'Invalid token' });
        }

        // Update employee status
        await prisma.employee.update({
            where: { id: employee.id },
            data: {
                status: status,
                totalWorkSecs: totalWorkSeconds,
                lastSeenAt: new Date(timestamp)
            }
        });

        // Log activity
        await prisma.activityLog.create({
            data: {
                employeeId: employee.id,
                status: status,
                totalWorkSecs: totalWorkSeconds,
                loggedAt: new Date(timestamp)
            }
        });

        res.json({ success: true });
    } catch (error) {
        console.error('Activity Sync Error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

module.exports = {
    logActivity
};
