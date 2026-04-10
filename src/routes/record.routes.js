const express = require('express');
const { body, param, query } = require('express-validator');
const router = express.Router();

const recordController = require('../controllers/record.controller');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validate');

// All record routes require authentication
router.use(authenticate);

// GET /api/records  — viewer, analyst, admin
router.get(
  '/',
  [
    query('type').optional().isIn(['income', 'expense']).withMessage('Type must be income or expense.'),
    query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer.'),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100.'),
    query('startDate').optional().isDate().withMessage('startDate must be a valid date (YYYY-MM-DD).'),
    query('endDate').optional().isDate().withMessage('endDate must be a valid date (YYYY-MM-DD).'),
  ],
  validate,
  recordController.listRecords
);

// GET /api/records/:id  — viewer, analyst, admin
router.get(
  '/:id',
  [param('id').isInt().withMessage('Record ID must be an integer.')],
  validate,
  recordController.getRecord
);

// POST /api/records  — analyst, admin only
router.post(
  '/',
  authorize('analyst'),
  [
    body('amount')
      .isFloat({ gt: 0 })
      .withMessage('Amount must be a positive number.'),
    body('type')
      .isIn(['income', 'expense'])
      .withMessage('Type must be income or expense.'),
    body('category')
      .trim()
      .notEmpty()
      .withMessage('Category is required.'),
    body('record_date')
      .isDate()
      .withMessage('record_date must be a valid date (YYYY-MM-DD).'),
    body('notes').optional().isString(),
  ],
  validate,
  recordController.createRecord
);

// PATCH /api/records/:id  — analyst, admin only
router.patch(
  '/:id',
  authorize('analyst'),
  [
    param('id').isInt().withMessage('Record ID must be an integer.'),
    body('amount').optional().isFloat({ gt: 0 }).withMessage('Amount must be a positive number.'),
    body('type').optional().isIn(['income', 'expense']).withMessage('Type must be income or expense.'),
    body('category').optional().trim().notEmpty().withMessage('Category cannot be empty.'),
    body('record_date').optional().isDate().withMessage('record_date must be a valid date (YYYY-MM-DD).'),
    body('notes').optional().isString(),
  ],
  validate,
  recordController.updateRecord
);

// DELETE /api/records/:id  — admin only
router.delete(
  '/:id',
  authorize('admin'),
  [param('id').isInt().withMessage('Record ID must be an integer.')],
  validate,
  recordController.deleteRecord
);

module.exports = router;
