import { Injectable } from '@nestjs/common';
import { AuditLog } from '../../database/models/audit-log.model';
import { AuditAction } from '../domain.constants';

export interface AuditContext {
  actorId?: string | null;
  actorRole?: string | null;
  ip?: string | null;
  userAgent?: string | null;
}

@Injectable()
export class AuditService {
  async log(
    action: AuditAction,
    context: AuditContext,
    entity?: { type: string; id: string | null } | null,
    details?: Record<string, unknown> | null,
  ): Promise<void> {
    await AuditLog.create({
      actorId: context.actorId ?? null,
      actorRole: context.actorRole ?? null,
      action,
      entityType: entity?.type ?? null,
      entityId: entity?.id ?? null,
      details: details ?? null,
      ip: context.ip ?? null,
      userAgent: context.userAgent ?? null,
    });
  }
}