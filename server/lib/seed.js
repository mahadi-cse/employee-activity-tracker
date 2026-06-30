const prisma = require('./prisma');
const bcrypt = require('bcryptjs');

const seedAdminUser = async () => {
  try {
    const adminEmail = 'admin@worktracker.com';
    const existingAdmin = await prisma.user.findUnique({
      where: { email: adminEmail }
    });

    if (!existingAdmin) {
      console.log('No admin user found. Seeding default admin user...');
      const hashedPassword = await bcrypt.hash('password', 10);
      await prisma.user.create({
        data: {
          email: adminEmail,
          name: 'Admin',
          password: hashedPassword
        }
      });
      console.log('Default admin user seeded successfully!');
    }
  } catch (error) {
    console.error('Failed to seed admin user:', error);
  }
};

module.exports = {
  seedAdminUser
};
