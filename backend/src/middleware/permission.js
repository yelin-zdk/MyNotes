const { Permission } = require('../models');

// Role hierarchy
const roleHierarchy = {
  'SuperAdmin': 4,
  'Admin': 3,
  'User': 2,
  'Guest': 1,
  'Public': 0
};

// Check if user has required role
const requireRole = (requiredRole) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const userRoleLevel = roleHierarchy[req.user.role] || 0;
    const requiredRoleLevel = roleHierarchy[requiredRole] || 0;

    if (userRoleLevel < requiredRoleLevel) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }

    next();
  };
};

// Check visibility permission
const checkVisibility = (resourceVisibility) => {
  return (req, res, next) => {
    const userRole = req.user ? req.user.role : 'Public';
    const userRoleLevel = roleHierarchy[userRole] || 0;
    const requiredLevel = roleHierarchy[resourceVisibility] || 0;

    if (userRoleLevel < requiredLevel) {
      return res.status(403).json({ error: 'You do not have permission to access this resource' });
    }

    next();
  };
};

// Check if user can modify resource
const canModify = (resource) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // SuperAdmin and Admin can modify anything
    if (req.user.role === 'SuperAdmin' || req.user.role === 'Admin') {
      return next();
    }

    // Check if user is the owner
    if (resource.authorId && resource.authorId === req.user.id) {
      return next();
    }

    if (resource.userId && resource.userId === req.user.id) {
      return next();
    }

    return res.status(403).json({ error: 'You do not have permission to modify this resource' });
  };
};

// Check permission by name
const checkPermission = (permissionName) => {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'Authentication required' });
      }

      // SuperAdmin has all permissions
      if (req.user.role === 'SuperAdmin') {
        return next();
      }

      const permission = await Permission.findOne({
        where: { name: permissionName }
      });

      if (!permission) {
        return res.status(403).json({ error: 'Permission not found' });
      }

      if (!permission.roles.includes(req.user.role)) {
        return res.status(403).json({ error: 'Insufficient permissions' });
      }

      next();
    } catch (error) {
      res.status(500).json({ error: 'Error checking permissions' });
    }
  };
};

module.exports = {
  requireRole,
  checkVisibility,
  canModify,
  checkPermission,
  roleHierarchy
};
