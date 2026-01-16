const express = require('express');
const router = express.Router();
const collectionController = require('../controllers/collectionController');
const { auth, optionalAuth } = require('../middleware/auth');

// Public routes (with optional auth for visibility filtering)
router.get('/', optionalAuth, collectionController.getAllCollections);
router.get('/:id', optionalAuth, collectionController.getCollectionById);

// Protected routes
router.post('/', auth, collectionController.createCollection);
router.put('/:id', auth, collectionController.updateCollection);
router.delete('/:id', auth, collectionController.deleteCollection);
router.post('/:id/notes', auth, collectionController.addNoteToCollection);
router.delete('/:id/notes/:noteId', auth, collectionController.removeNoteFromCollection);

module.exports = router;
