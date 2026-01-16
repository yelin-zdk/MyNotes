const express = require('express');
const router = express.Router();
const noteController = require('../controllers/noteController');
const { auth, optionalAuth } = require('../middleware/auth');

// Public routes (with optional auth for visibility filtering)
router.get('/', optionalAuth, noteController.getAllNotes);
router.get('/:id', optionalAuth, noteController.getNoteById);

// Protected routes
router.post('/', auth, noteController.createNote);
router.put('/:id', auth, noteController.updateNote);
router.delete('/:id', auth, noteController.deleteNote);
router.post('/:id/like', auth, noteController.likeNote);

module.exports = router;
