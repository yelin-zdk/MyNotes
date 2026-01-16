const { SiteInfo } = require('../models');
const Joi = require('joi');

// Validation schema
const updateSiteInfoSchema = Joi.object({
  siteName: Joi.string().min(1).max(100),
  siteDescription: Joi.string().max(500).allow(''),
  logo: Joi.string().uri().allow(''),
  favicon: Joi.string().uri().allow(''),
  contactEmail: Joi.string().email().allow(''),
  socialLinks: Joi.object(),
  footerText: Joi.string().max(500).allow('')
});

class SiteInfoController {
  // Get site info
  async getSiteInfo(req, res) {
    try {
      // Get the first (and should be only) site info record
      let siteInfo = await SiteInfo.findOne();

      // If no site info exists, create default
      if (!siteInfo) {
        siteInfo = await SiteInfo.create({
          siteName: 'MyNotes',
          siteDescription: 'A personal notes management system',
          socialLinks: {}
        });
      }

      res.json({ siteInfo });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // Update site info (admin only)
  async updateSiteInfo(req, res) {
    try {
      const { error } = updateSiteInfoSchema.validate(req.body);
      if (error) {
        return res.status(400).json({ error: error.details[0].message });
      }

      let siteInfo = await SiteInfo.findOne();

      if (!siteInfo) {
        // Create if doesn't exist
        siteInfo = await SiteInfo.create(req.body);
      } else {
        // Update existing
        await siteInfo.update(req.body);
      }

      res.json({ siteInfo });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
}

module.exports = new SiteInfoController();
