const express = require('express');
const router = express.Router();
const siteInfoController = require('../controllers/siteInfoController');
const { auth } = require('../middleware/auth');
const { requireRole } = require('../middleware/permission');

// Public route
router.get('/', siteInfoController.getSiteInfo);

// Admin route
router.put('/', auth, requireRole('Admin'), siteInfoController.updateSiteInfo);

module.exports = router;
