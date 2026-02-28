import { Prisma, Product } from "@prisma/client";
import { NormalizedProduct } from "../interfaces";
import { Injectable } from "@nestjs/common";
import { PrismaService } from "prisma";
import { OrderEnum } from "@shared/enums";

interface UpdateOneInputInterface {
  where: Prisma.ProductWhereUniqueInput;
  data: Prisma.ProductUpdateInput;
}

@Injectable()
export class ProductsRepository {
    constructor(protected readonly prisma: PrismaService) {}

    findAll(
        where: Prisma.ProductWhereInput,
        order: OrderEnum,
        page: number,
        limit: number,
    ): Promise<[Product[], number]> {
        return this.prisma.$transaction([
            this.prisma.product.findMany({
                where,
                orderBy: { updatedAt: order },
                skip: (page - 1) * limit,
                take: limit,
            }),
            this.prisma.product.count({ where }),
        ]);
    }

    findUniqueWithItsPriceHistory(id: string) {
        return this.prisma.product.findUnique({
            where: { id },
            include: {
                priceHistory: {
                    orderBy: { changedAt: OrderEnum.DESC },
                    take: 100,
                },
            },
        });
    }

    findExistingProductsByNormalizedProducts(normalizedProducts: NormalizedProduct[]) {
        const where: Prisma.ProductWhereInput = {
            OR: normalizedProducts.map((np) => ({
                provider: np.provider,
                externalId: np.externalId,
            })),
        };

        return this.prisma.product.findMany({ where });
    }

    createMany(data: Prisma.ProductCreateManyInput[], skipDuplicates = false) {
        return this.prisma.product.createMany({ data, skipDuplicates });
    }

    updateMany(args: Prisma.ProductUpdateManyArgs) {
        return this.prisma.product.updateMany(args);
    }

    updateOne(args: UpdateOneInputInterface) {
        return this.prisma.product.update(args);
    }

    transaction<T>(callback: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
        return this.prisma.$transaction(callback);
    }
}
