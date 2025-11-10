import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service.js';
import { CreateTableDto } from './dto/create-table.dto.js';
import { UpdateTableDto } from './dto/update-table.dto.js';

@Injectable()
export class TablesService {
  constructor(private prisma: PrismaService) {}

  create(dto: CreateTableDto) {
    return this.prisma.table.create({ data: dto });
  }

  findAll() {
    return this.prisma.table.findMany({ orderBy: { number: 'asc' } });
  }

  async findOne(id: string) {
    const t = await this.prisma.table.findUnique({ where: { id } });
    if (!t) throw new NotFoundException('Mesa no encontrada');
    return t;
  }

  async update(id: string, dto: UpdateTableDto) {
    await this.findOne(id);
    return this.prisma.table.update({ where: { id }, data: dto });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.table.delete({ where: { id } });
  }
}

