const cron = require('node-cron');
const prisma = require('../lib/prisma');

/**
 * Initializes background cron schedules.
 */
const initCronJobs = () => {
    // 1. Disconnection Logic (Every 5 minutes)
    cron.schedule('*/5 * * * *', async () => {
        console.log('Running disconnection check...');
        const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
        
        try {
            await prisma.employee.updateMany({
                where: {
                    lastSeenAt: { lt: fiveMinutesAgo },
                    status: { not: 'locked' }
                },
                data: { status: 'disconnected' }
            });
        } catch (error) {
            console.error('Disconnection Check Error:', error);
        }
    });

    // 2. Midnight Reset Logic (00:00 every day)
    cron.schedule('0 0 * * *', async () => {
        console.log('Running midnight reset...');
        try {
            await prisma.employee.updateMany({
                data: { totalWorkSecs: 0 }
            });
        } catch (error) {
            console.error('Midnight Reset Error:', error);
        }
    });
};

module.exports = {
    initCronJobs
};
