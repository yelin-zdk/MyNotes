const { Collection, CollectionItem, Note, User, Category, CollectionAttachment } = require('../models');
const { Op } = require('sequelize');
const Joi = require('joi');
const { roleHierarchy } = require('../middleware/permission');

// Validation schemas
const createCollectionSchema = Joi.object({
  name: Joi.string().min(1).max(100).required(),
  description: Joi.string().max(5000).allow(''),
  isPublic: Joi.boolean(),
  icon: Joi.string().max(100).allow(''),
  color: Joi.string().max(20).allow(''),
  type: Joi.string().valid('link', 'video', 'document', 'tool', 'pdf', 'word', 'excel', 'ppt', 'archive', 'image', 'audio'),
  url: Joi.string().max(500).allow(''),
  categoryId: Joi.number().integer(),
  status: Joi.string().valid('draft', 'published', 'archived'),
  visibility: Joi.string().valid('Public', 'User', 'Admin', 'SuperAdmin')
});

const updateCollectionSchema = Joi.object({
  name: Joi.string().min(1).max(100),
  description: Joi.string().max(5000).allow(''),
  isPublic: Joi.boolean(),
  icon: Joi.string().max(100).allow(''),
  color: Joi.string().max(20).allow(''),
  type: Joi.string().valid('link', 'video', 'document', 'tool', 'pdf', 'word', 'excel', 'ppt', 'archive', 'image', 'audio'),
  url: Joi.string().max(500).allow(''),
  categoryId: Joi.number().integer(),
  status: Joi.string().valid('draft', 'published', 'archived'),
  visibility: Joi.string().valid('Public', 'User', 'Admin', 'SuperAdmin')
});

class CollectionController {
  // Get all collections
  async getAllCollections(req, res) {
    try {
      const { page = 1, limit = 20, categoryId, status, visibility } = req.query;
      const offset = (page - 1) * limit;

      const where = {};

      // Get user role first
      const userRole = req.user ? req.user.role : 'Public';
      const userRoleLevel = roleHierarchy[userRole] || 0;

      // Filter by category
      if (categoryId) where.categoryId = categoryId;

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
        // Show collections that user has permission to see
        const allowedVisibilities = Object.keys(roleHierarchy).filter(
          role => roleHierarchy[role] <= userRoleLevel
        );
        where.visibility = { [Op.in]: allowedVisibilities };
      }

      const { count, rows: collections } = await Collection.findAndCountAll({
        where,
        include: [
          {
            model: User,
            as: 'user',
            attributes: ['id', 'username', 'avatar']
          },
          {
            model: Category,
            as: 'category',
            attributes: ['id', 'name', 'slug', 'visibility']
          },
          {
            model: CollectionAttachment,
            as: 'attachments',
            attributes: ['id', 'fileName', 'originalName', 'fileType', 'fileSize', 'fileUrl', 'createdAt']
          }
        ],
        limit: parseInt(limit),
        offset: parseInt(offset),
        order: [['createdAt', 'DESC']]
      });

      // Filter collections based on category visibility
      const filteredCollections = collections.filter(collection => {
        if (!collection.category) return true;
        const categoryVisibilityLevel = roleHierarchy[collection.category.visibility] || 0;
        return userRoleLevel >= categoryVisibilityLevel;
      });

      res.json({
        collections: filteredCollections,
        pagination: {
          total: filteredCollections.length,
          page: parseInt(page),
          limit: parseInt(limit),
          totalPages: Math.ceil(filteredCollections.length / limit)
        }
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // Get collection by ID
  async getCollectionById(req, res) {
    try {
      const { id } = req.params;

      const collection = await Collection.findByPk(id, {
        include: [
          {
            model: User,
            as: 'user',
            attributes: ['id', 'username', 'avatar']
          },
          {
            model: Note,
            as: 'notes',
            through: {
              attributes: ['sortOrder', 'addedAt']
            },
            include: [
              {
                model: User,
                as: 'author',
                attributes: ['id', 'username', 'avatar']
              }
            ]
          },
          {
            model: CollectionAttachment,
            as: 'attachments',
            attributes: ['id', 'fileName', 'originalName', 'fileType', 'fileSize', 'fileUrl', 'createdAt']
          }
        ]
      });

      if (!collection) {
        return res.status(404).json({ error: 'Collection not found' });
      }

      // Check visibility permission
      const userRole = req.user ? req.user.role : 'Public';
      const userRoleLevel = roleHierarchy[userRole] || 0;
      const requiredLevel = roleHierarchy[collection.visibility] || 0;

      if (userRoleLevel < requiredLevel) {
        return res.status(403).json({ error: 'You do not have permission to view this collection' });
      }

      res.json({ collection });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // Create new collection
  async createCollection(req, res) {
    try {
      const { error } = createCollectionSchema.validate(req.body);
      if (error) {
        return res.status(400).json({ error: error.details[0].message });
      }

      const collection = await Collection.create({
        ...req.body,
        userId: req.user.id
      });

      res.status(201).json({ collection });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // Update collection
  async updateCollection(req, res) {
    try {
      const { id } = req.params;
      const { error } = updateCollectionSchema.validate(req.body);
      if (error) {
        return res.status(400).json({ error: error.details[0].message });
      }

      const collection = await Collection.findByPk(id);
      if (!collection) {
        return res.status(404).json({ error: 'Collection not found' });
      }

      // Check permission
      if (collection.userId !== req.user.id && req.user.role !== 'Admin' && req.user.role !== 'SuperAdmin') {
        return res.status(403).json({ error: 'You do not have permission to update this collection' });
      }

      await collection.update(req.body);

      res.json({ collection });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // Delete collection
  async deleteCollection(req, res) {
    try {
      const { id } = req.params;

      const collection = await Collection.findByPk(id);
      if (!collection) {
        return res.status(404).json({ error: 'Collection not found' });
      }

      // Check permission
      if (collection.userId !== req.user.id && req.user.role !== 'Admin' && req.user.role !== 'SuperAdmin') {
        return res.status(403).json({ error: 'You do not have permission to delete this collection' });
      }

      await collection.destroy();

      res.json({ message: 'Collection deleted successfully' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // Add note to collection
  async addNoteToCollection(req, res) {
    try {
      const { id } = req.params;
      const { noteId } = req.body;

      const collection = await Collection.findByPk(id);
      if (!collection) {
        return res.status(404).json({ error: 'Collection not found' });
      }

      // Check permission
      if (collection.userId !== req.user.id) {
        return res.status(403).json({ error: 'You do not have permission to modify this collection' });
      }

      const note = await Note.findByPk(noteId);
      if (!note) {
        return res.status(404).json({ error: 'Note not found' });
      }

      // Check if note already in collection
      const existingItem = await CollectionItem.findOne({
        where: { collectionId: id, noteId }
      });

      if (existingItem) {
        return res.status(400).json({ error: 'Note already in collection' });
      }

      const collectionItem = await CollectionItem.create({
        collectionId: id,
        noteId
      });

      res.status(201).json({ message: 'Note added to collection', collectionItem });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // Remove note from collection
  async removeNoteFromCollection(req, res) {
    try {
      const { id, noteId } = req.params;

      const collection = await Collection.findByPk(id);
      if (!collection) {
        return res.status(404).json({ error: 'Collection not found' });
      }

      // Check permission
      if (collection.userId !== req.user.id) {
        return res.status(403).json({ error: 'You do not have permission to modify this collection' });
      }

      const collectionItem = await CollectionItem.findOne({
        where: { collectionId: id, noteId }
      });

      if (!collectionItem) {
        return res.status(404).json({ error: 'Note not found in collection' });
      }

      await collectionItem.destroy();

      res.json({ message: 'Note removed from collection' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
}

module.exports = new CollectionController();
