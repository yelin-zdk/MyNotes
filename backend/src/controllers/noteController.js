const { Note, User, Category, Attachment } = require('../models');
const { Op } = require('sequelize');
const Joi = require('joi');
const { roleHierarchy } = require('../middleware/permission');

// Validation schemas
const createNoteSchema = Joi.object({
  title: Joi.string().min(1).max(200).required(),
  content: Joi.string().required(),
  excerpt: Joi.string().max(500).allow(''),
  categoryId: Joi.number().integer().required(),
  status: Joi.string().valid('draft', 'published', 'archived'),
  visibility: Joi.string().valid('Public', 'User', 'Admin', 'SuperAdmin'),
  tags: Joi.array().items(Joi.string()),
  coverImage: Joi.string().allow('', null)
});

const updateNoteSchema = Joi.object({
  title: Joi.string().min(1).max(200),
  content: Joi.string(),
  excerpt: Joi.string().max(500).allow(''),
  categoryId: Joi.number().integer(),
  status: Joi.string().valid('draft', 'published', 'archived'),
  visibility: Joi.string().valid('Public', 'User', 'Admin', 'SuperAdmin'),
  tags: Joi.array().items(Joi.string()),
  coverImage: Joi.string().allow('', null)
});

class NoteController {
  // Get all notes with filtering
  async getAllNotes(req, res) {
    try {
      const { page = 1, limit = 20, categoryId, status, search, visibility } = req.query;
      const offset = (page - 1) * limit;

      const where = {};

      // Filter by category
      if (categoryId) where.categoryId = categoryId;

      // Get user role first
      const userRole = req.user ? req.user.role : 'Public';
      const userRoleLevel = roleHierarchy[userRole] || 0;

      // Filter by status
      if (status) {
        where.status = status;
      } else {
        // Admins can see all statuses, others only see published
        const isAdmin = userRole === 'Admin' || userRole === 'SuperAdmin';
        if (!isAdmin) {
          where.status = 'published';
        }
      }

      // Filter by visibility based on user role

      if (visibility) {
        where.visibility = visibility;
      } else {
        // Show notes that user has permission to see
        const allowedVisibilities = Object.keys(roleHierarchy).filter(
          role => roleHierarchy[role] <= userRoleLevel
        );
        where.visibility = { [Op.in]: allowedVisibilities };
      }

      // Search by title or content
      if (search) {
        where[Op.or] = [
          { title: { [Op.like]: `%${search}%` } },
          { content: { [Op.like]: `%${search}%` } }
        ];
      }

      const { count, rows: notes } = await Note.findAndCountAll({
        where,
        attributes: ['id', 'title', 'excerpt', 'coverImage', 'categoryId', 'status', 'visibility', 'tags', 'createdAt', 'updatedAt'], // 不包含 content，只返回列表需要的字段
        include: [
          {
            model: User,
            as: 'author',
            attributes: ['id', 'username', 'avatar']
          },
          {
            model: Category,
            as: 'category',
            attributes: ['id', 'name', 'slug']
          }
        ],
        limit: parseInt(limit),
        offset: parseInt(offset),
        order: [['updatedAt', 'DESC'], ['createdAt', 'DESC']]
      });

      res.json({
        notes,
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

  // Get single note by ID
  async getNoteById(req, res) {
    try {
      const { id } = req.params;

      const note = await Note.findByPk(id, {
        include: [
          {
            model: User,
            as: 'author',
            attributes: ['id', 'username', 'avatar', 'bio']
          },
          {
            model: Category,
            as: 'category',
            attributes: ['id', 'name', 'slug', 'visibility']
          },
          {
            model: Attachment,
            as: 'attachments'
          }
        ]
      });

      if (!note) {
        return res.status(404).json({ error: 'Note not found' });
      }

      // Check visibility permission
      const userRole = req.user ? req.user.role : 'Public';
      const userRoleLevel = roleHierarchy[userRole] || 0;
      const requiredLevel = roleHierarchy[note.visibility] || 0;

      if (userRoleLevel < requiredLevel) {
        return res.status(403).json({ error: 'You do not have permission to view this note' });
      }

      // Increment view count
      await note.increment('viewCount');

      res.json({ note });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // Create new note
  async createNote(req, res) {
    try {
      const { error } = createNoteSchema.validate(req.body);
      if (error) {
        return res.status(400).json({ error: error.details[0].message });
      }

      const noteData = {
        ...req.body,
        authorId: req.user.id,
        publishedAt: req.body.status === 'published' ? new Date() : null
      };

      const note = await Note.create(noteData);

      const createdNote = await Note.findByPk(note.id, {
        include: [
          {
            model: User,
            as: 'author',
            attributes: ['id', 'username', 'avatar']
          },
          {
            model: Category,
            as: 'category',
            attributes: ['id', 'name', 'slug']
          }
        ]
      });

      res.status(201).json({ note: createdNote });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // Update note
  async updateNote(req, res) {
    try {
      const { id } = req.params;
      const { error } = updateNoteSchema.validate(req.body);
      if (error) {
        return res.status(400).json({ error: error.details[0].message });
      }

      const note = await Note.findByPk(id);
      if (!note) {
        return res.status(404).json({ error: 'Note not found' });
      }

      // Check permission
      if (note.authorId !== req.user.id && req.user.role !== 'Admin' && req.user.role !== 'SuperAdmin') {
        return res.status(403).json({ error: 'You do not have permission to update this note' });
      }

      // Update publishedAt if status changes to published
      const updateData = { ...req.body };
      if (req.body.status === 'published' && note.status !== 'published') {
        updateData.publishedAt = new Date();
      }

      await note.update(updateData);

      const updatedNote = await Note.findByPk(id, {
        include: [
          {
            model: User,
            as: 'author',
            attributes: ['id', 'username', 'avatar']
          },
          {
            model: Category,
            as: 'category',
            attributes: ['id', 'name', 'slug']
          }
        ]
      });

      res.json({ note: updatedNote });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // Delete note
  async deleteNote(req, res) {
    try {
      const { id } = req.params;

      const note = await Note.findByPk(id);
      if (!note) {
        return res.status(404).json({ error: 'Note not found' });
      }

      // Check permission
      if (note.authorId !== req.user.id && req.user.role !== 'Admin' && req.user.role !== 'SuperAdmin') {
        return res.status(403).json({ error: 'You do not have permission to delete this note' });
      }

      await note.destroy();

      res.json({ message: 'Note deleted successfully' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // Like note
  async likeNote(req, res) {
    try {
      const { id } = req.params;

      const note = await Note.findByPk(id);
      if (!note) {
        return res.status(404).json({ error: 'Note not found' });
      }

      await note.increment('likeCount');

      res.json({ message: 'Note liked successfully', likeCount: note.likeCount + 1 });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
}

module.exports = new NoteController();
