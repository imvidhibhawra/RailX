import { PrismaClient, Prisma } from '@prisma/client';

const prisma = new PrismaClient();

interface AuditLogParams {
  userId: string | null;
  action: string;
  metadata?: Record<string, unknown>;
  ip?: string;
  userAgent?: string;
}

/**
 * Create an audit log entry for sensitive actions.
 */
export async function createAuditLog(params: AuditLogParams): Promise<void> {
  const { userId, action, metadata, ip, userAgent } = params;
  try {
    await prisma.auditLog.create({
      data: {
        userId,
        action,
        metadata: metadata ? (metadata as Prisma.InputJsonValue) : Prisma.JsonNull,
        ip: ip || null,
        userAgent: userAgent || null,
      },
    });
  } catch (err) {
    // Audit logging should never crash the main request
    console.error('[AuditLog] Failed to create audit log:', err);
  }
}

export default createAuditLog;
