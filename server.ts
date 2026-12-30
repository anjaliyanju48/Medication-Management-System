import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { and, asc, desc, eq, gte, isNotNull, lte, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from './src/db/index.ts';
import {
  aiIdentifications,
  consultations,
  doctors,
  emergencyContacts,
  familyMembers,
  medicationLogs,
  medicines,
  notifications,
  prescriptions,
  residents,
  schedules,
  users,
} from './src/db/schema.ts';
import { requireAuth, requireRoles, type AuthRequest, type UserRole } from './src/middleware/auth.ts';
import { seedInitialDataIfEmpty } from './src/db/seed.ts';
import { runSmartInventoryAlerts } from './src/lib/alerts.ts';
import { ai } from './src/lib/gemini.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '10mb' }));

function todayDateStr(): string {
  return new Date().toISOString().slice(0, 10);
}

function handleDbError(res: express.Response, err: unknown, fallback = 'Database operation failed.') {
  console.error(fallback, err);
  res.status(500).json({ error: fallback });
}

function parseId(raw: string): number | null {
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : null;
}

// Track lazy one-time auto-seed per process to avoid unnecessary count checks on every call
let autoSeedAttempted = false;

// --- Health Check (no DB probe) ---
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

// --- Current User / Auth Sync & Profile ---
app.get('/api/me', requireAuth, async (req: AuthRequest, res) => {
  try {
    if (!autoSeedAttempted) {
      autoSeedAttempted = true;
      await seedInitialDataIfEmpty(req.dbUser!.email).catch((e) => {
        autoSeedAttempted = false;
        console.error('Auto-seed skipped/failed:', e);
      });
    }
    res.json({ user: req.dbUser });
  } catch (err) {
    handleDbError(res, err, 'Failed to load profile.');
  }
});

app.put('/api/me', requireAuth, async (req: AuthRequest, res) => {
  const schema = z.object({
    fullName: z.string().min(2).max(120),
    phone: z.string().max(40).optional().nullable(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid profile details.', issues: parsed.error.issues });
    return;
  }
  try {
    const [updated] = await db
      .update(users)
      .set({ fullName: parsed.data.fullName, phone: parsed.data.phone ?? null })
      .where(eq(users.id, req.dbUser!.id))
      .returning();
    res.json({ user: updated });
  } catch (err) {
    handleDbError(res, err, 'Failed to update profile.');
  }
});

// Admin: Manage Users & Roles
app.get('/api/users', requireAuth, requireRoles(['admin']), async (_req, res) => {
  try {
    const rows = await db.select().from(users).orderBy(asc(users.fullName));
    res.json({ users: rows });
  } catch (err) {
    handleDbError(res, err, 'Failed to load staff users.');
  }
});

app.patch('/api/users/:id/role', requireAuth, requireRoles(['admin']), async (req: AuthRequest, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid user ID.' });
    return;
  }
  const schema = z.object({
    role: z.enum(['admin', 'nurse', 'caretaker', 'doctor', 'family']),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid role.' });
    return;
  }
  try {
    const [updated] = await db
      .update(users)
      .set({ role: parsed.data.role as UserRole })
      .where(eq(users.id, id))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    res.json({ user: updated });
  } catch (err) {
    handleDbError(res, err, 'Failed to update user role.');
  }
});

// Admin: Trigger seed explicitly
app.post('/api/admin/seed', requireAuth, requireRoles(['admin']), async (req: AuthRequest, res) => {
  try {
    const result = await seedInitialDataIfEmpty(req.dbUser!.email);
    res.json(result);
  } catch (err) {
    handleDbError(res, err, 'Failed to seed initial demonstration data.');
  }
});

// --- Dashboard Summary ---
app.get('/api/dashboard', requireAuth, async (req: AuthRequest, res) => {
  try {
    if (!autoSeedAttempted) {
      autoSeedAttempted = true;
      await seedInitialDataIfEmpty(req.dbUser!.email).catch((e) => {
        autoSeedAttempted = false;
        console.error('Auto-seed error:', e);
      });
    }

    const today = todayDateStr();
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    const startDate = sevenDaysAgo.toISOString().slice(0, 10);

    const [
      activeResidents,
      activeMedicines,
      activeSchedules,
      todayLogs,
      weekLogs,
      recentLogsRaw,
      allNotifications,
      pendingRx,
      residentList,
    ] = await Promise.all([
      db.select().from(residents).where(eq(residents.active, true)),
      db.select().from(medicines).where(eq(medicines.active, true)),
      db.select().from(schedules).where(eq(schedules.active, true)),
      db.select().from(medicationLogs).where(eq(medicationLogs.scheduledDate, today)),
      db
        .select()
        .from(medicationLogs)
        .where(and(gte(medicationLogs.scheduledDate, startDate), lte(medicationLogs.scheduledDate, today))),
      db
        .select({
          id: medicationLogs.id,
          scheduleId: medicationLogs.scheduleId,
          residentId: medicationLogs.residentId,
          medicineId: medicationLogs.medicineId,
          medicineName: medicationLogs.medicineName,
          dosage: medicationLogs.dosage,
          scheduledDate: medicationLogs.scheduledDate,
          slot: medicationLogs.slot,
          status: medicationLogs.status,
          administeredAt: medicationLogs.administeredAt,
          staffName: medicationLogs.staffName,
          reason: medicationLogs.reason,
          notes: medicationLogs.notes,
        })
        .from(medicationLogs)
        .orderBy(desc(medicationLogs.administeredAt))
        .limit(8),
      db.select().from(notifications).orderBy(desc(notifications.createdAt)).limit(20),
      db.select().from(prescriptions).where(eq(prescriptions.status, 'pending')),
      db.select({ id: residents.id, fullName: residents.fullName }).from(residents),
    ]);

    const residentMap = new Map(residentList.map((r) => [r.id, r.fullName]));

    const now = new Date();
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    let lowStockCount = 0;
    let expiringSoonCount = 0;
    let expiredCount = 0;

    for (const m of activeMedicines) {
      if (m.stockQuantity <= m.lowStockThreshold) lowStockCount++;
      const exp = new Date(`${m.expiryDate}T00:00:00`);
      const daysLeft = Math.ceil((exp.getTime() - midnight.getTime()) / (1000 * 60 * 60 * 24));
      if (daysLeft < 0) expiredCount++;
      else if (daysLeft <= 30) expiringSoonCount++;
    }

    const completedToday = todayLogs.filter((l) => l.status === 'administered').length;
    const missedToday = todayLogs.filter((l) => l.status === 'missed').length;
    const delayedToday = todayLogs.filter((l) => l.status === 'delayed').length;
    const heldToday = todayLogs.filter((l) => l.status === 'held').length;
    const pendingToday = Math.max(0, activeSchedules.length - todayLogs.length);

    // 7-day adherence series
    const dayBuckets = new Map<
      string,
      { administered: number; missed: number; delayed: number; held: number }
    >();
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      dayBuckets.set(d.toISOString().slice(0, 10), {
        administered: 0,
        missed: 0,
        delayed: 0,
        held: 0,
      });
    }

    for (const log of weekLogs) {
      const bucket = dayBuckets.get(log.scheduledDate);
      if (bucket) {
        if (log.status === 'administered') bucket.administered++;
        else if (log.status === 'missed') bucket.missed++;
        else if (log.status === 'delayed') bucket.delayed++;
        else if (log.status === 'held') bucket.held++;
      }
    }

    const adherenceSeries = Array.from(dayBuckets.entries()).map(([date, counts]) => {
      const dObj = new Date(`${date}T12:00:00`);
      const label = dObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      return { date, label, ...counts };
    });

    const slotCounts: Record<string, number> = {
      Morning: 0,
      Afternoon: 0,
      Evening: 0,
      Night: 0,
    };
    for (const s of activeSchedules) {
      if (s.slot === 'morning') slotCounts.Morning++;
      else if (s.slot === 'afternoon') slotCounts.Afternoon++;
      else if (s.slot === 'evening') slotCounts.Evening++;
      else if (s.slot === 'night') slotCounts.Night++;
    }

    const slotDistribution = Object.entries(slotCounts).map(([slot, count]) => ({ slot, count }));

    res.json({
      stats: {
        totalResidents: activeResidents.length,
        totalMedicines: activeMedicines.length,
        todayScheduled: activeSchedules.length,
        completedToday,
        missedToday,
        delayedToday,
        heldToday,
        pendingToday,
        lowStockCount,
        expiringSoonCount,
        expiredCount,
        unreadNotifications: allNotifications.filter((n) => !n.isRead).length,
        pendingPrescriptions: pendingRx.length,
      },
      adherenceSeries,
      slotDistribution,
      recentLogs: recentLogsRaw.map((l) => ({
        ...l,
        residentName: residentMap.get(l.residentId) ?? 'Resident',
      })),
      urgentAlerts: allNotifications.filter((n) => !n.isRead).slice(0, 6),
    });
  } catch (err) {
    handleDbError(res, err, 'Failed to load dashboard overview.');
  }
});

// --- Doctors CRUD ---
app.get('/api/doctors', requireAuth, async (_req, res) => {
  try {
    const rows = await db.select().from(doctors).orderBy(asc(doctors.name));
    res.json({ doctors: rows });
  } catch (err) {
    handleDbError(res, err, 'Failed to fetch doctors.');
  }
});

const doctorSchema = z.object({
  name: z.string().min(2).max(120),
  specialization: z.string().min(2).max(120),
  contactNumber: z.string().min(5).max(40),
  email: z.string().email(),
  hospitalAffiliation: z.string().max(160).optional().nullable(),
});

app.post('/api/doctors', requireAuth, requireRoles(['admin']), async (req, res) => {
  const parsed = doctorSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid doctor fields.', issues: parsed.error.issues });
    return;
  }
  try {
    const [created] = await db.insert(doctors).values(parsed.data).returning();
    res.status(201).json({ doctor: created });
  } catch (err) {
    handleDbError(res, err, 'Failed to add doctor.');
  }
});

app.put('/api/doctors/:id', requireAuth, requireRoles(['admin']), async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid doctor ID.' });
    return;
  }
  const parsed = doctorSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid doctor fields.' });
    return;
  }
  try {
    const [updated] = await db.update(doctors).set(parsed.data).where(eq(doctors.id, id)).returning();
    if (!updated) {
      res.status(404).json({ error: 'Doctor not found.' });
      return;
    }
    res.json({ doctor: updated });
  } catch (err) {
    handleDbError(res, err, 'Failed to update doctor.');
  }
});

app.delete('/api/doctors/:id', requireAuth, requireRoles(['admin']), async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid doctor ID.' });
    return;
  }
  try {
    const [updated] = await db
      .update(doctors)
      .set({ active: false })
      .where(eq(doctors.id, id))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'Doctor not found.' });
      return;
    }
    res.json({ success: true });
  } catch (err) {
    handleDbError(res, err, 'Failed to deactivate doctor.');
  }
});

// Consultations
app.get('/api/consultations', requireAuth, async (req, res) => {
  try {
    const doctorIdFilter = req.query.doctorId ? parseId(String(req.query.doctorId)) : null;
    const allRows = doctorIdFilter
      ? await db
          .select()
          .from(consultations)
          .where(eq(consultations.doctorId, doctorIdFilter))
          .orderBy(desc(consultations.consultationDate))
      : await db.select().from(consultations).orderBy(desc(consultations.consultationDate));

    const [docs, resList] = await Promise.all([
      db.select({ id: doctors.id, name: doctors.name }).from(doctors),
      db.select({ id: residents.id, fullName: residents.fullName }).from(residents),
    ]);
    const docMap = new Map(docs.map((d) => [d.id, d.name]));
    const resMap = new Map(resList.map((r) => [r.id, r.fullName]));

    res.json({
      consultations: allRows.map((c) => ({
        ...c,
        doctorName: docMap.get(c.doctorId) ?? 'Doctor',
        residentName: resMap.get(c.residentId) ?? 'Resident',
      })),
    });
  } catch (err) {
    handleDbError(res, err, 'Failed to load consultations.');
  }
});

app.post('/api/consultations', requireAuth, requireRoles(['admin', 'doctor', 'nurse']), async (req, res) => {
  const schema = z.object({
    doctorId: z.coerce.number().int().positive(),
    residentId: z.coerce.number().int().positive(),
    consultationDate: z.string().min(8),
    summary: z.string().min(4),
    diagnosis: z.string().optional().nullable(),
    recommendations: z.string().optional().nullable(),
    followUpDate: z.string().optional().nullable(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid consultation details.' });
    return;
  }
  try {
    const [created] = await db.insert(consultations).values(parsed.data).returning();
    res.status(201).json({ consultation: created });
  } catch (err) {
    handleDbError(res, err, 'Failed to save consultation.');
  }
});

// --- Residents CRUD ---
app.get('/api/residents', requireAuth, async (req: AuthRequest, res) => {
  try {
    const [allResidents, allDoctors] = await Promise.all([
      db.select().from(residents).orderBy(asc(residents.fullName)),
      db.select({ id: doctors.id, name: doctors.name }).from(doctors),
    ]);
    const docMap = new Map(allDoctors.map((d) => [d.id, d.name]));
    const includeInactive = req.query.includeInactive === 'true';

    let rows = includeInactive ? allResidents : allResidents.filter((r) => r.active);
    if (req.dbUser?.role === 'family') {
      const links = await db
        .select()
        .from(familyMembers)
        .where(and(eq(familyMembers.email, req.dbUser.email), eq(familyMembers.active, true)));
      const allowedIds = new Set(links.map((l) => l.residentId));
      rows = rows.filter((r) => allowedIds.has(r.id));
    }

    res.json({
      residents: rows.map((r) => ({
        ...r,
        assignedDoctorName: r.assignedDoctorId ? (docMap.get(r.assignedDoctorId) ?? null) : null,
      })),
    });
  } catch (err) {
    handleDbError(res, err, 'Failed to fetch residents.');
  }
});

app.get('/api/residents/:id', requireAuth, async (req: AuthRequest, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid resident ID.' });
    return;
  }
  try {
    if (req.dbUser?.role === 'family') {
      const link = await db
        .select()
        .from(familyMembers)
        .where(and(eq(familyMembers.email, req.dbUser.email), eq(familyMembers.residentId, id), eq(familyMembers.active, true)))
        .limit(1);
      if (link.length === 0) {
        res.status(403).json({ error: 'You are not authorized to view this resident.' });
        return;
      }
    }
    const [resident] = await db.select().from(residents).where(eq(residents.id, id)).limit(1);
    if (!resident) {
      res.status(404).json({ error: 'Resident not found.' });
      return;
    }
    const [contacts, rxList, schedList, logs, docRow] = await Promise.all([
      db.select().from(emergencyContacts).where(eq(emergencyContacts.residentId, id)),
      db.select().from(prescriptions).where(eq(prescriptions.residentId, id)).orderBy(desc(prescriptions.createdAt)),
      db.select().from(schedules).where(and(eq(schedules.residentId, id), eq(schedules.active, true))),
      db
        .select()
        .from(medicationLogs)
        .where(eq(medicationLogs.residentId, id))
        .orderBy(desc(medicationLogs.administeredAt))
        .limit(50),
      resident.assignedDoctorId
        ? db.select().from(doctors).where(eq(doctors.id, resident.assignedDoctorId)).limit(1)
        : Promise.resolve([]),
    ]);

    res.json({
      resident: {
        ...resident,
        assignedDoctorName: docRow[0]?.name ?? null,
      },
      emergencyContacts: contacts,
      prescriptions: rxList.map((p) => ({ ...p, documentData: undefined, hasDocument: Boolean(p.documentData) })),
      schedules: schedList,
      medicationLogs: logs,
    });
  } catch (err) {
    handleDbError(res, err, 'Failed to fetch resident profile.');
  }
});

const residentSchema = z.object({
  residentCode: z.string().min(2).max(30),
  fullName: z.string().min(2).max(120),
  dateOfBirth: z.string().min(8).max(20),
  gender: z.string().min(1).max(20),
  roomNumber: z.string().min(1).max(20),
  contactNumber: z.string().max(40).optional().nullable(),
  medicalHistory: z.string().max(2000).optional().nullable(),
  allergies: z.string().max(500).optional().nullable(),
  dietaryNotes: z.string().max(500).optional().nullable(),
  bloodGroup: z.string().max(10).optional().nullable(),
  emergencyNotes: z.string().max(500).optional().nullable(),
  assignedDoctorId: z.coerce.number().int().positive().optional().nullable(),
  emergencyContactName: z.string().max(120).optional(),
  emergencyContactRelation: z.string().max(60).optional(),
  emergencyContactPhone: z.string().max(40).optional(),
});

app.post('/api/residents', requireAuth, requireRoles(['admin', 'nurse', 'doctor']), async (req, res) => {
  const parsed = residentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid resident details.', issues: parsed.error.issues });
    return;
  }
  try {
    const {
      emergencyContactName,
      emergencyContactRelation,
      emergencyContactPhone,
      ...residentData
    } = parsed.data;
    const [created] = await db.insert(residents).values(residentData).returning();
    if (emergencyContactName && emergencyContactPhone) {
      await db.insert(emergencyContacts).values({
        residentId: created.id,
        name: emergencyContactName,
        relationship: emergencyContactRelation || 'Family',
        phone: emergencyContactPhone,
        isPrimary: true,
      });
    }
    res.status(201).json({ resident: created });
  } catch (err: unknown) {
    const pgCode = (err as { code?: string; cause?: { code?: string } })?.code ||
      (err as { cause?: { code?: string } })?.cause?.code;
    if (pgCode === '23505') {
      res.status(409).json({ error: 'Resident ID code already exists.' });
      return;
    }
    handleDbError(res, err, 'Failed to add resident.');
  }
});

app.put('/api/residents/:id', requireAuth, requireRoles(['admin', 'nurse', 'doctor']), async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid resident ID.' });
    return;
  }
  const parsed = residentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid resident details.' });
    return;
  }
  try {
    const {
      emergencyContactName: _ecn,
      emergencyContactRelation: _ecr,
      emergencyContactPhone: _ecp,
      ...residentData
    } = parsed.data;
    const [updated] = await db
      .update(residents)
      .set({ ...residentData, updatedAt: new Date() })
      .where(eq(residents.id, id))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'Resident not found.' });
      return;
    }
    res.json({ resident: updated });
  } catch (err) {
    handleDbError(res, err, 'Failed to update resident.');
  }
});

app.delete('/api/residents/:id', requireAuth, requireRoles(['admin']), async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid resident ID.' });
    return;
  }
  try {
    const [updated] = await db
      .update(residents)
      .set({ active: false, updatedAt: new Date() })
      .where(eq(residents.id, id))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'Resident not found.' });
      return;
    }
    res.json({ success: true });
  } catch (err) {
    handleDbError(res, err, 'Failed to deactivate resident.');
  }
});

// --- Medicines Inventory CRUD ---
app.get('/api/medicines', requireAuth, async (req, res) => {
  try {
    const includeInactive = req.query.includeInactive === 'true';
    const rows = includeInactive
      ? await db.select().from(medicines).orderBy(asc(medicines.name))
      : await db.select().from(medicines).where(eq(medicines.active, true)).orderBy(asc(medicines.name));
    res.json({ medicines: rows });
  } catch (err) {
    handleDbError(res, err, 'Failed to fetch medicines.');
  }
});

const medicineSchema = z.object({
  name: z.string().min(2).max(120),
  category: z.string().min(2).max(80),
  description: z.string().max(1000).optional().nullable(),
  dosageForm: z.string().min(1).max(40).default('Tablet'),
  strength: z.string().max(40).optional().nullable(),
  stockQuantity: z.coerce.number().int().min(0),
  lowStockThreshold: z.coerce.number().int().min(1).default(20),
  unit: z.string().min(1).max(30).default('tablets'),
  expiryDate: z.string().min(8).max(20),
  batchNumber: z.string().min(2).max(60),
  supplierName: z.string().max(120).optional().nullable(),
  supplierContact: z.string().max(80).optional().nullable(),
  storageInstructions: z.string().max(400).optional().nullable(),
});

app.post('/api/medicines', requireAuth, requireRoles(['admin', 'nurse', 'doctor']), async (req, res) => {
  const parsed = medicineSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid medicine details.', issues: parsed.error.issues });
    return;
  }
  try {
    const [created] = await db.insert(medicines).values(parsed.data).returning();
    await runSmartInventoryAlerts().catch(() => {});
    res.status(201).json({ medicine: created });
  } catch (err) {
    handleDbError(res, err, 'Failed to add medicine.');
  }
});

app.put('/api/medicines/:id', requireAuth, requireRoles(['admin', 'nurse', 'doctor']), async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid medicine ID.' });
    return;
  }
  const parsed = medicineSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid medicine details.' });
    return;
  }
  try {
    const [updated] = await db
      .update(medicines)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(medicines.id, id))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'Medicine not found.' });
      return;
    }
    await runSmartInventoryAlerts().catch(() => {});
    res.json({ medicine: updated });
  } catch (err) {
    handleDbError(res, err, 'Failed to update medicine.');
  }
});

app.delete('/api/medicines/:id', requireAuth, requireRoles(['admin']), async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid medicine ID.' });
    return;
  }
  try {
    const [updated] = await db
      .update(medicines)
      .set({ active: false, updatedAt: new Date() })
      .where(eq(medicines.id, id))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'Medicine not found.' });
      return;
    }
    res.json({ success: true });
  } catch (err) {
    handleDbError(res, err, 'Failed to deactivate medicine.');
  }
});

// --- Prescriptions CRUD + Document Upload/Download + Approval ---
app.get('/api/prescriptions', requireAuth, async (req: AuthRequest, res) => {
  try {
    const [rxRows, resRows, docRows] = await Promise.all([
      db
        .select({
          id: prescriptions.id,
          residentId: prescriptions.residentId,
          doctorId: prescriptions.doctorId,
          medicineId: prescriptions.medicineId,
          medicineName: prescriptions.medicineName,
          dosage: prescriptions.dosage,
          frequency: prescriptions.frequency,
          startDate: prescriptions.startDate,
          endDate: prescriptions.endDate,
          specialInstructions: prescriptions.specialInstructions,
          status: prescriptions.status,
          approvedByName: prescriptions.approvedByName,
          approvedAt: prescriptions.approvedAt,
          documentName: prescriptions.documentName,
          documentMimeType: prescriptions.documentMimeType,
          hasDocument: sql<boolean>`${prescriptions.documentData} IS NOT NULL`,
          createdAt: prescriptions.createdAt,
        })
        .from(prescriptions)
        .orderBy(desc(prescriptions.createdAt)),
      db.select({ id: residents.id, fullName: residents.fullName }).from(residents),
      db.select({ id: doctors.id, name: doctors.name }).from(doctors),
    ]);

    const resMap = new Map(resRows.map((r) => [r.id, r.fullName]));
    const docMap = new Map(docRows.map((d) => [d.id, d.name]));

    let filtered = rxRows;
    if (req.dbUser?.role === 'family') {
      const links = await db
        .select()
        .from(familyMembers)
        .where(and(eq(familyMembers.email, req.dbUser.email), eq(familyMembers.active, true)));
      const allowed = new Set(links.map((l) => l.residentId));
      filtered = rxRows.filter((p) => allowed.has(p.residentId));
    }

    res.json({
      prescriptions: filtered.map((p) => ({
        ...p,
        residentName: resMap.get(p.residentId) ?? 'Resident',
        doctorName: docMap.get(p.doctorId) ?? 'Doctor',
      })),
    });
  } catch (err) {
    handleDbError(res, err, 'Failed to fetch prescriptions.');
  }
});

app.get('/api/prescriptions/:id/document', requireAuth, async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid prescription ID.' });
    return;
  }
  try {
    const [row] = await db
      .select({
        documentName: prescriptions.documentName,
        documentMimeType: prescriptions.documentMimeType,
        documentData: prescriptions.documentData,
      })
      .from(prescriptions)
      .where(and(eq(prescriptions.id, id), isNotNull(prescriptions.documentData)))
      .limit(1);
    if (!row || !row.documentData) {
      res.status(404).json({ error: 'Document not found.' });
      return;
    }
    res.json({
      documentName: row.documentName,
      documentMimeType: row.documentMimeType,
      documentData: row.documentData,
    });
  } catch (err) {
    handleDbError(res, err, 'Failed to retrieve document.');
  }
});

const prescriptionSchema = z.object({
  residentId: z.coerce.number().int().positive(),
  doctorId: z.coerce.number().int().positive(),
  medicineId: z.coerce.number().int().positive().optional().nullable(),
  medicineName: z.string().min(2).max(120),
  dosage: z.string().min(1).max(80),
  frequency: z.string().min(2).max(100),
  startDate: z.string().min(8).max(20),
  endDate: z.string().max(20).optional().nullable(),
  specialInstructions: z.string().max(1000).optional().nullable(),
  documentName: z.string().max(200).optional().nullable(),
  documentMimeType: z.string().max(100).optional().nullable(),
  documentData: z.string().max(7_000_000).optional().nullable(),
});

app.post('/api/prescriptions', requireAuth, requireRoles(['admin', 'doctor', 'nurse']), async (req: AuthRequest, res) => {
  const parsed = prescriptionSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid prescription details.', issues: parsed.error.issues });
    return;
  }
  try {
    const autoApprove = req.dbUser?.role === 'doctor';
    const [created] = await db
      .insert(prescriptions)
      .values({
        ...parsed.data,
        status: autoApprove ? 'approved' : 'pending',
        approvedByUserId: autoApprove ? req.dbUser!.id : null,
        approvedByName: autoApprove ? req.dbUser!.fullName : null,
        approvedAt: autoApprove ? new Date() : null,
      })
      .returning();

    if (!autoApprove) {
      await db.insert(notifications).values({
        type: 'prescription',
        severity: 'info',
        title: `New Prescription Pending: ${parsed.data.medicineName}`,
        message: `Added by ${req.dbUser!.fullName} and awaiting authorized medical approval.`,
        residentId: parsed.data.residentId,
        targetRole: 'doctor',
        createdByUserId: req.dbUser!.id,
      });
    }

    res.status(201).json({
      prescription: { ...created, documentData: undefined, hasDocument: Boolean(created.documentData) },
    });
  } catch (err) {
    handleDbError(res, err, 'Failed to create prescription.');
  }
});

app.patch('/api/prescriptions/:id/status', requireAuth, requireRoles(['admin', 'doctor']), async (req: AuthRequest, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid prescription ID.' });
    return;
  }
  const schema = z.object({
    status: z.enum(['approved', 'rejected', 'completed', 'pending']),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid prescription status.' });
    return;
  }
  try {
    const [updated] = await db
      .update(prescriptions)
      .set({
        status: parsed.data.status,
        approvedByUserId: parsed.data.status === 'approved' ? req.dbUser!.id : null,
        approvedByName: parsed.data.status === 'approved' ? req.dbUser!.fullName : null,
        approvedAt: parsed.data.status === 'approved' ? new Date() : null,
        updatedAt: new Date(),
      })
      .where(eq(prescriptions.id, id))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'Prescription not found.' });
      return;
    }
    res.json({
      prescription: { ...updated, documentData: undefined, hasDocument: Boolean(updated.documentData) },
    });
  } catch (err) {
    handleDbError(res, err, 'Failed to update prescription status.');
  }
});

app.delete('/api/prescriptions/:id', requireAuth, requireRoles(['admin', 'doctor']), async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid prescription ID.' });
    return;
  }
  try {
    const deleted = await db.delete(prescriptions).where(eq(prescriptions.id, id)).returning();
    if (deleted.length === 0) {
      res.status(404).json({ error: 'Prescription not found.' });
      return;
    }
    res.json({ success: true });
  } catch (err) {
    handleDbError(res, err, 'Failed to delete prescription.');
  }
});

// --- Medication Schedules ---
app.get('/api/schedules', requireAuth, async (req, res) => {
  try {
    const dateParam = typeof req.query.date === 'string' && req.query.date.length >= 10
      ? req.query.date.slice(0, 10)
      : todayDateStr();

    const [schedRows, resRows, dateLogs] = await Promise.all([
      db.select().from(schedules).where(eq(schedules.active, true)).orderBy(asc(schedules.scheduledTime)),
      db.select({ id: residents.id, fullName: residents.fullName, roomNumber: residents.roomNumber, allergies: residents.allergies }).from(residents),
      db.select().from(medicationLogs).where(eq(medicationLogs.scheduledDate, dateParam)),
    ]);

    const resMap = new Map(resRows.map((r) => [r.id, r]));
    const logBySchedule = new Map(dateLogs.map((l) => [l.scheduleId, l]));

    res.json({
      date: dateParam,
      schedules: schedRows.map((s) => {
        const resInfo = resMap.get(s.residentId);
        return {
          ...s,
          residentName: resInfo?.fullName ?? 'Resident',
          residentRoom: resInfo?.roomNumber ?? '',
          residentAllergies: resInfo?.allergies ?? null,
          todayLog: logBySchedule.get(s.id) ?? null,
        };
      }),
    });
  } catch (err) {
    handleDbError(res, err, 'Failed to fetch medication schedules.');
  }
});

const scheduleSchema = z.object({
  residentId: z.coerce.number().int().positive(),
  medicineId: z.coerce.number().int().positive().optional().nullable(),
  prescriptionId: z.coerce.number().int().positive().optional().nullable(),
  medicineName: z.string().min(2).max(120),
  dosage: z.string().min(1).max(60),
  slot: z.enum(['morning', 'afternoon', 'evening', 'night']),
  scheduledTime: z.string().regex(/^\d{2}:\d{2}$/),
  daysOfWeek: z.string().default('daily'),
  instructions: z.string().max(400).optional().nullable(),
});

app.post('/api/schedules', requireAuth, requireRoles(['admin', 'nurse', 'doctor']), async (req, res) => {
  const parsed = scheduleSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid schedule details.', issues: parsed.error.issues });
    return;
  }
  try {
    const [created] = await db.insert(schedules).values(parsed.data).returning();
    res.status(201).json({ schedule: created });
  } catch (err) {
    handleDbError(res, err, 'Failed to create schedule.');
  }
});

app.delete('/api/schedules/:id', requireAuth, requireRoles(['admin', 'nurse', 'doctor']), async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid schedule ID.' });
    return;
  }
  try {
    await db.update(schedules).set({ active: false }).where(eq(schedules.id, id));
    res.json({ success: true });
  } catch (err) {
    handleDbError(res, err, 'Failed to remove schedule.');
  }
});

// --- Medication Administration Logs ---
app.get('/api/medication-logs', requireAuth, async (req, res) => {
  try {
    const [logs, resRows] = await Promise.all([
      db.select().from(medicationLogs).orderBy(desc(medicationLogs.administeredAt)).limit(200),
      db.select({ id: residents.id, fullName: residents.fullName }).from(residents),
    ]);
    const resMap = new Map(resRows.map((r) => [r.id, r.fullName]));

    res.json({
      logs: logs.map((l) => ({
        ...l,
        residentName: resMap.get(l.residentId) ?? 'Resident',
      })),
    });
  } catch (err) {
    handleDbError(res, err, 'Failed to load medication history.');
  }
});

const logSchema = z.object({
  scheduleId: z.coerce.number().int().positive().optional().nullable(),
  residentId: z.coerce.number().int().positive(),
  medicineId: z.coerce.number().int().positive().optional().nullable(),
  medicineName: z.string().min(1).max(120),
  dosage: z.string().min(1).max(60),
  scheduledDate: z.string().min(8).max(20),
  slot: z.enum(['morning', 'afternoon', 'evening', 'night']),
  status: z.enum(['administered', 'missed', 'delayed', 'held']),
  staffName: z.string().min(2).max(120).optional(),
  reason: z.string().max(400).optional().nullable(),
  notes: z.string().max(1000).optional().nullable(),
});

app.post('/api/medication-logs', requireAuth, requireRoles(['admin', 'nurse', 'caretaker', 'doctor']), async (req: AuthRequest, res) => {
  const parsed = logSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid administration log.', issues: parsed.error.issues });
    return;
  }
  try {
    const staffName = parsed.data.staffName || req.dbUser!.fullName;
    const [created] = await db
      .insert(medicationLogs)
      .values({
        scheduleId: parsed.data.scheduleId ?? null,
        residentId: parsed.data.residentId,
        medicineId: parsed.data.medicineId ?? null,
        medicineName: parsed.data.medicineName,
        dosage: parsed.data.dosage,
        scheduledDate: parsed.data.scheduledDate,
        slot: parsed.data.slot,
        status: parsed.data.status,
        staffUserId: req.dbUser!.id,
        staffName,
        reason: parsed.data.reason ?? null,
        notes: parsed.data.notes ?? null,
        administeredAt: new Date(),
      })
      .returning();

    // Decrement medicine stock safely when administered
    if (parsed.data.status === 'administered' && parsed.data.medicineId) {
      await db
        .update(medicines)
        .set({
          stockQuantity: sql`GREATEST(${medicines.stockQuantity} - 1, 0)`,
          updatedAt: new Date(),
        })
        .where(eq(medicines.id, parsed.data.medicineId));
      await runSmartInventoryAlerts().catch(() => {});
    }

    // Create notification when dose is missed
    if (parsed.data.status === 'missed') {
      const [resRow] = await db
        .select({ fullName: residents.fullName })
        .from(residents)
        .where(eq(residents.id, parsed.data.residentId))
        .limit(1);
      await db.insert(notifications).values({
        type: 'missed',
        severity: 'warning',
        title: `Missed Medication: ${resRow?.fullName ?? 'Resident'}`,
        message: `${parsed.data.medicineName} (${parsed.data.dosage}, ${parsed.data.slot}) marked missed by ${staffName}. ${parsed.data.reason ? `Reason: ${parsed.data.reason}` : ''}`,
        residentId: parsed.data.residentId,
        medicineId: parsed.data.medicineId ?? null,
        targetRole: 'nurse',
        createdByUserId: req.dbUser!.id,
      });
    }

    res.status(201).json({ log: created });
  } catch (err: unknown) {
    const pgCode = (err as { code?: string; cause?: { code?: string } })?.code ||
      (err as { cause?: { code?: string } })?.cause?.code;
    if (pgCode === '23505') {
      res.status(409).json({
        error: 'This scheduled medication has already been recorded for this date. Duplicate administration blocked.',
      });
      return;
    }
    handleDbError(res, err, 'Failed to record medication administration.');
  }
});

// --- Emergency Contacts & Alerts ---
app.get('/api/emergency-contacts', requireAuth, async (_req, res) => {
  try {
    const [contacts, resRows] = await Promise.all([
      db.select().from(emergencyContacts).orderBy(desc(emergencyContacts.isPrimary), asc(emergencyContacts.name)),
      db.select().from(residents).where(eq(residents.active, true)),
    ]);
    const resMap = new Map(resRows.map((r) => [r.id, r]));

    res.json({
      contacts: contacts
        .filter((c) => resMap.has(c.residentId))
        .map((c) => {
          const r = resMap.get(c.residentId)!;
          return {
            ...c,
            residentName: r.fullName,
            residentRoom: r.roomNumber,
            residentAllergies: r.allergies,
            residentMedicalHistory: r.medicalHistory,
            residentEmergencyNotes: r.emergencyNotes,
          };
        }),
    });
  } catch (err) {
    handleDbError(res, err, 'Failed to fetch emergency contacts.');
  }
});

app.post('/api/emergency-contacts', requireAuth, requireRoles(['admin', 'nurse', 'doctor']), async (req, res) => {
  const schema = z.object({
    residentId: z.coerce.number().int().positive(),
    name: z.string().min(2).max(120),
    relationship: z.string().min(2).max(60),
    phone: z.string().min(5).max(40),
    alternatePhone: z.string().max(40).optional().nullable(),
    email: z.string().email().optional().or(z.literal('')).nullable(),
    isPrimary: z.boolean().optional(),
    notes: z.string().max(500).optional().nullable(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid emergency contact details.' });
    return;
  }
  try {
    const [created] = await db
      .insert(emergencyContacts)
      .values({ ...parsed.data, email: parsed.data.email || null })
      .returning();
    res.status(201).json({ contact: created });
  } catch (err) {
    handleDbError(res, err, 'Failed to add emergency contact.');
  }
});

app.delete('/api/emergency-contacts/:id', requireAuth, requireRoles(['admin', 'nurse']), async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid ID.' });
    return;
  }
  try {
    await db.delete(emergencyContacts).where(eq(emergencyContacts.id, id));
    res.json({ success: true });
  } catch (err) {
    handleDbError(res, err, 'Failed to remove emergency contact.');
  }
});

app.post('/api/emergency/alert', requireAuth, requireRoles(['admin', 'nurse', 'caretaker', 'doctor']), async (req: AuthRequest, res) => {
  const schema = z.object({
    residentId: z.coerce.number().int().positive(),
    title: z.string().min(3).max(150),
    message: z.string().min(5).max(600),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please include alert title and details.' });
    return;
  }
  try {
    const [created] = await db
      .insert(notifications)
      .values({
        type: 'emergency',
        severity: 'critical',
        title: parsed.data.title,
        message: `${parsed.data.message} (Triggered by ${req.dbUser!.fullName})`,
        residentId: parsed.data.residentId,
        targetRole: 'all',
        createdByUserId: req.dbUser!.id,
      })
      .returning();
    res.status(201).json({ notification: created });
  } catch (err) {
    handleDbError(res, err, 'Failed to send emergency notification.');
  }
});

// --- Notifications & Smart Expiry Scanner ---
app.get('/api/notifications', requireAuth, async (_req, res) => {
  try {
    const rows = await db
      .select()
      .from(notifications)
      .orderBy(asc(notifications.isRead), desc(notifications.createdAt))
      .limit(100);
    res.json({ notifications: rows });
  } catch (err) {
    handleDbError(res, err, 'Failed to fetch notifications.');
  }
});

app.patch('/api/notifications/:id/read', requireAuth, async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid notification ID.' });
    return;
  }
  try {
    const [updated] = await db
      .update(notifications)
      .set({ isRead: true })
      .where(eq(notifications.id, id))
      .returning();
    res.json({ notification: updated });
  } catch (err) {
    handleDbError(res, err, 'Failed to update notification.');
  }
});

app.post('/api/notifications/mark-all-read', requireAuth, async (_req, res) => {
  try {
    await db.update(notifications).set({ isRead: true }).where(eq(notifications.isRead, false));
    res.json({ success: true });
  } catch (err) {
    handleDbError(res, err, 'Failed to mark notifications read.');
  }
});

app.post('/api/notifications/scan-alerts', requireAuth, async (_req, res) => {
  try {
    const result = await runSmartInventoryAlerts();
    res.json(result);
  } catch (err) {
    handleDbError(res, err, 'Failed to scan inventory alerts.');
  }
});

// --- Reports & Analytics ---
app.get('/api/reports', requireAuth, async (req, res) => {
  try {
    const range = String(req.query.range || 'weekly');
    const daysBack = range === 'daily' ? 0 : range === 'monthly' ? 29 : 6;
    const start = new Date();
    start.setDate(start.getDate() - daysBack);
    const startDate = start.toISOString().slice(0, 10);
    const today = todayDateStr();

    const [logs, meds, resRows] = await Promise.all([
      db
        .select()
        .from(medicationLogs)
        .where(and(gte(medicationLogs.scheduledDate, startDate), lte(medicationLogs.scheduledDate, today)))
        .orderBy(desc(medicationLogs.administeredAt)),
      db.select().from(medicines).where(eq(medicines.active, true)).orderBy(asc(medicines.expiryDate)),
      db.select({ id: residents.id, fullName: residents.fullName, roomNumber: residents.roomNumber }).from(residents),
    ]);

    const resMap = new Map(resRows.map((r) => [r.id, r]));

    const statusBreakdown = {
      administered: logs.filter((l) => l.status === 'administered').length,
      missed: logs.filter((l) => l.status === 'missed').length,
      delayed: logs.filter((l) => l.status === 'delayed').length,
      held: logs.filter((l) => l.status === 'held').length,
    };

    const dailyMap = new Map<string, { administered: number; missed: number; delayed: number; held: number }>();
    for (const l of logs) {
      const curr = dailyMap.get(l.scheduledDate) ?? { administered: 0, missed: 0, delayed: 0, held: 0 };
      if (l.status === 'administered') curr.administered++;
      else if (l.status === 'missed') curr.missed++;
      else if (l.status === 'delayed') curr.delayed++;
      else if (l.status === 'held') curr.held++;
      dailyMap.set(l.scheduledDate, curr);
    }

    const timeline = Array.from(dailyMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, counts]) => ({
        date,
        label: new Date(`${date}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        ...counts,
      }));

    const now = new Date();
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const stockReport = meds.map((m) => {
      const exp = new Date(`${m.expiryDate}T00:00:00`);
      const daysUntilExpiry = Math.ceil((exp.getTime() - midnight.getTime()) / (1000 * 60 * 60 * 24));
      return {
        ...m,
        isLowStock: m.stockQuantity <= m.lowStockThreshold,
        daysUntilExpiry,
        expiryStatus: daysUntilExpiry < 0 ? 'expired' : daysUntilExpiry <= 30 ? 'expiring_soon' : 'ok',
      };
    });

    res.json({
      range,
      startDate,
      endDate: today,
      statusBreakdown,
      timeline,
      logs: logs.map((l) => ({
        ...l,
        residentName: resMap.get(l.residentId)?.fullName ?? 'Resident',
        roomNumber: resMap.get(l.residentId)?.roomNumber ?? '',
      })),
      stockReport,
    });
  } catch (err) {
    handleDbError(res, err, 'Failed to generate report.');
  }
});

// --- Family Member Portal ---
app.get('/api/family-members', requireAuth, requireRoles(['admin', 'nurse', 'doctor']), async (_req, res) => {
  try {
    const [links, resRows] = await Promise.all([
      db.select().from(familyMembers).where(eq(familyMembers.active, true)).orderBy(asc(familyMembers.name)),
      db.select({ id: residents.id, fullName: residents.fullName, roomNumber: residents.roomNumber }).from(residents),
    ]);
    const resMap = new Map(resRows.map((r) => [r.id, r]));
    res.json({
      familyMembers: links.map((l) => ({
        ...l,
        residentName: resMap.get(l.residentId)?.fullName ?? 'Resident',
        residentRoom: resMap.get(l.residentId)?.roomNumber ?? '',
      })),
    });
  } catch (err) {
    handleDbError(res, err, 'Failed to fetch family links.');
  }
});

app.post('/api/family-members', requireAuth, requireRoles(['admin', 'nurse']), async (req, res) => {
  const schema = z.object({
    residentId: z.coerce.number().int().positive(),
    name: z.string().min(2).max(120),
    relationship: z.string().min(2).max(60),
    email: z.string().email(),
    phone: z.string().max(40).optional().nullable(),
    accessLevel: z.enum(['view_updates', 'view_reports', 'full_family']).default('view_updates'),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid family member details.' });
    return;
  }
  try {
    const [created] = await db.insert(familyMembers).values(parsed.data).returning();
    res.status(201).json({ familyMember: created });
  } catch (err) {
    handleDbError(res, err, 'Failed to link family member.');
  }
});

app.delete('/api/family-members/:id', requireAuth, requireRoles(['admin', 'nurse']), async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid ID.' });
    return;
  }
  try {
    await db.update(familyMembers).set({ active: false }).where(eq(familyMembers.id, id));
    res.json({ success: true });
  } catch (err) {
    handleDbError(res, err, 'Failed to remove family member.');
  }
});

app.get('/api/family-portal', requireAuth, async (req: AuthRequest, res) => {
  try {
    const isStaff = ['admin', 'nurse', 'doctor'].includes(req.dbUser!.role);
    const links = isStaff
      ? await db.select().from(familyMembers).where(eq(familyMembers.active, true))
      : await db
          .select()
          .from(familyMembers)
          .where(and(eq(familyMembers.email, req.dbUser!.email), eq(familyMembers.active, true)));

    const residentIds = Array.from(new Set(links.map((l) => l.residentId)));
    if (residentIds.length === 0) {
      res.json({ linkedResidents: [] });
      return;
    }

    const [allRes, allLogs, allSched, allDocs] = await Promise.all([
      db.select().from(residents).where(eq(residents.active, true)),
      db.select().from(medicationLogs).orderBy(desc(medicationLogs.administeredAt)).limit(200),
      db.select().from(schedules).where(eq(schedules.active, true)),
      db.select({ id: doctors.id, name: doctors.name, specialization: doctors.specialization, contactNumber: doctors.contactNumber }).from(doctors),
    ]);

    const docMap = new Map(allDocs.map((d) => [d.id, d]));
    const linkedResidents = allRes
      .filter((r) => residentIds.includes(r.id))
      .map((r) => {
        const rLogs = allLogs.filter((l) => l.residentId === r.id).slice(0, 12);
        const administeredCount = rLogs.filter((l) => l.status === 'administered').length;
        const adherenceRate = rLogs.length > 0 ? Math.round((administeredCount / rLogs.length) * 100) : 100;
        return {
          resident: {
            id: r.id,
            residentCode: r.residentCode,
            fullName: r.fullName,
            roomNumber: r.roomNumber,
            allergies: r.allergies,
            dietaryNotes: r.dietaryNotes,
            photoUrl: r.photoUrl,
            doctor: r.assignedDoctorId ? docMap.get(r.assignedDoctorId) ?? null : null,
          },
          adherenceRate,
          upcomingSchedules: allSched.filter((s) => s.residentId === r.id),
          recentUpdates: rLogs,
        };
      });

    res.json({ linkedResidents });
  } catch (err) {
    handleDbError(res, err, 'Failed to load family portal updates.');
  }
});

// --- AI Medicine Identification (Gemini Server-Side Interactions API) ---
app.get('/api/ai/identifications', requireAuth, async (_req, res) => {
  try {
    const rows = await db
      .select()
      .from(aiIdentifications)
      .orderBy(desc(aiIdentifications.createdAt))
      .limit(20);
    res.json({ identifications: rows });
  } catch (err) {
    handleDbError(res, err, 'Failed to load identification history.');
  }
});

app.post(
  '/api/ai/identify-medicine',
  requireAuth,
  requireRoles(['admin', 'nurse', 'doctor']),
  async (req: AuthRequest, res) => {
    const schema = z.object({
      imageBase64: z.string().min(20),
      mimeType: z.string().regex(/^image\/(png|jpeg|jpg|webp)$/),
      notes: z.string().max(400).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please upload a valid PNG, JPEG, or WebP medicine image.' });
      return;
    }

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          'You are a clinical pharmacy visual assistance tool for licensed nursing home staff. Examine the uploaded photograph of a medicine pill, blister pack, bottle, or inhaler. Provide probable identification candidates based strictly on visible text, imprint codes, color, shape, and packaging. Never claim certainty; emphasize mandatory human pharmacist or physician verification before administering any medication.',
        input: [
          {
            type: 'image',
            mime_type: parsed.data.mimeType,
            data: parsed.data.imageBase64,
          },
          {
            type: 'text',
            text: `Identify this medicine for staff review. ${parsed.data.notes ? `Staff notes: ${parsed.data.notes}` : 'Return structured JSON with likely medicineName, confidence (Low/Moderate/High), visualFeaturesAndDetails, imprintNotes, and safetyWarnings.'}`,
          },
        ],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              medicineName: { type: 'string' },
              confidence: { type: 'string' },
              visualFeaturesAndDetails: { type: 'string' },
              imprintNotes: { type: 'string' },
              safetyWarnings: { type: 'string' },
            },
            required: [
              'medicineName',
              'confidence',
              'visualFeaturesAndDetails',
              'imprintNotes',
              'safetyWarnings',
            ],
          },
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'The identification service returned an empty result. Please try a clearer image.' });
        return;
      }

      const result = JSON.parse(rawText) as {
        medicineName: string;
        confidence: string;
        visualFeaturesAndDetails: string;
        imprintNotes: string;
        safetyWarnings: string;
      };

      const [saved] = await db
        .insert(aiIdentifications)
        .values({
          medicineNameCandidate: result.medicineName,
          confidence: result.confidence,
          details: result.visualFeaturesAndDetails,
          imprintNotes: result.imprintNotes,
          warnings: result.safetyWarnings,
          verifiedStatus: 'pending_review',
          uploadedByUserId: req.dbUser!.id,
          uploadedByName: req.dbUser!.fullName,
        })
        .returning();

      res.status(201).json({ identification: saved });
    } catch (err) {
      console.error('Gemini medicine identification error:', err);
      res.status(502).json({
        error: 'Unable to analyze medicine image right now. Please verify the API key or retry with a clearer photo.',
      });
    }
  },
);

app.patch(
  '/api/ai/identifications/:id/verify',
  requireAuth,
  requireRoles(['admin', 'doctor', 'nurse']),
  async (req: AuthRequest, res) => {
    const id = parseId(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid ID.' });
      return;
    }
    const schema = z.object({
      verifiedStatus: z.enum(['verified', 'rejected']),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid status.' });
      return;
    }
    try {
      const [updated] = await db
        .update(aiIdentifications)
        .set({
          verifiedStatus: parsed.data.verifiedStatus,
          verifiedByName: req.dbUser!.fullName,
          verifiedAt: new Date(),
        })
        .where(eq(aiIdentifications.id, id))
        .returning();
      if (!updated) {
        res.status(404).json({ error: 'Record not found.' });
        return;
      }
      res.json({ identification: updated });
    } catch (err) {
      handleDbError(res, err, 'Failed to update verification status.');
    }
  },
);

// --- Vite dev middleware OR static production serving ---
const port = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`MediCare server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});
