const express = require('express');
const router = express.Router();
const systemConfigController = require('../controllers/systemConfigController');
const { auth } = require('../middleware/auth');
const { requireRole } = require('../middleware/permission');

// Public routes for guest-accessible configs (read-only)
router.get('/siteInfo', (req, res) => {
  req.params.key = 'siteInfo';
  systemConfigController.getConfigByKey(req, res);
});

router.get('/guestProfile', (req, res) => {
  req.params.key = 'guestProfile';
  systemConfigController.getConfigByKey(req, res);
});

// All other system config routes require admin authentication
router.get('/', auth, requireRole('Admin'), systemConfigController.getAllConfigs);
router.get('/:key', auth, requireRole('Admin'), systemConfigController.getConfigByKey);
router.post('/', auth, requireRole('Admin'), systemConfigController.setConfig);
router.delete('/:key', auth, requireRole('Admin'), systemConfigController.deleteConfig);

module.exports = router;
