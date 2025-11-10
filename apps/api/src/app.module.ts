import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaService } from './common/prisma.service.js';
import { TablesModule } from './tables/tables.module.js';
import { CustomersModule } from './customers/customers.module.js';
import { ReservationsModule } from './reservations/reservations.module.js';
import { AvailabilityModule } from './availability/availability.module.js';
import { WsGateway } from './ws.gateway.js';
import { HealthController } from './health.controller.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TablesModule,
    CustomersModule,
    ReservationsModule,
    AvailabilityModule,
  ],
  providers: [PrismaService, WsGateway],
  controllers: [HealthController],
})
export class AppModule {}
