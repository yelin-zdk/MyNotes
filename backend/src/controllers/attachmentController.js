const { Attachment, Note } = require('../models');
const uploadService = require('../services/uploadService');
const multer = require('multer');

// Configure multer for memory storage
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 1000 * 1024 * 1024 // 1000MB (1GB) limit
  }
});

class AttachmentController {
  // Upload attachment
  async uploadAttachment(req, res) {
    try {
      const { noteId } = req.body;

      if (!req.file) {
        return res.status(400).json({ error: 'No file provided' });
      }

      // Check if note exists
      const note = await Note.findByPk(noteId);
      if (!note) {
        return res.status(404).json({ error: 'Note not found' });
      }

      // Check permission
      if (note.authorId !== req.user.id && req.user.role !== 'Admin' && req.user.role !== 'SuperAdmin') {
        return res.status(403).json({ error: 'You do not have permission to add attachments to this note' });
      }

      // Upload to COS
      const uploadResult = await uploadService.uploadFile(req.file, 'attachments');

      // Create attachment record
      const attachment = await Attachment.create({
        noteId,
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

  // Get attachments for a note
  async getNoteAttachments(req, res) {
    try {
      const { noteId } = req.params;

      const attachments = await Attachment.findAll({
        where: { noteId },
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

      const attachment = await Attachment.findByPk(id, {
        include: [
          {
            model: Note,
            as: 'note'
          }
        ]
      });

      if (!attachment) {
        return res.status(404).json({ error: 'Attachment not found' });
      }

      // Check permission
      if (attachment.uploadedBy !== req.user.id &&
          attachment.note.authorId !== req.user.id &&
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
  controller: new AttachmentController(),
  upload
};
