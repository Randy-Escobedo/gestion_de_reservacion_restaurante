import { Module } from '@nestjs/common';
import { AvailabilityController } from './availability.controller.js';
import { PrismaService } from '../common/prisma.service.js';

@Module({
  controllers: [AvailabilityController],
  providers: [PrismaService],
})
export class AvailabilityModule {}

