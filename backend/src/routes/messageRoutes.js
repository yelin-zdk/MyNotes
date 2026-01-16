const express = require('express');
const router = express.Router();
const messageController = require('../controllers/messageController');
const { auth } = require('../middleware/auth');
const { requireRole } = require('../middleware/permission');

// Public route for contact messages (no auth required)
router.post('/contact', messageController.sendContactMessage);

// Admin route to get contact messages
router.get('/contact', auth, requireRole('Admin'), messageController.getContactMessages);

// Admin route to mark contact message as read
router.put('/contact/:id/read', auth, requireRole('Admin'), messageController.markContactMessageAsRead);

// Admin route to delete contact message
router.delete('/contact/:id', auth, requireRole('Admin'), messageController.deleteContactMessage);

// All other message routes require authentication
router.get('/', auth, messageController.getMessages);
router.get('/unread-count', auth, messageController.getUnreadCount);
router.post('/', auth, messageController.sendMessage);
router.put('/:id/read', auth, messageController.markAsRead);
router.delete('/:id', auth, messageController.deleteMessage);

module.exports = router;
