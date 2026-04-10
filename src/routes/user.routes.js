const express = require('express');
const { body, param } = require('express-validator');
const router = express.Router();

const userController = require('../controllers/user.controller');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validate');

// All user management routes require auth + admin role
router.use(authenticate, authorize('admin'));

// GET /api/users
router.get('/', userController.listUsers);

// GET /api/users/:id
router.get(
  '/:id',
  [param('id').isInt().withMessage('User ID must be an integer.')],
  validate,
  userController.getUser
);

// POST /api/users
router.post(
  '/',
  [
    body('name').trim().notEmpty().withMessage('Name is required.'),
    body('email').isEmail().withMessage('Valid email required.').normalizeEmail(),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters.'),
    body('role')
      .optional()
      .isIn(['viewer', 'analyst', 'admin'])
      .withMessage('Invalid role.'),
  ],
  validate,
  userController.createUser
);

// PATCH /api/users/:id
router.patch(
  '/:id',
  [
    param('id').isInt().withMessage('User ID must be an integer.'),
    body('email').optional().isEmail().withMessage('Valid email required.').normalizeEmail(),
    body('role')
      .optional()
      .isIn(['viewer', 'analyst', 'admin'])
      .withMessage('Invalid role.'),
    body('is_active').optional().isBoolean().withMessage('is_active must be boolean.'),
  ],
  validate,
  userController.updateUser
);

// DELETE /api/users/:id
router.delete(
  '/:id',
  [param('id').isInt().withMessage('User ID must be an integer.')],
  validate,
  userController.deleteUser
);

module.exports = router;
