import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // Seed tables 1..10 with varying capacities
  const capacities = [2, 2, 4, 4, 4, 6, 6, 8, 2, 10];
  for (let i = 1; i <= 10; i++) {
    await prisma.table.upsert({
      where: { number: i },
      update: { capacity: capacities[i - 1] },
      create: { number: i, capacity: capacities[i - 1] },
    });
  }

  // Seed a sample customer
  const customer = await prisma.customer.upsert({
    where: { email: 'demo@example.com' },
    update: { name: 'Cliente Demo' },
    create: { name: 'Cliente Demo', email: 'demo@example.com' },
  });

  // Create a sample reservation for today + 2 hours if none exists
  const table = await prisma.table.findFirst({ where: { capacity: { gte: 2 } }, orderBy: { capacity: 'asc' } });
  if (table) {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours() + 2, 0, 0, 0);
    const end = new Date(start.getTime() + 60 * 60000);
    const exists = await prisma.reservation.findFirst({
      where: { tableId: table.id, startAt: { gte: start }, endAt: { lte: end } },
    });
    if (!exists) {
      await prisma.reservation.create({
        data: {
          tableId: table.id,
          customerId: customer.id,
          partySize: 2,
          startAt: start,
          endAt: end,
        },
      });
    }
  }
}

main().finally(async () => {
  await prisma.$disconnect();
});

