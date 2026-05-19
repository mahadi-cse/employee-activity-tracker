const express = require('express');
const router = express.Router();
const { logActivity } = require('./activity.controller');

// Mount logging route
router.post('/', logActivity);

module.exports = router;
