import { PrismaClient } from '@prisma/client';

if (process.env.AGENT_COMPANY_RESET_CONFIRM !== 'DELETE_ACCOUNT') {
  console.error('Refusing to reset. Run: AGENT_COMPANY_RESET_CONFIRM=DELETE_ACCOUNT npm run auth:reset');
  console.error('This deletes the saved Agent Company account only. Company data stays.');
  process.exit(1);
}

const prisma = new PrismaClient();
try {
  const result = await prisma.account.deleteMany();
  console.log(`Deleted ${result.count} account(s). Open /login to create a new account.`);
} finally {
  await prisma.$disconnect();
}
