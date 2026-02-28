import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { OrderEnum } from "@shared/enums";
import { PrismaService } from "prisma";

@Injectable()
export class ProductPriceHistoryRepository {
  constructor(private readonly prisma: PrismaService) {}

  findPriceHistoryChangesByDate(threshold: Date) {
    return this.prisma.productHistory.findMany({
      where: { changedAt: { gte: threshold } },
      orderBy: { changedAt: OrderEnum.DESC },
      include: { product: true },
      take: 500,
    })
  }

  createMany(data: Prisma.ProductHistoryCreateManyInput[], skipDuplicates = false) {
    return this.prisma.productHistory.createMany({ data, skipDuplicates });
  }
}
