const express = require('express');
const router = express.Router();

// Import all route modules
const authRoutes = require('./authRoutes');
const userRoutes = require('./userRoutes');
const noteRoutes = require('./noteRoutes');
const categoryRoutes = require('./categoryRoutes');
const collectionRoutes = require('./collectionRoutes');
const messageRoutes = require('./messageRoutes');
const attachmentRoutes = require('./attachmentRoutes');
const collectionAttachmentRoutes = require('./collectionAttachmentRoutes');
const siteInfoRoutes = require('./siteInfoRoutes');
const systemConfigRoutes = require('./systemConfigRoutes');

// Register routes
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/notes', noteRoutes);
router.use('/categories', categoryRoutes);
router.use('/collections', collectionRoutes);
router.use('/messages', messageRoutes);
router.use('/attachments', attachmentRoutes);
router.use('/collection-attachments', collectionAttachmentRoutes);
router.use('/site-info', siteInfoRoutes);
router.use('/system-config', systemConfigRoutes);

// Health check endpoint
router.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'API is running' });
});

module.exports = router;
