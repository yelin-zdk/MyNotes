const express = require('express');
const router = express.Router();
const { controller: collectionAttachmentController, upload } = require('../controllers/collectionAttachmentController');
const { auth } = require('../middleware/auth');

// All collection attachment routes require authentication
router.post('/', auth, upload.single('file'), collectionAttachmentController.uploadAttachment);
router.get('/collection/:collectionId', auth, collectionAttachmentController.getCollectionAttachments);
router.delete('/:id', auth, collectionAttachmentController.deleteAttachment);

module.exports = router;
