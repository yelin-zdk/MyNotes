const User = require('./User');
const Category = require('./Category');
const Note = require('./Note');
const Collection = require('./Collection');
const CollectionItem = require('./CollectionItem');
const Message = require('./Message');
const Attachment = require('./Attachment');
const CollectionAttachment = require('./CollectionAttachment');
const SiteInfo = require('./SiteInfo');
const SystemConfig = require('./SystemConfig');
const UserRole = require('./UserRole');
const Permission = require('./Permission');

// Define relationships

// User relationships
User.hasMany(Note, { foreignKey: 'authorId', as: 'notes' });
User.hasMany(Collection, { foreignKey: 'userId', as: 'collections' });
User.hasMany(Message, { foreignKey: 'senderId', as: 'sentMessages' });
User.hasMany(Message, { foreignKey: 'receiverId', as: 'receivedMessages' });
User.hasMany(Attachment, { foreignKey: 'uploadedBy', as: 'uploads' });
User.hasMany(CollectionAttachment, { foreignKey: 'uploadedBy', as: 'collectionUploads' });
User.hasMany(UserRole, { foreignKey: 'userId', as: 'roles' });

// Category relationships
Category.hasMany(Category, { foreignKey: 'parentId', as: 'children' });
Category.belongsTo(Category, { foreignKey: 'parentId', as: 'parent' });
Category.hasMany(Note, { foreignKey: 'categoryId', as: 'notes' });
Category.hasMany(Collection, { foreignKey: 'categoryId', as: 'collections' });

// Note relationships
Note.belongsTo(User, { foreignKey: 'authorId', as: 'author' });
Note.belongsTo(Category, { foreignKey: 'categoryId', as: 'category' });
Note.hasMany(Attachment, { foreignKey: 'noteId', as: 'attachments' });
Note.belongsToMany(Collection, { through: CollectionItem, foreignKey: 'noteId', as: 'collections' });

// Collection relationships
Collection.belongsTo(User, { foreignKey: 'userId', as: 'user' });
Collection.belongsTo(Category, { foreignKey: 'categoryId', as: 'category' });
Collection.belongsToMany(Note, { through: CollectionItem, foreignKey: 'collectionId', as: 'notes' });
Collection.hasMany(CollectionAttachment, { foreignKey: 'collectionId', as: 'attachments' });

// CollectionItem relationships
CollectionItem.belongsTo(Collection, { foreignKey: 'collectionId', as: 'collection' });
CollectionItem.belongsTo(Note, { foreignKey: 'noteId', as: 'note' });

// Message relationships
Message.belongsTo(User, { foreignKey: 'senderId', as: 'sender' });
Message.belongsTo(User, { foreignKey: 'receiverId', as: 'receiver' });

// Attachment relationships
Attachment.belongsTo(Note, { foreignKey: 'noteId', as: 'note' });
Attachment.belongsTo(User, { foreignKey: 'uploadedBy', as: 'uploader' });

// CollectionAttachment relationships
CollectionAttachment.belongsTo(Collection, { foreignKey: 'collectionId', as: 'collection' });
CollectionAttachment.belongsTo(User, { foreignKey: 'uploadedBy', as: 'uploader' });

// UserRole relationships
UserRole.belongsTo(User, { foreignKey: 'userId', as: 'user' });
UserRole.belongsTo(User, { foreignKey: 'grantedBy', as: 'granter' });

module.exports = {
  User,
  Category,
  Note,
  Collection,
  CollectionItem,
  Message,
  Attachment,
  CollectionAttachment,
  SiteInfo,
  SystemConfig,
  UserRole,
  Permission
};
