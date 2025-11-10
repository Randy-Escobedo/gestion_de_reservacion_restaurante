import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, PrismaClient } from '@prisma/client';
import { PrismaService } from '../common/prisma.service.js';
import { CreateCustomerDto } from './dto/create-customer.dto.js';
import { UpdateCustomerDto } from './dto/update-customer.dto.js';

@Injectable()
export class CustomersService {
  constructor(private prisma: PrismaService) {}

  create(dto: CreateCustomerDto) {
    return this.prisma.customer.create({ data: dto });
  }

  findAll(query?: string) {
    const where: Prisma.CustomerWhereInput = query
      ? {
          OR: [
            { name: { contains: query, mode: 'insensitive' as Prisma.QueryMode } },
            { email: { contains: query, mode: 'insensitive' as Prisma.QueryMode } },
          ],
        }
      : {};
    return this.prisma.customer.findMany({ where, orderBy: { name: 'asc' } });
  }

  async findOne(id: string) {
    const c = await this.prisma.customer.findUnique({ where: { id } });
    if (!c) throw new NotFoundException('Cliente no encontrado');
    return c;
  }

  async update(id: string, dto: UpdateCustomerDto) {
    await this.findOne(id);
    return this.prisma.customer.update({ where: { id }, data: dto });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.customer.delete({ where: { id } });
  }

  history(id: string) {
    return this.prisma.reservation.findMany({ where: { customerId: id }, orderBy: { startAt: 'desc' } });
  }
}
