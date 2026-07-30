import { PrismaClient, Role } from '@prisma/client';
import { hashPassword } from '../src/utils/password';
import { dataGeneratorService } from '../src/utils/dataGenerator';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seeding...');

  try {
    // Create admin user
    const adminExists = await prisma.user.findUnique({
      where: { email: 'admin@nms.local' }
    });

    if (!adminExists) {
      const adminPasswordHash = await hashPassword('admin123');
      
      const admin = await prisma.user.create({
        data: {
          name: 'System Administrator',
          email: 'admin@nms.local',
          passwordHash: adminPasswordHash,
          role: Role.ADMIN
        }
      });

      console.log('✅ Admin user created:', {
        id: admin.id,
        email: admin.email,
        role: admin.role
      });
    } else {
      console.log('ℹ️ Admin user already exists');
    }

    // Ensure both default login accounts use their documented credentials.
    const [adminPasswordHash, userPasswordHash] = await Promise.all([
      hashPassword('admin123'),
      hashPassword('user123')
    ]);

    await prisma.user.upsert({
      where: { email: 'admin@nms.local' },
      update: {
        name: 'System Administrator',
        passwordHash: adminPasswordHash,
        role: Role.ADMIN
      },
      create: {
        name: 'System Administrator',
        email: 'admin@nms.local',
        passwordHash: adminPasswordHash,
        role: Role.ADMIN
      }
    });

    await prisma.user.upsert({
      where: { email: 'user@nms.local' },
      update: {
        name: 'User',
        passwordHash: userPasswordHash,
        role: Role.USER
      },
      create: {
        name: 'User',
        email: 'user@nms.local',
        passwordHash: userPasswordHash,
        role: Role.USER
      }
    });

    // Create sample settings
    const settings = [
      { key: 'app_name', value: 'Network Management System' },
      { key: 'max_nodes', value: '1000' },
      { key: 'ping_interval', value: '60' },
      { key: 'snmp_interval', value: '300' },
      { key: 'snmp_timeout', value: '5000' },
      { key: 'log_retention_days', value: '30' },
      { key: 'metric_retention_days', value: '30' },
      { key: 'max_concurrent_pings', value: '10' },
      { key: 'max_concurrent_snmp', value: '5' },
      { key: 'email_notifications', value: 'false' },
      { key: 'dashboard_refresh_interval', value: '30' },
      { key: 'show_latency_chart', value: 'true' },
      { key: 'show_snmp_metrics', value: 'true' },
      { key: 'enable_background_jobs', value: 'true' },
      { key: 'email_notifications', value: 'false' },
      { key: 'notification_email', value: '' }
    ];

    for (const setting of settings) {
      const exists = await prisma.settings.findUnique({
        where: { key: setting.key }
      });

      if (!exists) {
        await prisma.settings.create({
          data: setting
        });
        console.log(`✅ Setting created: ${setting.key} = ${setting.value}`);
      }
    }

    // Generate sample data for development
    if (process.env.NODE_ENV === 'development') {
      console.log('🌱 Generating sample data for development...');
      try {
        await dataGeneratorService.generateAllSampleData();
        console.log('✅ Sample data generated successfully!');
      } catch (error) {
        console.log('⚠️  Failed to generate sample data:', error);
        console.log('   (This is optional for development)');
      }
    }

    console.log('🎉 Database seeding completed successfully!');
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    throw error;
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
