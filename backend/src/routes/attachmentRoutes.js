const express = require('express');
const router = express.Router();
const { controller: attachmentController, upload } = require('../controllers/attachmentController');
const { auth } = require('../middleware/auth');

// All attachment routes require authentication
router.post('/', auth, upload.single('file'), attachmentController.uploadAttachment);
router.get('/note/:noteId', auth, attachmentController.getNoteAttachments);
router.delete('/:id', auth, attachmentController.deleteAttachment);

module.exports = router;
