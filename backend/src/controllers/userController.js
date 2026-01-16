const { User, Note, Collection } = require('../models');
const Joi = require('joi');

// Validation schemas
const updateProfileSchema = Joi.object({
  username: Joi.string().min(3).max(50),
  bio: Joi.string().max(500).allow(''),
  avatar: Joi.string().uri().allow('')
});

const updatePasswordSchema = Joi.object({
  currentPassword: Joi.string().required(),
  newPassword: Joi.string().min(6).required()
});

class UserController {
  // Get user profile
  async getProfile(req, res) {
    try {
      const userId = req.params.id || req.user.id;

      const user = await User.findByPk(userId, {
        attributes: { exclude: ['password'] },
        include: [
          {
            model: Note,
            as: 'notes',
            where: { status: 'published' },
            required: false,
            limit: 5
          }
        ]
      });

      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      res.json({ user });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // Update user profile
  async updateProfile(req, res) {
    try {
      const { error } = updateProfileSchema.validate(req.body);
      if (error) {
        return res.status(400).json({ error: error.details[0].message });
      }

      const { username, bio, avatar } = req.body;

      await req.user.update({
        username: username || req.user.username,
        bio: bio !== undefined ? bio : req.user.bio,
        avatar: avatar !== undefined ? avatar : req.user.avatar
      });

      res.json({
        user: {
          id: req.user.id,
          username: req.user.username,
          email: req.user.email,
          role: req.user.role,
          avatar: req.user.avatar,
          bio: req.user.bio
        }
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // Update password
  async updatePassword(req, res) {
    try {
      const { error } = updatePasswordSchema.validate(req.body);
      if (error) {
        return res.status(400).json({ error: error.details[0].message });
      }

      const { currentPassword, newPassword } = req.body;

      // Verify current password
      const isValid = await req.user.verifyPassword(currentPassword);
      if (!isValid) {
        return res.status(400).json({ error: 'Current password is incorrect' });
      }

      // Update password
      await req.user.update({ password: newPassword });

      res.json({ message: 'Password updated successfully' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // Get all users (admin only)
  async getAllUsers(req, res) {
    try {
      const { page = 1, limit = 20, role, status } = req.query;
      const offset = (page - 1) * limit;

      const where = {};
      if (role) where.role = role;
      if (status) where.status = status;

      const { count, rows: users } = await User.findAndCountAll({
        where,
        attributes: { exclude: ['password'] },
        limit: parseInt(limit),
        offset: parseInt(offset),
        order: [['createdAt', 'DESC']]
      });

      res.json({
        users,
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

  // Update user role (admin only)
  async updateUserRole(req, res) {
    try {
      const { id } = req.params;
      const { role } = req.body;

      if (!['User', 'Admin', 'SuperAdmin', 'Guest'].includes(role)) {
        return res.status(400).json({ error: 'Invalid role' });
      }

      const user = await User.findByPk(id);
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      await user.update({ role });

      res.json({ message: 'User role updated successfully', user });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // Delete user (admin only)
  async deleteUser(req, res) {
    try {
      const { id } = req.params;

      const user = await User.findByPk(id);
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      // Prevent deleting SuperAdmin
      if (user.role === 'SuperAdmin') {
        return res.status(403).json({ error: 'Cannot delete SuperAdmin' });
      }

      await user.destroy();

      res.json({ message: 'User deleted successfully' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // Upload avatar
  async uploadAvatar(req, res) {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No file provided' });
      }

      const uploadService = require('../services/uploadService');

      // Upload to COS
      const uploadResult = await uploadService.uploadFile(req.file, 'avatars');

      // Update user's avatar
      const user = await User.findByPk(req.user.id);
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      user.avatar = uploadResult.fileUrl;
      await user.save();

      res.json({
        message: 'Avatar uploaded successfully',
        avatar: uploadResult.fileUrl
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // Update user profile (admin only)
  async updateUserProfile(req, res) {
    try {
      const { id } = req.params;
      const { username, bio, avatar, email, status } = req.body;

      const user = await User.findByPk(id);
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      // Update fields if provided
      if (username) user.username = username;
      if (bio !== undefined) user.bio = bio;
      if (avatar) user.avatar = avatar;
      if (email) user.email = email;
      if (status && ['active', 'inactive', 'banned'].includes(status)) {
        user.status = status;
      }

      await user.save();

      res.json({
        message: 'User profile updated successfully',
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          avatar: user.avatar,
          bio: user.bio,
          role: user.role,
          status: user.status
        }
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
}

module.exports = new UserController();
