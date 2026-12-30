import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

// 1. Users (Firebase Auth synced — never store passwords)
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  fullName: text('full_name').notNull(),
  role: text('role').notNull().default('nurse'), // admin | nurse | caretaker | doctor | family
  phone: text('phone'),
  active: boolean('active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 2. Doctors
export const doctors = pgTable('doctors', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  name: text('name').notNull(),
  specialization: text('specialization').notNull(),
  contactNumber: text('contact_number').notNull(),
  email: text('email').notNull(),
  hospitalAffiliation: text('hospital_affiliation'),
  avatarUrl: text('avatar_url'),
  active: boolean('active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 3. Residents
export const residents = pgTable('residents', {
  id: serial('id').primaryKey(),
  residentCode: text('resident_code').notNull().unique(),
  fullName: text('full_name').notNull(),
  dateOfBirth: text('date_of_birth').notNull(),
  gender: text('gender').notNull(),
  roomNumber: text('room_number').notNull(),
  contactNumber: text('contact_number'),
  medicalHistory: text('medical_history'),
  allergies: text('allergies'),
  dietaryNotes: text('dietary_notes'),
  bloodGroup: text('blood_group'),
  emergencyNotes: text('emergency_notes'),
  assignedDoctorId: integer('assigned_doctor_id').references(() => doctors.id, {
    onDelete: 'set null',
  }),
  photoUrl: text('photo_url'),
  active: boolean('active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 4. Emergency Contacts
export const emergencyContacts = pgTable('emergency_contacts', {
  id: serial('id').primaryKey(),
  residentId: integer('resident_id')
    .references(() => residents.id, { onDelete: 'cascade' })
    .notNull(),
  name: text('name').notNull(),
  relationship: text('relationship').notNull(),
  phone: text('phone').notNull(),
  alternatePhone: text('alternate_phone'),
  email: text('email'),
  isPrimary: boolean('is_primary').notNull().default(false),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 5. Medicines Inventory
export const medicines = pgTable('medicines', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  category: text('category').notNull(),
  description: text('description'),
  dosageForm: text('dosage_form').notNull().default('Tablet'),
  strength: text('strength'),
  stockQuantity: integer('stock_quantity').notNull().default(0),
  lowStockThreshold: integer('low_stock_threshold').notNull().default(20),
  unit: text('unit').notNull().default('units'),
  expiryDate: text('expiry_date').notNull(), // YYYY-MM-DD
  batchNumber: text('batch_number').notNull(),
  supplierName: text('supplier_name'),
  supplierContact: text('supplier_contact'),
  storageInstructions: text('storage_instructions'),
  active: boolean('active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 6. Prescriptions
export const prescriptions = pgTable('prescriptions', {
  id: serial('id').primaryKey(),
  residentId: integer('resident_id')
    .references(() => residents.id, { onDelete: 'cascade' })
    .notNull(),
  doctorId: integer('doctor_id')
    .references(() => doctors.id, { onDelete: 'restrict' })
    .notNull(),
  medicineId: integer('medicine_id').references(() => medicines.id, {
    onDelete: 'set null',
  }),
  medicineName: text('medicine_name').notNull(),
  dosage: text('dosage').notNull(),
  frequency: text('frequency').notNull(),
  startDate: text('start_date').notNull(),
  endDate: text('end_date'),
  specialInstructions: text('special_instructions'),
  status: text('status').notNull().default('pending'), // pending | approved | rejected | completed
  approvedByUserId: integer('approved_by_user_id').references(() => users.id, {
    onDelete: 'set null',
  }),
  approvedByName: text('approved_by_name'),
  approvedAt: timestamp('approved_at'),
  documentName: text('document_name'),
  documentMimeType: text('document_mime_type'),
  documentData: text('document_data'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 7. Schedules
export const schedules = pgTable('schedules', {
  id: serial('id').primaryKey(),
  residentId: integer('resident_id')
    .references(() => residents.id, { onDelete: 'cascade' })
    .notNull(),
  medicineId: integer('medicine_id').references(() => medicines.id, {
    onDelete: 'set null',
  }),
  prescriptionId: integer('prescription_id').references(() => prescriptions.id, {
    onDelete: 'set null',
  }),
  medicineName: text('medicine_name').notNull(),
  dosage: text('dosage').notNull(),
  slot: text('slot').notNull(), // morning | afternoon | evening | night
  scheduledTime: text('scheduled_time').notNull(), // HH:MM
  daysOfWeek: text('days_of_week').notNull().default('daily'),
  instructions: text('instructions'),
  active: boolean('active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 8. Medication Logs (prevents duplicate administration per schedule per day)
export const medicationLogs = pgTable(
  'medication_logs',
  {
    id: serial('id').primaryKey(),
    scheduleId: integer('schedule_id').references(() => schedules.id, {
      onDelete: 'set null',
    }),
    residentId: integer('resident_id')
      .references(() => residents.id, { onDelete: 'cascade' })
      .notNull(),
    medicineId: integer('medicine_id').references(() => medicines.id, {
      onDelete: 'set null',
    }),
    medicineName: text('medicine_name').notNull(),
    dosage: text('dosage').notNull(),
    scheduledDate: text('scheduled_date').notNull(), // YYYY-MM-DD
    slot: text('slot').notNull(), // morning | afternoon | evening | night
    status: text('status').notNull(), // administered | missed | delayed | held
    administeredAt: timestamp('administered_at').defaultNow().notNull(),
    staffUserId: integer('staff_user_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    staffName: text('staff_name').notNull(),
    reason: text('reason'),
    notes: text('notes'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('unique_schedule_date_log').on(table.scheduleId, table.scheduledDate),
  ],
);

// 9. Notifications
export const notifications = pgTable('notifications', {
  id: serial('id').primaryKey(),
  type: text('type').notNull(), // reminder | missed | low_stock | expiry | emergency | prescription
  severity: text('severity').notNull().default('info'), // info | warning | critical
  title: text('title').notNull(),
  message: text('message').notNull(),
  residentId: integer('resident_id').references(() => residents.id, {
    onDelete: 'set null',
  }),
  medicineId: integer('medicine_id').references(() => medicines.id, {
    onDelete: 'set null',
  }),
  targetRole: text('target_role').notNull().default('all'),
  dedupKey: text('dedup_key'),
  isRead: boolean('is_read').notNull().default(false),
  createdByUserId: integer('created_by_user_id').references(() => users.id, {
    onDelete: 'set null',
  }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 10. Family Members
export const familyMembers = pgTable('family_members', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  residentId: integer('resident_id')
    .references(() => residents.id, { onDelete: 'cascade' })
    .notNull(),
  name: text('name').notNull(),
  relationship: text('relationship').notNull(),
  email: text('email').notNull(),
  phone: text('phone'),
  accessLevel: text('access_level').notNull().default('view_updates'), // view_updates | view_reports | full_family
  active: boolean('active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 11. Doctor Consultation History
export const consultations = pgTable('consultations', {
  id: serial('id').primaryKey(),
  doctorId: integer('doctor_id')
    .references(() => doctors.id, { onDelete: 'cascade' })
    .notNull(),
  residentId: integer('resident_id')
    .references(() => residents.id, { onDelete: 'cascade' })
    .notNull(),
  consultationDate: text('consultation_date').notNull(),
  summary: text('summary').notNull(),
  diagnosis: text('diagnosis'),
  recommendations: text('recommendations'),
  followUpDate: text('follow_up_date'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 12. AI Medicine Identifications (requires human verification)
export const aiIdentifications = pgTable('ai_identifications', {
  id: serial('id').primaryKey(),
  medicineNameCandidate: text('medicine_name_candidate').notNull(),
  confidence: text('confidence').notNull(),
  details: text('details').notNull(),
  warnings: text('warnings'),
  imprintNotes: text('imprint_notes'),
  verifiedStatus: text('verified_status').notNull().default('pending_review'), // pending_review | verified | rejected
  verifiedByName: text('verified_by_name'),
  verifiedAt: timestamp('verified_at'),
  uploadedByUserId: integer('uploaded_by_user_id').references(() => users.id, {
    onDelete: 'set null',
  }),
  uploadedByName: text('uploaded_by_name'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Drizzle Relations
export const residentsRelations = relations(residents, ({ one, many }) => ({
  assignedDoctor: one(doctors, {
    fields: [residents.assignedDoctorId],
    references: [doctors.id],
  }),
  emergencyContacts: many(emergencyContacts),
  prescriptions: many(prescriptions),
  schedules: many(schedules),
  medicationLogs: many(medicationLogs),
  familyMembers: many(familyMembers),
  consultations: many(consultations),
}));

export const doctorsRelations = relations(doctors, ({ many }) => ({
  residents: many(residents),
  prescriptions: many(prescriptions),
  consultations: many(consultations),
}));
