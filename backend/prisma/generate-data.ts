import { PrismaClient } from '@prisma/client';
import { dataGeneratorService } from '../src/utils/dataGenerator';

const prisma = new PrismaClient();

async function main() {
  const command = process.argv[2];
  
  try {
    switch (command) {
      case 'generate':
        console.log('🌱 Generating sample data...');
        await dataGeneratorService.generateAllSampleData();
        break;
        
      case 'cleanup':
        console.log('🧹 Cleaning up sample data...');
        await dataGeneratorService.cleanupSampleData();
        break;
        
      case 'nodes':
        console.log('📍 Generating sample nodes...');
        await dataGeneratorService.generateSampleNodes();
        break;
        
      case 'logs':
        console.log('📊 Generating sample logs...');
        const nodes = await prisma.node.findMany({ take: 5 });
        for (const node of nodes) {
          console.log(`   Generating logs for ${node.name}...`);
          await dataGeneratorService.generateSampleLogs(node.id, 3, 24);
        }
        break;
        
      case 'metrics':
        console.log('📈 Generating sample SNMP metrics...');
        const snmpNodes = await prisma.node.findMany({ 
          where: { snmpEnabled: true },
          take: 3 
        });
        for (const node of snmpNodes) {
          console.log(`   Generating SNMP metrics for ${node.name}...`);
          await dataGeneratorService.generateSampleSnmpMetrics(node.id, 3, 12);
        }
        break;
        
      default:
        console.log('📚 NMS Data Generator Usage:');
        console.log('');
        console.log('Available commands:');
        console.log('  generate  - Generate all sample data (nodes, logs, metrics)');
        console.log('  cleanup   - Remove all sample data');
        console.log('  nodes     - Generate sample nodes only');
        console.log('  logs      - Generate sample logs only');
        console.log('  metrics   - Generate sample SNMP metrics only');
        console.log('');
        console.log('Usage:');
        console.log('  npx ts-node prisma/generate-data.ts generate');
        console.log('  npx ts-node prisma/generate-data.ts cleanup');
        break;
    }
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
