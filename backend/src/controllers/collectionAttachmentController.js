const { CollectionAttachment, Collection } = require('../models');
const uploadService = require('../services/uploadService');
const multer = require('multer');

// Configure multer for memory storage
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 1000 * 1024 * 1024 // 1000MB (1GB) limit
  }
});

class CollectionAttachmentController {
  // Upload attachment
  async uploadAttachment(req, res) {
    try {
      const { collectionId } = req.body;

      if (!req.file) {
        return res.status(400).json({ error: 'No file provided' });
      }

      // Check if collection exists
      const collection = await Collection.findByPk(collectionId);
      if (!collection) {
        return res.status(404).json({ error: 'Collection not found' });
      }

      // Check permission
      if (collection.userId !== req.user.id && req.user.role !== 'Admin' && req.user.role !== 'SuperAdmin') {
        return res.status(403).json({ error: 'You do not have permission to add attachments to this collection' });
      }

      // Upload to COS
      const uploadResult = await uploadService.uploadFile(req.file, 'collection-attachments');

      // Create attachment record
      const attachment = await CollectionAttachment.create({
        collectionId,
        fileName: uploadResult.fileName,
        originalName: uploadResult.originalName,
        fileType: uploadResult.fileType,
        fileSize: uploadResult.fileSize,
        fileUrl: uploadResult.fileUrl,
        cosKey: uploadResult.cosKey,
        uploadedBy: req.user.id
      });

      res.status(201).json({ attachment });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // Get attachments for a collection
  async getCollectionAttachments(req, res) {
    try {
      const { collectionId } = req.params;

      const attachments = await CollectionAttachment.findAll({
        where: { collectionId },
        order: [['createdAt', 'DESC']]
      });

      res.json({ attachments });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // Delete attachment
  async deleteAttachment(req, res) {
    try {
      const { id } = req.params;

      const attachment = await CollectionAttachment.findByPk(id, {
        include: [
          {
            model: Collection,
            as: 'collection'
          }
        ]
      });

      if (!attachment) {
        return res.status(404).json({ error: 'Attachment not found' });
      }

      // Check permission
      if (attachment.uploadedBy !== req.user.id &&
          attachment.collection.userId !== req.user.id &&
          req.user.role !== 'Admin' &&
          req.user.role !== 'SuperAdmin') {
        return res.status(403).json({ error: 'You do not have permission to delete this attachment' });
      }

      // Delete from COS
      try {
        await uploadService.deleteFile(attachment.cosKey);
      } catch (error) {
        console.error('Error deleting file from COS:', error);
      }

      // Delete record
      await attachment.destroy();

      res.json({ message: 'Attachment deleted successfully' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
}

// Export controller and multer middleware
module.exports = {
  controller: new CollectionAttachmentController(),
  upload
};
