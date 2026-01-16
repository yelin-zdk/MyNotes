const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const CollectionItem = sequelize.define('CollectionItem', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  collectionId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'collections',
      key: 'id'
    }
  },
  noteId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'notes',
      key: 'id'
    }
  },
  sortOrder: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  },
  addedAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  }
}, {
  tableName: 'collection_items',
  timestamps: true
});

module.exports = CollectionItem;
