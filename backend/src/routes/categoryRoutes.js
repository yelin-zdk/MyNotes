const express = require('express');
const router = express.Router();
const categoryController = require('../controllers/categoryController');
const { auth, optionalAuth } = require('../middleware/auth');
const { requireRole } = require('../middleware/permission');

// Public routes (with optional auth for visibility filtering)
router.get('/', optionalAuth, categoryController.getAllCategories);
router.get('/:id', optionalAuth, categoryController.getCategoryById);

// Admin routes
router.post('/', auth, requireRole('Admin'), categoryController.createCategory);
router.put('/:id', auth, requireRole('Admin'), categoryController.updateCategory);
router.delete('/:id', auth, requireRole('Admin'), categoryController.deleteCategory);

module.exports = router;
