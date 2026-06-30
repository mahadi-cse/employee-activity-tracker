require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { initCronJobs } = require('./jobs/cron');

const activityRoutes = require('./modules/activity/activity.routes');
const employeeRoutes = require('./modules/employee/employee.routes');
const authRoutes = require('./modules/auth/auth.routes');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({
    origin: 'http://localhost:3000',
    credentials: true
}));
app.use(express.json());

const { verifySession } = require('./middleware/auth');

// Mount API routes
app.use('/api/activity', activityRoutes);
app.use('/api/employees', verifySession, employeeRoutes);
app.use('/api/auth', authRoutes);

// Initialize background tasks
initCronJobs();

// Start server listening conditionally for testing purposes
if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
}

module.exports = app;
