export type UserRole = 'admin' | 'nurse' | 'caretaker' | 'doctor' | 'family';

export type NavPage =
  | 'dashboard'
  | 'residents'
  | 'medicines'
  | 'prescriptions'
  | 'schedule'
  | 'notifications'
  | 'tracking'
  | 'doctors'
  | 'emergency'
  | 'reports'
  | 'family'
  | 'settings';

export interface AppUser {
  id: number;
  uid: string;
  email: string;
  fullName: string;
  role: UserRole;
  phone: string | null;
  active: boolean;
  createdAt?: string;
}

export interface Doctor {
  id: number;
  userId: number | null;
  name: string;
  specialization: string;
  contactNumber: string;
  email: string;
  hospitalAffiliation: string | null;
  avatarUrl: string | null;
  active: boolean;
  createdAt: string;
}

export interface Resident {
  id: number;
  residentCode: string;
  fullName: string;
  dateOfBirth: string;
  gender: string;
  roomNumber: string;
  contactNumber: string | null;
  medicalHistory: string | null;
  allergies: string | null;
  dietaryNotes: string | null;
  bloodGroup: string | null;
  emergencyNotes: string | null;
  assignedDoctorId: number | null;
  assignedDoctorName?: string | null;
  photoUrl: string | null;
  active: boolean;
  createdAt: string;
}

export interface EmergencyContact {
  id: number;
  residentId: number;
  residentName?: string;
  residentRoom?: string;
  residentAllergies?: string | null;
  residentMedicalHistory?: string | null;
  residentEmergencyNotes?: string | null;
  name: string;
  relationship: string;
  phone: string;
  alternatePhone: string | null;
  email: string | null;
  isPrimary: boolean;
  notes: string | null;
}

export interface Medicine {
  id: number;
  name: string;
  category: string;
  description: string | null;
  dosageForm: string;
  strength: string | null;
  stockQuantity: number;
  lowStockThreshold: number;
  unit: string;
  expiryDate: string;
  batchNumber: string;
  supplierName: string | null;
  supplierContact: string | null;
  storageInstructions: string | null;
  active: boolean;
}

export interface Prescription {
  id: number;
  residentId: number;
  residentName?: string;
  doctorId: number;
  doctorName?: string;
  medicineId: number | null;
  medicineName: string;
  dosage: string;
  frequency: string;
  startDate: string;
  endDate: string | null;
  specialInstructions: string | null;
  status: 'pending' | 'approved' | 'rejected' | 'completed';
  approvedByName: string | null;
  approvedAt: string | null;
  documentName: string | null;
  documentMimeType: string | null;
  hasDocument?: boolean;
  createdAt: string;
}

export interface ScheduleItem {
  id: number;
  residentId: number;
  residentName?: string;
  residentRoom?: string;
  residentAllergies?: string | null;
  medicineId: number | null;
  prescriptionId: number | null;
  medicineName: string;
  dosage: string;
  slot: 'morning' | 'afternoon' | 'evening' | 'night';
  scheduledTime: string;
  daysOfWeek: string;
  instructions: string | null;
  active: boolean;
  todayLog?: MedicationLog | null;
}

export interface MedicationLog {
  id: number;
  scheduleId: number | null;
  residentId: number;
  residentName?: string;
  medicineId: number | null;
  medicineName: string;
  dosage: string;
  scheduledDate: string;
  slot: string;
  status: 'administered' | 'missed' | 'delayed' | 'held';
  administeredAt: string;
  staffName: string;
  reason: string | null;
  notes: string | null;
}

export interface NotificationItem {
  id: number;
  type: 'reminder' | 'missed' | 'low_stock' | 'expiry' | 'emergency' | 'prescription';
  severity: 'info' | 'warning' | 'critical';
  title: string;
  message: string;
  residentId: number | null;
  medicineId: number | null;
  targetRole: string;
  isRead: boolean;
  createdAt: string;
}

export interface FamilyMemberLink {
  id: number;
  residentId: number;
  residentName?: string;
  residentRoom?: string;
  name: string;
  relationship: string;
  email: string;
  phone: string | null;
  accessLevel: string;
  active: boolean;
}

export interface Consultation {
  id: number;
  doctorId: number;
  doctorName?: string;
  residentId: number;
  residentName?: string;
  consultationDate: string;
  summary: string;
  diagnosis: string | null;
  recommendations: string | null;
  followUpDate: string | null;
}

export interface AiIdentification {
  id: number;
  medicineNameCandidate: string;
  confidence: string;
  details: string;
  warnings: string | null;
  imprintNotes: string | null;
  verifiedStatus: 'pending_review' | 'verified' | 'rejected';
  verifiedByName: string | null;
  verifiedAt: string | null;
  uploadedByName: string | null;
  createdAt: string;
}

export interface DashboardSummary {
  stats: {
    totalResidents: number;
    totalMedicines: number;
    todayScheduled: number;
    completedToday: number;
    missedToday: number;
    delayedToday: number;
    heldToday: number;
    pendingToday: number;
    lowStockCount: number;
    expiringSoonCount: number;
    expiredCount: number;
    unreadNotifications: number;
    pendingPrescriptions: number;
  };
  adherenceSeries: Array<{
    date: string;
    label: string;
    administered: number;
    missed: number;
    delayed: number;
    held: number;
  }>;
  slotDistribution: Array<{
    slot: string;
    count: number;
  }>;
  recentLogs: MedicationLog[];
  urgentAlerts: NotificationItem[];
}
