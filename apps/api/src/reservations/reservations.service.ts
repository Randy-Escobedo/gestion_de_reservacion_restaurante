import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service.js';
import { CreateReservationDto } from './dto/create-reservation.dto.js';
import { UpdateReservationDto } from './dto/update-reservation.dto.js';
import { businessWindowFor, isWithinBusinessHours, overlapWhere } from '../common/rules.js';
import { WsGateway } from '../ws.gateway.js';

@Injectable()
export class ReservationsService {
  constructor(private prisma: PrismaService, private ws: WsGateway) {}

  async create(dto: CreateReservationDto) {
    const startAt = new Date(dto.startAt);
    const endAt = new Date(dto.endAt);
    if (!(startAt < endAt)) throw new BadRequestException('Rango horario inválido');
    const durationMins = Math.round((endAt.getTime() - startAt.getTime()) / 60000);
    if (durationMins > 180) throw new BadRequestException('La duración máxima es 180 minutos');
    if (!isWithinBusinessHours(dto.startAt, dto.endAt)) {
      const w = businessWindowFor(dto.startAt);
      const startHM = dto.startAt.split('T')[1]?.slice(0,5);
      const endHM = dto.endAt.split('T')[1]?.slice(0,5);
      throw new BadRequestException(`Fuera de horario laboral (${startHM}-${endHM} fuera de ${w.start}-${w.end})`);
    }

    const table = await this.prisma.table.findUnique({ where: { id: dto.tableId } });
    if (!table) throw new NotFoundException('Mesa no existe');
    if (dto.partySize > table.capacity) throw new BadRequestException('Capacidad insuficiente');

    try {
      const result = await this.prisma.$transaction(async (tx) => {
        // Lock the table row to avoid concurrent overlapping inserts
        await tx.$executeRaw`SELECT id FROM "Table" WHERE id = ${dto.tableId} FOR UPDATE`;
        const customer = await tx.customer.upsert({
          where: { email: dto.customerEmail },
          update: { name: dto.customerName, phone: dto.customerPhone },
          create: { email: dto.customerEmail, name: dto.customerName, phone: dto.customerPhone },
        });

        const overlapping = await tx.reservation.findFirst({
          where: {
            tableId: dto.tableId,
            ...overlapWhere(startAt, endAt),
            status: { not: 'CANCELLED' },
          },
        });
        if (overlapping) throw new BadRequestException('Mesa ocupada en ese horario');

        return tx.reservation.create({
          data: {
            tableId: dto.tableId,
            customerId: customer.id,
            startAt,
            endAt,
            partySize: dto.partySize,
            notes: dto.notes,
          },
        });
      });
      this.ws.server.emit('reservation:new', { id: result.id, startAt: result.startAt });
      return result;
    } catch (e: any) {
      if (e instanceof BadRequestException) throw e;
      throw new BadRequestException(e?.message || 'Conflicto de reserva');
    }
  }

  findAll(date?: string) {
    if (date) {
      // Interpret the provided date in local time (TZ set in container)
      const start = new Date(`${date}T00:00:00`);
      const end = new Date(`${date}T23:59:59.999`);
      return this.prisma.reservation.findMany({
        where: { startAt: { gte: start, lte: end } },
        orderBy: { startAt: 'asc' },
        include: { table: true, customer: true },
      });
    }
    return this.prisma.reservation.findMany({ orderBy: { startAt: 'asc' }, include: { table: true, customer: true } });
  }

  async findOne(id: string) {
    const r = await this.prisma.reservation.findUnique({ where: { id }, include: { table: true, customer: true } });
    if (!r) throw new NotFoundException('Reserva no encontrada');
    return r;
  }

  async update(id: string, dto: UpdateReservationDto) {
    const current = await this.findOne(id);
    const startAt = dto.startAt ? new Date(dto.startAt) : current.startAt;
    const endAt = dto.endAt ? new Date(dto.endAt) : current.endAt;
    const tableId = dto.tableId ?? current.tableId;
    const partySize = dto.partySize ?? current.partySize;

    const table = await this.prisma.table.findUnique({ where: { id: tableId } });
    if (!table) throw new NotFoundException('Mesa no existe');
    if (partySize > table.capacity) throw new BadRequestException('Capacidad insuficiente');
    if (!isWithinBusinessHours(dto.startAt ?? startAt.toISOString(), dto.endAt ?? endAt.toISOString())) {
      const w = businessWindowFor((dto.startAt ?? startAt.toISOString()));
      const sHM = (dto.startAt ?? startAt.toISOString()).split('T')[1]?.slice(0,5);
      const eHM = (dto.endAt ?? endAt.toISOString()).split('T')[1]?.slice(0,5);
      throw new BadRequestException(`Fuera de horario laboral (${sHM}-${eHM} fuera de ${w.start}-${w.end})`);
    }
    const durationMins = Math.round((endAt.getTime() - startAt.getTime()) / 60000);
    if (durationMins > 180) throw new BadRequestException('La duración máxima es 180 minutos');

    return this.prisma.$transaction(async (tx) => {
      // Lock the table row to avoid concurrent overlapping updates
      await tx.$executeRaw`SELECT id FROM "Table" WHERE id = ${tableId} FOR UPDATE`;
      if (dto.customerEmail || dto.customerName || dto.customerPhone) {
        await tx.customer.update({
          where: { id: current.customerId },
          data: {
            email: dto.customerEmail ?? current.customer.email,
            name: dto.customerName ?? current.customer.name,
            phone: dto.customerPhone ?? current.customer.phone ?? undefined,
          },
        });
      }

      const overlapping = await tx.reservation.findFirst({
        where: {
          id: { not: id },
          tableId,
          ...overlapWhere(startAt, endAt),
          status: { not: 'CANCELLED' },
        },
      });
      if (overlapping) throw new BadRequestException('Mesa ocupada en ese horario');

      const updated = await tx.reservation.update({
        where: { id },
        data: { tableId, startAt, endAt, partySize, notes: dto.notes ?? current.notes ?? undefined },
      });
      this.ws.server.emit('reservation:update', { id: updated.id, startAt: updated.startAt });
      return updated;
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    const res = await this.prisma.reservation.update({ where: { id }, data: { status: 'CANCELLED' } });
    this.ws.server.emit('reservation:cancel', { id });
    return res;
  }

  async complete(id: string) {
    const curr = await this.findOne(id);
    const now = new Date();
    // Marcar completada y acortar endAt al momento para liberar mesa inmediatamente
    const res = await this.prisma.reservation.update({ where: { id }, data: { status: 'COMPLETED', endAt: now } });
    this.ws.server.emit('reservation:complete', { id: res.id });
    return res;
  }
}
