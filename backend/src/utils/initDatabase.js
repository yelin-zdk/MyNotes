const { sequelize } = require('../config/database');
const { User, Category, SiteInfo, Permission } = require('../models');

async function initDatabase() {
  try {
    console.log('Initializing database...');

    // Sync all models (create tables)
    await sequelize.sync({ force: true });
    console.log('✓ Database tables created');

    // Create default admin user
    const adminUser = await User.create({
      username: 'admin',
      email: 'admin@mynotes.com',
      password: 'admin123',
      role: 'SuperAdmin',
      status: 'active'
    });
    console.log('✓ Default admin user created (email: admin@mynotes.com, password: admin123)');

    // Create default categories
    const categories = [
      {
        name: '技术',
        slug: 'tech',
        description: '技术相关笔记',
        visibility: 'Public',
        level: 1,
        icon: '💻',
        color: '#3B82F6'
      },
      {
        name: '生活',
        slug: 'life',
        description: '生活相关笔记',
        visibility: 'Public',
        level: 1,
        icon: '🌟',
        color: '#10B981'
      },
      {
        name: '学习',
        slug: 'study',
        description: '学习相关笔记',
        visibility: 'Public',
        level: 1,
        icon: '📚',
        color: '#F59E0B'
      }
    ];

    for (const cat of categories) {
      await Category.create(cat);
    }
    console.log('✓ Default categories created');

    // Create site info
    await SiteInfo.create({
      siteName: 'MyNotes',
      siteDescription: '一个现代化的笔记管理系统',
      footerText: '© 2024 MyNotes. All rights reserved.'
    });
    console.log('✓ Site info created');

    // Create default permissions
    const permissions = [
      {
        name: 'manage_users',
        resource: 'users',
        action: 'manage',
        description: '管理用户',
        roles: ['SuperAdmin', 'Admin']
      },
      {
        name: 'manage_categories',
        resource: 'categories',
        action: 'manage',
        description: '管理分类',
        roles: ['SuperAdmin', 'Admin']
      },
      {
        name: 'manage_site',
        resource: 'site',
        action: 'manage',
        description: '管理站点设置',
        roles: ['SuperAdmin', 'Admin']
      }
    ];

    for (const perm of permissions) {
      await Permission.create(perm);
    }
    console.log('✓ Default permissions created');

    console.log('\n✅ Database initialization completed successfully!');
    console.log('\nDefault credentials:');
    console.log('  Email: admin@mynotes.com');
    console.log('  Password: admin123');
    console.log('\n⚠️  Please change the default password after first login!');

    process.exit(0);
  } catch (error) {
    console.error('❌ Database initialization failed:', error);
    process.exit(1);
  }
}

initDatabase();
