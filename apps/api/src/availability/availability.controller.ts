import { Controller, Get, Query } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service.js';
import { overlapWhere } from '../common/rules.js';

@Controller('availability')
export class AvailabilityController {
  constructor(private prisma: PrismaService) {}

  @Get()
  async getAvailability(
    @Query('date') date: string,
    @Query('time') time: string,
    @Query('partySize') partySizeStr: string,
    @Query('durationMins') durationStr?: string,
  ) {
    const partySize = Number(partySizeStr || '1');
    const [hh, mm] = (time || '00:00').split(':').map(Number);
    const day = new Date(date);
    const start = new Date(day);
    start.setHours(hh, mm, 0, 0);
    const duration = Math.min(Math.max(Number(durationStr || 60), 30), 180);
    const end = new Date(start.getTime() + duration * 60 * 1000);

    // Robust single-query: tables with no CONFIRMED reservation overlapping the window
    const available = await this.prisma.table.findMany({
      where: {
        capacity: { gte: partySize },
        NOT: {
          reservations: {
            some: {
              status: { not: 'CANCELLED' },
              ...overlapWhere(start, end),
            },
          },
        },
      },
      orderBy: { capacity: 'asc' },
    });

    return { startAt: start, endAt: end, available };
  }
}
