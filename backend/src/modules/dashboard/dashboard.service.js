const dashboardRepository = require('./dashboard.repository');

async function getDashboardSummary(organizationId) {
  const [metrics, eventsByTime, recentRegistrations] = await Promise.all([
    dashboardRepository.getMetrics(organizationId),
    dashboardRepository.getUpcomingAndPastEvents(organizationId),
    dashboardRepository.getRecentRegistrations(organizationId),
  ]);

  return {
    metrics,
    upcomingEvents: eventsByTime.upcomingEvents,
    pastEvents: eventsByTime.pastEvents,
    recentRegistrations,
  };
}

module.exports = {
  getDashboardSummary,
};
