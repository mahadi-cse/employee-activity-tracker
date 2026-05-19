const express = require('express');
const router = express.Router();
const {
    getEmployees,
    getEmployeeLogs,
    getEmployeeHistory,
    createEmployee
} = require('./employee.controller');

// CRUD endpoints for employee management
router.get('/', getEmployees);
router.post('/', createEmployee);

// Detailed logs & 30-day activity logs history
router.get('/:id/logs', getEmployeeLogs);
router.get('/:id/history', getEmployeeHistory);

module.exports = router;
