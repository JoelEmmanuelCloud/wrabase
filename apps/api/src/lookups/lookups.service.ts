import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaClient } from "@wrabase/db";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";
import { getRequestContext } from "../common/request-context";
import { CreateLookupEntryDto, UpdateLookupEntryDto } from "./dto/lookup-entry.dto";

interface LookupRecord {
  id: string;
  tenantId: string;
  name: string;
  active: boolean;
}

interface LookupDelegate {
  findMany(args: { orderBy: { name: "asc" } }): Promise<LookupRecord[]>;
  findUnique(args: { where: { id: string } }): Promise<LookupRecord | null>;
  create(args: { data: { tenantId: string; name: string; active: boolean } }): Promise<LookupRecord>;
  update(args: { where: { id: string }; data: UpdateLookupEntryDto }): Promise<LookupRecord>;
}

const LOOKUP_DELEGATES = {
  "consignment-types": "consignmentType",
  "transport-modes": "transportMode",
  "hazmat-classes": "hazmatClass",
  "oog-types": "oogType",
  "cargo-types": "cargoType",
  "travel-types": "travelType",
  "license-types": "licenseType",
} as const;

export type LookupType = keyof typeof LOOKUP_DELEGATES;

export function isLookupType(value: string): value is LookupType {
  return value in LOOKUP_DELEGATES;
}

@Injectable()
export class LookupsService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  list(type: LookupType) {
    return this.tenantPrisma.run((tx) => this.delegate(tx, type).findMany({ orderBy: { name: "asc" } }));
  }

  create(type: LookupType, dto: CreateLookupEntryDto) {
    const { tenantId } = getRequestContext();
    return this.tenantPrisma.run((tx) =>
      this.delegate(tx, type).create({ data: { tenantId, name: dto.name, active: dto.active ?? true } }),
    );
  }

  async update(type: LookupType, id: string, dto: UpdateLookupEntryDto) {
    return this.tenantPrisma.run(async (tx) => {
      const delegate = this.delegate(tx, type);
      const existing = await delegate.findUnique({ where: { id } });
      if (!existing) {
        throw new NotFoundException("Lookup entry not found");
      }
      return delegate.update({ where: { id }, data: dto });
    });
  }

  private delegate(tx: PrismaClient, type: LookupType): LookupDelegate {
    return tx[LOOKUP_DELEGATES[type]] as unknown as LookupDelegate;
  }
}
