const dashboardService = require('../services/dashboard.service');

const getSummary = async (req, res, next) => {
  try {
    const data = await dashboardService.getSummary();
    res.json(data);
  } catch (err) {
    next(err);
  }
};

const getCategoryTotals = async (req, res, next) => {
  try {
    const data = await dashboardService.getCategoryTotals();
    res.json({ category_totals: data });
  } catch (err) {
    next(err);
  }
};

const getRecentActivity = async (req, res, next) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const data = await dashboardService.getRecentActivity(limit);
    res.json({ recent_activity: data });
  } catch (err) {
    next(err);
  }
};

const getMonthlyTrends = async (req, res, next) => {
  try {
    const year = parseInt(req.query.year) || null;
    const data = await dashboardService.getMonthlyTrends(year);
    res.json({ monthly_trends: data });
  } catch (err) {
    next(err);
  }
};

const getWeeklyTrends = async (req, res, next) => {
  try {
    const weeks = parseInt(req.query.weeks) || 8;
    const data = await dashboardService.getWeeklyTrends(weeks);
    res.json({ weekly_trends: data });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getSummary,
  getCategoryTotals,
  getRecentActivity,
  getMonthlyTrends,
  getWeeklyTrends,
};
