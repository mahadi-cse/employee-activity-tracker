require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { initCronJobs } = require('./jobs/cron');

const activityRoutes = require('./modules/activity/activity.routes');
const employeeRoutes = require('./modules/employee/employee.routes');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Mount API routes
app.use('/api/activity', activityRoutes);
app.use('/api/employees', employeeRoutes);

// Initialize background tasks
initCronJobs();

// Start server listening conditionally for testing purposes
if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
}

module.exports = app;
