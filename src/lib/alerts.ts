import { eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { medicines, notifications } from '../db/schema.ts';

export async function runSmartInventoryAlerts(): Promise<{ createdCount: number }> {
  const activeMeds = await db.select().from(medicines).where(eq(medicines.active, true));
  const existingAlerts = await db.select({ dedupKey: notifications.dedupKey }).from(notifications);
  const existingKeys = new Set(existingAlerts.map((a) => a.dedupKey).filter(Boolean));

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let createdCount = 0;

  for (const med of activeMeds) {
    const expiry = new Date(`${med.expiryDate}T00:00:00`);
    const daysLeft = Math.ceil((expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

    if (daysLeft < 0) {
      const key = `expiry-${med.batchNumber}-${med.expiryDate}`;
      if (!existingKeys.has(key)) {
        await db.insert(notifications).values({
          type: 'expiry',
          severity: 'critical',
          title: `Expired Medicine: ${med.name}`,
          message: `Batch ${med.batchNumber} expired ${Math.abs(daysLeft)} day(s) ago (${med.expiryDate}). Remove from active shelf.`,
          medicineId: med.id,
          targetRole: 'all',
          dedupKey: key,
        });
        createdCount++;
      }
    } else if (daysLeft <= 30) {
      const key = `expiring-${med.batchNumber}-${med.expiryDate}`;
      if (!existingKeys.has(key)) {
        await db.insert(notifications).values({
          type: 'expiry',
          severity: 'warning',
          title: `Expiring Soon: ${med.name}`,
          message: `Batch ${med.batchNumber} expires in ${daysLeft} day(s) (${med.expiryDate}). Schedule replenishment.`,
          medicineId: med.id,
          targetRole: 'all',
          dedupKey: key,
        });
        createdCount++;
      }
    }

    if (med.stockQuantity <= med.lowStockThreshold) {
      const key = `lowstock-${med.id}-${med.batchNumber}-${med.stockQuantity}`;
      if (!existingKeys.has(key)) {
        await db.insert(notifications).values({
          type: 'low_stock',
          severity: med.stockQuantity <= 10 ? 'critical' : 'warning',
          title: `Low Stock: ${med.name}`,
          message: `Current quantity is ${med.stockQuantity} ${med.unit} (threshold: ${med.lowStockThreshold} ${med.unit}).`,
          medicineId: med.id,
          targetRole: 'all',
          dedupKey: key,
        });
        createdCount++;
      }
    }
  }

  return { createdCount };
}
