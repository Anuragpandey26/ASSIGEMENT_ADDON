const express = require('express');
const { requireOrgAuth } = require('../../shared/middlewares/auth.middleware');
const dashboardController = require('./dashboard.controller');

const router = express.Router();

router.use(requireOrgAuth);
router.get('/summary', dashboardController.getSummary);

module.exports = router;
