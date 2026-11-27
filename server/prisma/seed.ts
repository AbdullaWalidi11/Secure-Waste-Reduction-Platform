import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
import crypto from 'crypto';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // Clean existing records (optional for fresh start)
  await prisma.reward.deleteMany();
  await prisma.ecoAction.deleteMany();
  await prisma.voucherCode.deleteMany();
  await prisma.user.deleteMany();

  // Hash passwords using bcrypt with 12 salt rounds
  const adminPasswordHash = await bcrypt.hash('AdminPass123!', 12);
  const userPasswordHash = await bcrypt.hash('UserPass123!', 12);

  // 1. Create Admin
  const admin = await prisma.user.create({
    data: {
      username: 'admin',
      email: 'admin@yesiladim.local',
      passwordHash: adminPasswordHash,
      role: 'ADMIN',
      points: 0,
    },
  });

  // 2. Create Regular Demo User
  const demoUser = await prisma.user.create({
    data: {
      username: 'ecowarrior',
      email: 'eco@yesiladim.local',
      passwordHash: userPasswordHash,
      role: 'USER',
      points: 250,
    },
  });

  // 3. Create Sample Single-Use Cryptographic Voucher Codes
  const voucherData = [
    {
      code: `ECO-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
      actionType: 'SMART_BIN_RECYCLE',
      pointsValue: 150,
    },
    {
      code: `ECO-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
      actionType: 'HAZMAT_DISPOSAL',
      pointsValue: 200,
    },
    {
      code: `ECO-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
      actionType: 'TREE_PLANTING_EVENT',
      pointsValue: 250,
    },
  ];

  for (const v of voucherData) {
    await prisma.voucherCode.create({ data: v });
  }

  console.log('Seeding finished successfully.');
  console.log(`Admin User created: username: 'admin', password: 'AdminPass123!'`);
  console.log(`Demo User created: username: 'ecowarrior', password: 'UserPass123!'`);
  console.log(`Generated Vouchers:`, voucherData.map(v => `${v.code} (${v.pointsValue} pts)`));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });