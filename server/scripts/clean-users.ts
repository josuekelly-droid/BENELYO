import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function cleanAll() {
  console.log('🧹 Nettoyage en cours...');

  const txCount = await prisma.transaction.deleteMany({});
  console.log(`✅ Transactions supprimées : ${txCount.count}`);

  const benCount = await prisma.beneficiary.deleteMany({});
  console.log(`✅ Bénéficiaires supprimés : ${benCount.count}`);

  const userCount = await prisma.user.deleteMany({});
  console.log(`✅ Utilisateurs supprimés : ${userCount.count}`);

  console.log('🎉 Base nettoyée.');
}

cleanAll()
  .catch((e) => {
    console.error('❌ Erreur :', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });