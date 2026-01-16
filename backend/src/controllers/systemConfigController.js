const { SystemConfig } = require('../models');
const Joi = require('joi');
const fs = require('fs').promises;
const path = require('path');

// Validation schema
const configSchema = Joi.object({
  configKey: Joi.string().min(1).max(100).required(),
  configValue: Joi.string().allow(''),
  description: Joi.string().max(255).allow(''),
  type: Joi.string().valid('string', 'number', 'boolean', 'json')
});

// Helper function to sync guest profile to frontend file
async function syncGuestProfileToFrontend(configValue) {
  const guestProfile = JSON.parse(configValue);

  // Validate required fields
  if (!guestProfile.nickname || !guestProfile.avatar || !guestProfile.roleLabel) {
    throw new Error('Invalid guestProfile structure: missing required fields (nickname, avatar, roleLabel)');
  }

  const frontendPath = process.env.FRONTEND_CONFIG_PATH ||
    path.join(__dirname, '../../../frontend/guestConfig.ts');

  const fileContent = `// 访客形象配置
// 此文件由后端自动生成,请勿手动修改
// 最后更新时间: ${new Date().toISOString()}

export interface GuestProfile {
  nickname: string;
  avatar: string;
  roleLabel: string;
}

export const guestProfile: GuestProfile = ${JSON.stringify(guestProfile, null, 2)};
`;

  await fs.writeFile(frontendPath, fileContent, 'utf8');
}

class SystemConfigController {
  // Get all system configs (admin only)
  async getAllConfigs(req, res) {
    try {
      const configs = await SystemConfig.findAll({
        order: [['configKey', 'ASC']]
      });

      res.json({ configs });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // Get config by key
  async getConfigByKey(req, res) {
    try {
      const { key } = req.params;

      const config = await SystemConfig.findOne({
        where: { configKey: key }
      });

      if (!config) {
        return res.status(404).json({ error: 'Config not found' });
      }

      res.json({ config });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // Create or update config (admin only)
  async setConfig(req, res) {
    try {
      const { error } = configSchema.validate(req.body);
      if (error) {
        return res.status(400).json({ error: error.details[0].message });
      }

      const { configKey, configValue, description, type } = req.body;

      // Use upsert to create or update config
      const [config] = await SystemConfig.upsert({
        configKey,
        configValue,
        description,
        type
      }, {
        returning: true
      });

      // 如果更新的是访客形象配置,同步写入前端文件
      let syncWarning = null;
      if (configKey === 'guestProfile') {
        try {
          await syncGuestProfileToFrontend(configValue);
          console.log('Guest profile config synced to frontend file');
        } catch (err) {
          console.error('Failed to sync guest profile to frontend:', err);
          syncWarning = 'Config saved but frontend sync failed: ' + err.message;
        }
      }

      res.json({
        config,
        warning: syncWarning
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // Delete config (admin only)
  async deleteConfig(req, res) {
    try {
      const { key } = req.params;

      const config = await SystemConfig.findOne({
        where: { configKey: key }
      });

      if (!config) {
        return res.status(404).json({ error: 'Config not found' });
      }

      await config.destroy();

      res.json({ message: 'Config deleted successfully' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
}

module.exports = new SystemConfigController();
