const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { auth } = require('../middleware/auth');
const { requireRole } = require('../middleware/permission');
const multer = require('multer');

// Configure multer for avatar uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit for avatars
  }
});

// Protected routes
router.get('/profile/:id?', auth, userController.getProfile);
router.put('/profile', auth, userController.updateProfile);
router.put('/password', auth, userController.updatePassword);
router.post('/avatar', auth, upload.single('avatar'), userController.uploadAvatar);

// Admin routes
router.get('/', auth, requireRole('Admin'), userController.getAllUsers);
router.put('/:id/profile', auth, requireRole('Admin'), userController.updateUserProfile);
router.put('/:id/role', auth, requireRole('Admin'), userController.updateUserRole);
router.delete('/:id', auth, requireRole('Admin'), userController.deleteUser);

module.exports = router;
