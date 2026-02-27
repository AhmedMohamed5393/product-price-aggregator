import { Injectable } from '@nestjs/common';
import { Prisma, Log } from '@prisma/client';
import { PageOptionsDto } from 'src/shared/pagination/pageOption.dto';
import { PageMetaDto } from 'src/shared/pagination/page-meta.dto';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class LoggingService {
  constructor(private readonly prisma: PrismaService) {}

  async createLog(log: Partial<Log>): Promise<Log> {
    return this.prisma.log.create({
      data: {
        title: log.title ?? '',
        action: log.action ?? '',
        entity: log.entity ?? '',
      },
    });
  }

  async findAll(pageOptionsDto: PageOptionsDto) {
    const take = pageOptionsDto.take ?? 10;
    const page = pageOptionsDto.page ?? 1;
    const skip = (page - 1) * take;

    const where: Prisma.LogWhereInput = pageOptionsDto.search
      ? {
          OR: [
            { title: { contains: pageOptionsDto.search, mode: 'insensitive' } },
            { action: { contains: pageOptionsDto.search, mode: 'insensitive' } },
            { entity: { contains: pageOptionsDto.search, mode: 'insensitive' } },
          ],
        }
      : {};

    const [logs, total] = await this.prisma.$transaction([
      this.prisma.log.findMany({
        take,
        skip,
        where,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.log.count({ where }),
    ]);

    const pageMetaDto = new PageMetaDto({
      itemsPerPage: logs.length,
      total,
      pageOptionsDto,
    });

    return { meta: pageMetaDto, logs };
  }
}
