const { Category, Note } = require('../models');
const Joi = require('joi');
const { roleHierarchy } = require('../middleware/permission');

// Validation schemas
const createCategorySchema = Joi.object({
  name: Joi.string().min(1).max(100).required(),
  slug: Joi.string().min(1).max(100).required(),
  description: Joi.string().max(500).allow(''),
  parentId: Joi.number().integer().allow(null),
  visibility: Joi.string().valid('Public', 'User', 'Admin', 'SuperAdmin'),
  type: Joi.string().valid('note', 'collection').default('note'),
  icon: Joi.string().max(100).allow(''),
  color: Joi.string().max(20).allow('')
});

const updateCategorySchema = Joi.object({
  name: Joi.string().min(1).max(100),
  slug: Joi.string().min(1).max(100),
  description: Joi.string().max(500).allow(''),
  parentId: Joi.number().integer().allow(null),
  visibility: Joi.string().valid('Public', 'User', 'Admin', 'SuperAdmin'),
  type: Joi.string().valid('note', 'collection'),
  sortOrder: Joi.number().integer(),
  icon: Joi.string().max(100).allow(''),
  color: Joi.string().max(20).allow('')
});

class CategoryController {
  // Get all categories with hierarchy
  async getAllCategories(req, res) {
    try {
      const { includeHidden, type } = req.query;
      const userRole = req.user ? req.user.role : 'Public';
      const userRoleLevel = roleHierarchy[userRole] || 0;

      const where = {};

      // Filter by type if specified
      if (type && (type === 'note' || type === 'collection')) {
        where.type = type;
      }

      // Filter by visibility if not including hidden
      if (!includeHidden || req.user?.role !== 'Admin' && req.user?.role !== 'SuperAdmin') {
        const allowedVisibilities = Object.keys(roleHierarchy).filter(
          role => roleHierarchy[role] <= userRoleLevel
        );
        where.visibility = allowedVisibilities;
      }

      const categories = await Category.findAll({
        where,
        include: [
          {
            model: Category,
            as: 'children',
            include: [
              {
                model: Category,
                as: 'children'
              }
            ]
          }
        ],
        order: [
          ['sortOrder', 'ASC'],
          ['createdAt', 'ASC'],
          [{ model: Category, as: 'children' }, 'sortOrder', 'ASC'],
          [{ model: Category, as: 'children' }, 'createdAt', 'ASC'],
          [{ model: Category, as: 'children' }, { model: Category, as: 'children' }, 'sortOrder', 'ASC'],
          [{ model: Category, as: 'children' }, { model: Category, as: 'children' }, 'createdAt', 'ASC']
        ]
      });

      // Build hierarchy (only root categories)
      const rootCategories = categories.filter(cat => !cat.parentId);

      res.json({ categories: rootCategories });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // Get category by ID
  async getCategoryById(req, res) {
    try {
      const { id } = req.params;

      const category = await Category.findByPk(id, {
        include: [
          {
            model: Category,
            as: 'parent',
            attributes: ['id', 'name', 'slug']
          },
          {
            model: Category,
            as: 'children'
          },
          {
            model: Note,
            as: 'notes',
            where: { status: 'published' },
            required: false,
            limit: 10
          }
        ]
      });

      if (!category) {
        return res.status(404).json({ error: 'Category not found' });
      }

      // Check visibility permission
      const userRole = req.user ? req.user.role : 'Public';
      const userRoleLevel = roleHierarchy[userRole] || 0;
      const requiredLevel = roleHierarchy[category.visibility] || 0;

      if (userRoleLevel < requiredLevel) {
        return res.status(403).json({ error: 'You do not have permission to view this category' });
      }

      res.json({ category });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // Create new category
  async createCategory(req, res) {
    try {
      const { error } = createCategorySchema.validate(req.body);
      if (error) {
        return res.status(400).json({ error: error.details[0].message });
      }

      // Generate unique slug by appending timestamp if duplicate exists
      let slug = req.body.slug;
      let slugExists = await Category.findOne({ where: { slug } });

      if (slugExists) {
        // Append timestamp to make slug unique
        const timestamp = Date.now();
        slug = `${req.body.slug}-${timestamp}`;
      }

      // Validate parent category and level
      let level = 1;
      if (req.body.parentId) {
        const parentCategory = await Category.findByPk(req.body.parentId);
        if (!parentCategory) {
          return res.status(404).json({ error: 'Parent category not found' });
        }
        level = parentCategory.level + 1;
        if (level > 3) {
          return res.status(400).json({ error: 'Maximum category depth is 3 levels' });
        }
      }

      const category = await Category.create({
        ...req.body,
        slug,
        level
      });

      res.status(201).json({ category });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // Update category
  async updateCategory(req, res) {
    try {
      const { id } = req.params;
      const { error } = updateCategorySchema.validate(req.body);
      if (error) {
        return res.status(400).json({ error: error.details[0].message });
      }

      const category = await Category.findByPk(id);
      if (!category) {
        return res.status(404).json({ error: 'Category not found' });
      }

      // Validate parent category change
      if (req.body.parentId !== undefined) {
        if (req.body.parentId === category.id) {
          return res.status(400).json({ error: 'Category cannot be its own parent' });
        }

        let level = 1;
        if (req.body.parentId) {
          const parentCategory = await Category.findByPk(req.body.parentId);
          if (!parentCategory) {
            return res.status(404).json({ error: 'Parent category not found' });
          }
          level = parentCategory.level + 1;
          if (level > 3) {
            return res.status(400).json({ error: 'Maximum category depth is 3 levels' });
          }
        }
        req.body.level = level;
      }

      await category.update(req.body);

      res.json({ category });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // Delete category
  async deleteCategory(req, res) {
    try {
      const { id } = req.params;

      const category = await Category.findByPk(id, {
        include: [
          {
            model: Category,
            as: 'children'
          },
          {
            model: Note,
            as: 'notes'
          }
        ]
      });

      if (!category) {
        return res.status(404).json({ error: 'Category not found' });
      }

      // Check if category has children
      if (category.children && category.children.length > 0) {
        return res.status(400).json({ error: 'Cannot delete category with subcategories' });
      }

      // Check if category has notes
      if (category.notes && category.notes.length > 0) {
        return res.status(400).json({ error: 'Cannot delete category with notes' });
      }

      await category.destroy();

      res.json({ message: 'Category deleted successfully' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
}

module.exports = new CategoryController();
