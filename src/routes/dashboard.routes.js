const express = require('express');
const { query } = require('express-validator');
const router = express.Router();

const dashboardController = require('../controllers/dashboard.controller');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validate');

// All dashboard routes require at least analyst role
router.use(authenticate, authorize('analyst'));

// GET /api/dashboard/summary
router.get('/summary', dashboardController.getSummary);

// GET /api/dashboard/categories
router.get('/categories', dashboardController.getCategoryTotals);

// GET /api/dashboard/recent  ?limit=10
router.get(
  '/recent',
  [query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be 1–100.')],
  validate,
  dashboardController.getRecentActivity
);

// GET /api/dashboard/trends/monthly  ?year=2024
router.get(
  '/trends/monthly',
  [query('year').optional().isInt({ min: 2000, max: 2100 }).withMessage('Year must be a valid year.')],
  validate,
  dashboardController.getMonthlyTrends
);

// GET /api/dashboard/trends/weekly  ?weeks=8
router.get(
  '/trends/weekly',
  [query('weeks').optional().isInt({ min: 1, max: 52 }).withMessage('Weeks must be between 1 and 52.')],
  validate,
  dashboardController.getWeeklyTrends
);

module.exports = router;
