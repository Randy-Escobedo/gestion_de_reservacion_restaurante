import { Module } from '@nestjs/common';
import { ReservationsService } from './reservations.service.js';
import { ReservationsController } from './reservations.controller.js';
import { PrismaService } from '../common/prisma.service.js';
import { WsGateway } from '../ws.gateway.js';

@Module({
  controllers: [ReservationsController],
  providers: [ReservationsService, PrismaService, WsGateway],
  exports: [ReservationsService],
})
export class ReservationsModule {}
