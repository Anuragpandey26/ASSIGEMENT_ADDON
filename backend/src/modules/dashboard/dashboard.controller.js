const asyncHandler = require('../../shared/utils/asyncHandler');
const dashboardService = require('./dashboard.service');

const getSummary = asyncHandler(async (req, res) => {
  const summary = await dashboardService.getDashboardSummary(req.org.id);
  res.json({
    success: true,
    data: summary,
  });
});

module.exports = {
  getSummary,
};
