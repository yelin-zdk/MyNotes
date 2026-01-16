const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const SiteInfo = sequelize.define('SiteInfo', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  siteName: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  siteDescription: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  logo: {
    type: DataTypes.STRING(500),
    allowNull: true
  },
  favicon: {
    type: DataTypes.STRING(500),
    allowNull: true
  },
  contactEmail: {
    type: DataTypes.STRING(100),
    allowNull: true
  },
  socialLinks: {
    type: DataTypes.JSON,
    allowNull: true
  },
  footerText: {
    type: DataTypes.TEXT,
    allowNull: true
  }
}, {
  tableName: 'site_info',
  timestamps: true
});

module.exports = SiteInfo;
