import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

function daysFromNow(days: number): Date {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(19, 0, 0, 0);
  return date;
}

async function main() {
  const adminPasswordHash = await bcrypt.hash('admin123', 10);
  const userPasswordHash = await bcrypt.hash('user123', 10);

  await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      name: 'Admin User',
      email: 'admin@example.com',
      passwordHash: adminPasswordHash,
      role: 'ADMIN',
    },
  });

  await prisma.user.upsert({
    where: { email: 'user@example.com' },
    update: {},
    create: {
      name: 'Demo User',
      email: 'user@example.com',
      passwordHash: userPasswordHash,
      role: 'USER',
    },
  });

  const events = [
    {
      eventCode: 'EVT-CONC-01',
      name: 'Indie Night Live',
      venue: 'Music Academy Auditorium, Chennai',
      category: 'concert',
      dateTime: daysFromNow(10),
      ticketPrice: 750,
      seatsAvailable: 120,
    },
    {
      eventCode: 'EVT-CONF-02',
      name: 'Full-Stack Craft Summit',
      venue: 'Chennai Trade Centre',
      category: 'conference',
      dateTime: daysFromNow(18),
      ticketPrice: 1500,
      seatsAvailable: 80,
    },
    {
      eventCode: 'EVT-SPRT-03',
      name: 'City Championship Football Cup',
      venue: 'Nehru Stadium',
      category: 'sports',
      dateTime: daysFromNow(25),
      ticketPrice: 500,
      seatsAvailable: 250,
    },
    {
      eventCode: 'EVT-THTR-04',
      name: 'Midnight Stage Drama',
      venue: 'Museum Theatre',
      category: 'theatre',
      dateTime: daysFromNow(32),
      ticketPrice: 600,
      seatsAvailable: 60,
    },
    {
      eventCode: 'EVT-CONC-05',
      name: 'Acoustic Unplugged Evening',
      venue: 'Phoenix Courtyard',
      category: 'concert',
      dateTime: daysFromNow(40),
      ticketPrice: 900,
      seatsAvailable: 45,
    },
    {
      eventCode: 'EVT-CONF-06',
      name: 'AI Systems Workshop (Sold Out)',
      venue: 'IIT Research Park',
      category: 'conference',
      dateTime: daysFromNow(14),
      ticketPrice: 1200,
      seatsAvailable: 0,
    },
    {
      eventCode: 'EVT-SPRT-99',
      name: 'Winter Marathon Expo',
      venue: 'Island Grounds',
      category: 'sports',
      dateTime: daysFromNow(-7),
      ticketPrice: 300,
      seatsAvailable: 50,
    },
  ];

  for (const event of events) {
    await prisma.event.upsert({
      where: { eventCode: event.eventCode },
      update: {},
      create: event,
    });
  }

  console.log('Database seeded successfully.');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
