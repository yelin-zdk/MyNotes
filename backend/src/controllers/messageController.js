const { Message, User } = require('../models');
const ContactMessage = require('../models/ContactMessage');
const { Op } = require('sequelize');
const Joi = require('joi');

// Validation schemas
const sendMessageSchema = Joi.object({
  receiverId: Joi.number().integer().required(),
  content: Joi.string().min(1).required(),
  type: Joi.string().valid('text', 'system', 'notification')
});

const contactMessageSchema = Joi.object({
  name: Joi.string().min(1).max(100).required(),
  email: Joi.string().email().required(),
  content: Joi.string().min(1).required()
});

class MessageController {
  // Get user's messages
  async getMessages(req, res) {
    try {
      const { page = 1, limit = 20, type } = req.query;
      const offset = (page - 1) * limit;

      const where = {
        [Op.or]: [
          { senderId: req.user.id },
          { receiverId: req.user.id }
        ]
      };

      if (type) where.type = type;

      const { count, rows: messages } = await Message.findAndCountAll({
        where,
        include: [
          {
            model: User,
            as: 'sender',
            attributes: ['id', 'username', 'avatar']
          },
          {
            model: User,
            as: 'receiver',
            attributes: ['id', 'username', 'avatar']
          }
        ],
        limit: parseInt(limit),
        offset: parseInt(offset),
        order: [['createdAt', 'DESC']]
      });

      res.json({
        messages,
        pagination: {
          total: count,
          page: parseInt(page),
          limit: parseInt(limit),
          totalPages: Math.ceil(count / limit)
        }
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // Get unread messages count
  async getUnreadCount(req, res) {
    try {
      const count = await Message.count({
        where: {
          receiverId: req.user.id,
          isRead: false
        }
      });

      res.json({ unreadCount: count });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // Send message
  async sendMessage(req, res) {
    try {
      const { error } = sendMessageSchema.validate(req.body);
      if (error) {
        return res.status(400).json({ error: error.details[0].message });
      }

      const { receiverId, content, type = 'text' } = req.body;

      // Check if receiver exists
      const receiver = await User.findByPk(receiverId);
      if (!receiver) {
        return res.status(404).json({ error: 'Receiver not found' });
      }

      const message = await Message.create({
        senderId: req.user.id,
        receiverId,
        content,
        type
      });

      const createdMessage = await Message.findByPk(message.id, {
        include: [
          {
            model: User,
            as: 'sender',
            attributes: ['id', 'username', 'avatar']
          },
          {
            model: User,
            as: 'receiver',
            attributes: ['id', 'username', 'avatar']
          }
        ]
      });

      res.status(201).json({ message: createdMessage });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // Mark message as read
  async markAsRead(req, res) {
    try {
      const { id } = req.params;

      const message = await Message.findByPk(id);
      if (!message) {
        return res.status(404).json({ error: 'Message not found' });
      }

      // Only receiver can mark as read
      if (message.receiverId !== req.user.id) {
        return res.status(403).json({ error: 'You do not have permission to mark this message as read' });
      }

      await message.update({
        isRead: true,
        readAt: new Date()
      });

      res.json({ message: 'Message marked as read' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // Delete message
  async deleteMessage(req, res) {
    try {
      const { id } = req.params;

      const message = await Message.findByPk(id);
      if (!message) {
        return res.status(404).json({ error: 'Message not found' });
      }

      // Only sender or receiver can delete
      if (message.senderId !== req.user.id && message.receiverId !== req.user.id) {
        return res.status(403).json({ error: 'You do not have permission to delete this message' });
      }

      await message.destroy();

      res.json({ message: 'Message deleted successfully' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // Send contact message (public, no auth required)
  async sendContactMessage(req, res) {
    try {
      const { error } = contactMessageSchema.validate(req.body);
      if (error) {
        return res.status(400).json({ error: error.details[0].message });
      }

      const { name, email, content } = req.body;

      const contactMessage = await ContactMessage.create({
        name,
        email,
        content,
        isRead: false
      });

      res.status(201).json({
        message: 'Message sent successfully',
        contactMessage
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // Get all contact messages (admin only)
  async getContactMessages(req, res) {
    try {
      const { page = 1, limit = 20 } = req.query;
      const offset = (page - 1) * limit;

      const { count, rows: messages } = await ContactMessage.findAndCountAll({
        limit: parseInt(limit),
        offset: parseInt(offset),
        order: [['createdAt', 'DESC']]
      });

      res.json({
        messages,
        pagination: {
          total: count,
          page: parseInt(page),
          limit: parseInt(limit),
          totalPages: Math.ceil(count / limit)
        }
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // Mark contact message as read (admin only)
  async markContactMessageAsRead(req, res) {
    try {
      const { id } = req.params;

      const message = await ContactMessage.findByPk(id);
      if (!message) {
        return res.status(404).json({ error: 'Message not found' });
      }

      await message.update({ isRead: !message.isRead });

      res.json({ message: 'Message status updated', contactMessage: message });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // Delete contact message (admin only)
  async deleteContactMessage(req, res) {
    try {
      const { id } = req.params;

      const message = await ContactMessage.findByPk(id);
      if (!message) {
        return res.status(404).json({ error: 'Message not found' });
      }

      await message.destroy();

      res.json({ message: 'Message deleted successfully' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
}

module.exports = new MessageController();
