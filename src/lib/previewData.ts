// Sample demonstration data used ONLY when viewing the app in signed-out Preview Mode.
// Once signed in with Google, 100% of reads and writes go directly to Cloud SQL PostgreSQL.

function dateOffset(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

const today = dateOffset(0);

const doctors = [
  {
    id: 1,
    userId: null,
    name: 'Dr. Sarah Thompson',
    specialization: 'Geriatric Medicine',
    contactNumber: '+1 (555) 234-8910',
    email: 's.thompson@medicarehome.org',
    hospitalAffiliation: 'St. Luke Senior Health Center',
    avatarUrl: '/src/assets/images/avatar_doctor_default_1798619836021.jpg',
    active: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: 2,
    userId: null,
    name: 'Dr. Rajesh Patel',
    specialization: 'Cardiology',
    contactNumber: '+1 (555) 392-4411',
    email: 'r.patel@medicarehome.org',
    hospitalAffiliation: 'Metro Heart & Vascular Institute',
    avatarUrl: null,
    active: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: 3,
    userId: null,
    name: 'Dr. Maya Lin',
    specialization: 'Endocrinology & Internal Medicine',
    contactNumber: '+1 (555) 488-7720',
    email: 'm.lin@medicarehome.org',
    hospitalAffiliation: 'Oakridge Medical Center',
    avatarUrl: null,
    active: true,
    createdAt: new Date().toISOString(),
  },
];

const residents = [
  {
    id: 1,
    residentCode: 'RES-1001',
    fullName: 'Margaret Holloway',
    dateOfBirth: '1945-04-12',
    gender: 'Female',
    roomNumber: '104-A',
    contactNumber: '+1 (555) 601-1122',
    medicalHistory: 'Hypertension, mild osteoarthritis, seasonal vitamin D deficiency.',
    allergies: 'Penicillin (moderate rash)',
    dietaryNotes: 'Low sodium diet, warm herbal tea in evenings.',
    bloodGroup: 'A+',
    emergencyNotes: 'Prefers calm voice instructions. Uses reading glasses on nightstand.',
    assignedDoctorId: 1,
    assignedDoctorName: 'Dr. Sarah Thompson',
    photoUrl: '/src/assets/images/avatar_resident_portrait_1798619838135.jpg',
    active: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: 2,
    residentCode: 'RES-1002',
    fullName: 'Arthur Pendelton',
    dateOfBirth: '1941-09-23',
    gender: 'Male',
    roomNumber: '108-B',
    contactNumber: '+1 (555) 601-3344',
    medicalHistory: 'Atrial fibrillation, history of mild ischemic stroke (2022), hyperlipidemia.',
    allergies: 'Sulfa drugs',
    dietaryNotes: 'Consistent leafy green intake for anticoagulant stability.',
    bloodGroup: 'O+',
    emergencyNotes: 'High fall risk after evening dose; assist with walker.',
    assignedDoctorId: 2,
    assignedDoctorName: 'Dr. Rajesh Patel',
    photoUrl: null,
    active: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: 3,
    residentCode: 'RES-1003',
    fullName: 'Lakshmi Nair',
    dateOfBirth: '1947-11-05',
    gender: 'Female',
    roomNumber: '202-A',
    contactNumber: '+1 (555) 601-5566',
    medicalHistory: 'Type 2 diabetes mellitus, diabetic neuropathy, mild cataracts.',
    allergies: 'No known drug allergies',
    dietaryNotes: 'Diabetic-friendly balanced meals; monitor fasting glucose every morning.',
    bloodGroup: 'B+',
    emergencyNotes: 'Keep glucose gel readily available in bedside drawer.',
    assignedDoctorId: 3,
    assignedDoctorName: 'Dr. Maya Lin',
    photoUrl: null,
    active: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: 4,
    residentCode: 'RES-1004',
    fullName: 'Harold Mercer',
    dateOfBirth: '1939-02-18',
    gender: 'Male',
    roomNumber: '205-C',
    contactNumber: '+1 (555) 601-7788',
    medicalHistory: 'COPD, benign prostatic hyperplasia, chronic lower back pain.',
    allergies: 'Aspirin (bronchospasm)',
    dietaryNotes: 'Small frequent meals with high hydration.',
    bloodGroup: 'AB-',
    emergencyNotes: 'Keep rescue inhaler within reach at all times.',
    assignedDoctorId: 1,
    assignedDoctorName: 'Dr. Sarah Thompson',
    photoUrl: null,
    active: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: 5,
    residentCode: 'RES-1005',
    fullName: 'Clara Morales',
    dateOfBirth: '1948-07-30',
    gender: 'Female',
    roomNumber: '210-A',
    contactNumber: '+1 (555) 601-9900',
    medicalHistory: 'Hypothyroidism, osteoporosis, mild anxiety.',
    allergies: 'Codeine (severe nausea)',
    dietaryNotes: 'Take thyroid medication 30 minutes before breakfast.',
    bloodGroup: 'A-',
    emergencyNotes: 'Call daughter Elena immediately if BP drops below 95/60.',
    assignedDoctorId: 3,
    assignedDoctorName: 'Dr. Maya Lin',
    photoUrl: null,
    active: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: 6,
    residentCode: 'RES-1006',
    fullName: 'Walter Chen',
    dateOfBirth: '1943-12-09',
    gender: 'Male',
    roomNumber: '112-B',
    contactNumber: '+1 (555) 601-2468',
    medicalHistory: 'Congestive heart failure (stable), chronic kidney stage 2, GERD.',
    allergies: 'Ibuprofen / NSAIDs',
    dietaryNotes: 'Fluid restriction 1.5L daily. Weigh every morning before breakfast.',
    bloodGroup: 'O-',
    emergencyNotes: 'Escalate immediately if sudden ankle swelling or shortness of breath.',
    assignedDoctorId: 2,
    assignedDoctorName: 'Dr. Rajesh Patel',
    photoUrl: null,
    active: true,
    createdAt: new Date().toISOString(),
  },
];

const medicines = [
  { id: 1, name: 'Amlodipine', category: 'Antihypertensive', description: 'Blood pressure control.', dosageForm: 'Tablet', strength: '5 mg', stockQuantity: 120, lowStockThreshold: 30, unit: 'tablets', expiryDate: dateOffset(240), batchNumber: 'AML-2026-81A', supplierName: 'CareLine Pharma Supply', supplierContact: '+1 (800) 555-0142', storageInstructions: 'Room temperature.', active: true },
  { id: 2, name: 'Metformin', category: 'Antidiabetic', description: 'Oral glycemic control.', dosageForm: 'Tablet', strength: '500 mg', stockQuantity: 18, lowStockThreshold: 35, unit: 'tablets', expiryDate: dateOffset(190), batchNumber: 'MET-2026-14C', supplierName: 'NovaMed Distribution', supplierContact: '+1 (800) 555-0188', storageInstructions: 'Below 25°C.', active: true },
  { id: 3, name: 'Atorvastatin', category: 'Cardiovascular', description: 'Reduces LDL cholesterol.', dosageForm: 'Tablet', strength: '20 mg', stockQuantity: 90, lowStockThreshold: 25, unit: 'tablets', expiryDate: dateOffset(18), batchNumber: 'ATV-2025-99F', supplierName: 'CareLine Pharma Supply', supplierContact: '+1 (800) 555-0142', storageInstructions: 'Original blister pack.', active: true },
  { id: 4, name: 'Levothyroxine', category: 'Thyroid Hormone', description: 'Thyroid replacement.', dosageForm: 'Tablet', strength: '50 mcg', stockQuantity: 74, lowStockThreshold: 20, unit: 'tablets', expiryDate: dateOffset(310), batchNumber: 'LEV-2026-04B', supplierName: 'Pacific Health Depot', supplierContact: '+1 (800) 555-0195', storageInstructions: 'Protect from light.', active: true },
  { id: 5, name: 'Furosemide', category: 'Diuretic', description: 'Fluid balance support.', dosageForm: 'Tablet', strength: '40 mg', stockQuantity: 12, lowStockThreshold: 25, unit: 'tablets', expiryDate: dateOffset(14), batchNumber: 'FUR-2025-77K', supplierName: 'NovaMed Distribution', supplierContact: '+1 (800) 555-0188', storageInstructions: 'Store dry.', active: true },
  { id: 6, name: 'Warfarin', category: 'Anticoagulant', description: 'Blood thinner.', dosageForm: 'Tablet', strength: '2.5 mg', stockQuantity: 62, lowStockThreshold: 20, unit: 'tablets', expiryDate: dateOffset(160), batchNumber: 'WRF-2026-52M', supplierName: 'CareLine Pharma Supply', supplierContact: '+1 (800) 555-0142', storageInstructions: 'Locked cabinet.', active: true },
  { id: 7, name: 'Albuterol Inhaler', category: 'Bronchodilator', description: 'Rescue inhaler for COPD.', dosageForm: 'Inhaler', strength: '90 mcg', stockQuantity: 9, lowStockThreshold: 5, unit: 'inhalers', expiryDate: dateOffset(120), batchNumber: 'ALB-2026-22D', supplierName: 'RespiraCare Medical', supplierContact: '+1 (800) 555-0171', storageInstructions: 'Store upright.', active: true },
  { id: 8, name: 'Vitamin D3', category: 'Supplement', description: 'Bone health supplement.', dosageForm: 'Softgel', strength: '1000 IU', stockQuantity: 150, lowStockThreshold: 30, unit: 'softgels', expiryDate: dateOffset(-5), batchNumber: 'VD3-2024-11Z', supplierName: 'VitalSenior Wellness', supplierContact: '+1 (800) 555-0133', storageInstructions: 'Quarantine if expired.', active: true },
];

const emergencyContacts = [
  { id: 1, residentId: 1, residentName: 'Margaret Holloway', residentRoom: '104-A', name: 'David Holloway', relationship: 'Son', phone: '+1 (555) 740-2211', alternatePhone: null, email: 'david.holloway@example.com', isPrimary: true, notes: 'Lives 15 minutes away.' },
  { id: 2, residentId: 2, residentName: 'Arthur Pendelton', residentRoom: '108-B', name: 'Rebecca Grant', relationship: 'Daughter', phone: '+1 (555) 741-8833', alternatePhone: null, email: 'rebecca.grant@example.com', isPrimary: true, notes: 'Healthcare POA.' },
  { id: 3, residentId: 3, residentName: 'Lakshmi Nair', residentRoom: '202-A', name: 'Anand Nair', relationship: 'Son', phone: '+1 (555) 742-6644', alternatePhone: null, email: 'anand.nair@example.com', isPrimary: true, notes: null },
  { id: 4, residentId: 4, residentName: 'Harold Mercer', residentRoom: '205-C', name: 'Thomas Mercer', relationship: 'Brother', phone: '+1 (555) 743-5521', alternatePhone: null, email: 't.mercer@example.com', isPrimary: true, notes: null },
  { id: 5, residentId: 5, residentName: 'Clara Morales', residentRoom: '210-A', name: 'Elena Morales', relationship: 'Daughter', phone: '+1 (555) 744-9012', alternatePhone: null, email: 'elena.morales@example.com', isPrimary: true, notes: null },
  { id: 6, residentId: 6, residentName: 'Walter Chen', residentRoom: '112-B', name: 'Grace Chen', relationship: 'Daughter', phone: '+1 (555) 745-3180', alternatePhone: null, email: 'grace.chen@example.com', isPrimary: true, notes: null },
];

const prescriptions = [
  { id: 1, residentId: 1, residentName: 'Margaret Holloway', doctorId: 1, doctorName: 'Dr. Sarah Thompson', medicineId: 1, medicineName: 'Amlodipine', dosage: '5 mg (1 tablet)', frequency: 'Once daily (Morning)', startDate: dateOffset(-45), endDate: dateOffset(90), specialInstructions: 'Check seated BP prior to administration.', status: 'approved', approvedByName: 'Dr. Sarah Thompson', approvedAt: new Date().toISOString(), documentName: null, documentMimeType: null, hasDocument: false, createdAt: new Date().toISOString() },
  { id: 2, residentId: 2, residentName: 'Arthur Pendelton', doctorId: 2, doctorName: 'Dr. Rajesh Patel', medicineId: 6, medicineName: 'Warfarin', dosage: '2.5 mg (1 tablet)', frequency: 'Once daily (Evening)', startDate: dateOffset(-60), endDate: dateOffset(120), specialInstructions: 'Monitor for bruising or bleeding gums.', status: 'approved', approvedByName: 'Dr. Rajesh Patel', approvedAt: new Date().toISOString(), documentName: null, documentMimeType: null, hasDocument: false, createdAt: new Date().toISOString() },
  { id: 3, residentId: 3, residentName: 'Lakshmi Nair', doctorId: 3, doctorName: 'Dr. Maya Lin', medicineId: 2, medicineName: 'Metformin', dosage: '500 mg (1 tablet)', frequency: 'Twice daily', startDate: dateOffset(-90), endDate: dateOffset(90), specialInstructions: 'Give immediately after breakfast and dinner.', status: 'approved', approvedByName: 'Dr. Maya Lin', approvedAt: new Date().toISOString(), documentName: null, documentMimeType: null, hasDocument: false, createdAt: new Date().toISOString() },
  { id: 4, residentId: 5, residentName: 'Clara Morales', doctorId: 3, doctorName: 'Dr. Maya Lin', medicineId: 4, medicineName: 'Levothyroxine', dosage: '50 mcg (1 tablet)', frequency: 'Once daily (Morning)', startDate: dateOffset(-5), endDate: dateOffset(180), specialInstructions: '30 minutes before breakfast on empty stomach.', status: 'pending', approvedByName: null, approvedAt: null, documentName: null, documentMimeType: null, hasDocument: false, createdAt: new Date().toISOString() },
  { id: 5, residentId: 6, residentName: 'Walter Chen', doctorId: 2, doctorName: 'Dr. Rajesh Patel', medicineId: 5, medicineName: 'Furosemide', dosage: '40 mg (1 tablet)', frequency: 'Once daily (Morning)', startDate: dateOffset(-2), endDate: dateOffset(45), specialInstructions: 'Log daily weight before giving dose.', status: 'pending', approvedByName: null, approvedAt: null, documentName: null, documentMimeType: null, hasDocument: false, createdAt: new Date().toISOString() },
];

const logs = [
  { id: 1, scheduleId: 1, residentId: 1, residentName: 'Margaret Holloway', medicineId: 1, medicineName: 'Amlodipine', dosage: '5 mg', scheduledDate: today, slot: 'morning', status: 'administered', administeredAt: new Date().toISOString(), staffName: 'Nurse Olivia Bennett', reason: null, notes: 'BP 124/78 before dose.' },
  { id: 2, scheduleId: 2, residentId: 3, residentName: 'Lakshmi Nair', medicineId: 2, medicineName: 'Metformin', dosage: '500 mg', scheduledDate: today, slot: 'morning', status: 'administered', administeredAt: new Date().toISOString(), staffName: 'Nurse Priya Menon', reason: null, notes: 'Glucose 112 mg/dL.' },
  { id: 3, scheduleId: 3, residentId: 5, residentName: 'Clara Morales', medicineId: 4, medicineName: 'Levothyroxine', dosage: '50 mcg', scheduledDate: today, slot: 'morning', status: 'delayed', administeredAt: new Date().toISOString(), staffName: 'Caretaker Samuel Ortiz', reason: 'Awaiting lab draw', notes: 'Given 25 minutes later.' },
  { id: 4, scheduleId: 4, residentId: 6, residentName: 'Walter Chen', medicineId: 5, medicineName: 'Furosemide', dosage: '40 mg', scheduledDate: today, slot: 'morning', status: 'administered', administeredAt: new Date().toISOString(), staffName: 'Nurse Olivia Bennett', reason: null, notes: 'Weight stable at 74.2 kg.' },
  { id: 5, scheduleId: 5, residentId: 4, residentName: 'Harold Mercer', medicineId: 7, medicineName: 'Albuterol Inhaler', dosage: '2 puffs', scheduledDate: today, slot: 'morning', status: 'missed', administeredAt: new Date().toISOString(), staffName: 'Caretaker Samuel Ortiz', reason: 'Refused morning inhaler', notes: 'Encouraging retry at midday.' },
  { id: 6, scheduleId: 6, residentId: 2, residentName: 'Arthur Pendelton', medicineId: 6, medicineName: 'Warfarin', dosage: '2.5 mg', scheduledDate: dateOffset(-1), slot: 'evening', status: 'administered', administeredAt: new Date().toISOString(), staffName: 'Nurse Olivia Bennett', reason: null, notes: 'INR stable.' },
];

const schedules = [
  { id: 1, residentId: 1, residentName: 'Margaret Holloway', residentRoom: '104-A', medicineId: 1, prescriptionId: 1, medicineName: 'Amlodipine', dosage: '5 mg', slot: 'morning', scheduledTime: '08:00', daysOfWeek: 'daily', instructions: 'After seated BP check.', active: true, todayLog: logs[0] },
  { id: 2, residentId: 3, residentName: 'Lakshmi Nair', residentRoom: '202-A', medicineId: 2, prescriptionId: 3, medicineName: 'Metformin', dosage: '500 mg', slot: 'morning', scheduledTime: '08:15', daysOfWeek: 'daily', instructions: 'Right after breakfast.', active: true, todayLog: logs[1] },
  { id: 3, residentId: 5, residentName: 'Clara Morales', residentRoom: '210-A', medicineId: 4, prescriptionId: 4, medicineName: 'Levothyroxine', dosage: '50 mcg', slot: 'morning', scheduledTime: '07:15', daysOfWeek: 'daily', instructions: 'Empty stomach before meal.', active: true, todayLog: logs[2] },
  { id: 4, residentId: 6, residentName: 'Walter Chen', residentRoom: '112-B', medicineId: 5, prescriptionId: 5, medicineName: 'Furosemide', dosage: '40 mg', slot: 'morning', scheduledTime: '08:30', daysOfWeek: 'daily', instructions: 'Log daily weight first.', active: true, todayLog: logs[3] },
  { id: 5, residentId: 4, residentName: 'Harold Mercer', residentRoom: '205-C', medicineId: 7, prescriptionId: null, medicineName: 'Albuterol Inhaler', dosage: '2 puffs', slot: 'morning', scheduledTime: '09:00', daysOfWeek: 'daily', instructions: 'Use spacer chamber.', active: true, todayLog: logs[4] },
  { id: 6, residentId: 1, residentName: 'Margaret Holloway', residentRoom: '104-A', medicineId: null, prescriptionId: null, medicineName: 'Calcium Carbonate', dosage: '600 mg', slot: 'afternoon', scheduledTime: '13:00', daysOfWeek: 'daily', instructions: 'With lunch.', active: true, todayLog: null },
  { id: 7, residentId: 2, residentName: 'Arthur Pendelton', residentRoom: '108-B', medicineId: 6, prescriptionId: 2, medicineName: 'Warfarin', dosage: '2.5 mg', slot: 'evening', scheduledTime: '18:00', daysOfWeek: 'daily', instructions: 'Observe for bruising.', active: true, todayLog: null },
  { id: 8, residentId: 3, residentName: 'Lakshmi Nair', residentRoom: '202-A', medicineId: 2, prescriptionId: 3, medicineName: 'Metformin', dosage: '500 mg', slot: 'evening', scheduledTime: '19:00', daysOfWeek: 'daily', instructions: 'Immediately after dinner.', active: true, todayLog: null },
  { id: 9, residentId: 2, residentName: 'Arthur Pendelton', residentRoom: '108-B', medicineId: 3, prescriptionId: null, medicineName: 'Atorvastatin', dosage: '20 mg', slot: 'night', scheduledTime: '21:00', daysOfWeek: 'daily', instructions: 'Bedtime lipid care.', active: true, todayLog: null },
];

const notifications = [
  { id: 1, type: 'expiry', severity: 'critical', title: 'Expired Medicine: Vitamin D3', message: 'Batch VD3-2024-11Z has passed its expiry date. Quarantine immediately.', residentId: null, medicineId: 8, targetRole: 'all', isRead: false, createdAt: new Date().toISOString() },
  { id: 2, type: 'expiry', severity: 'warning', title: 'Expiring Soon: Furosemide', message: 'Batch FUR-2025-77K expires in 14 days. Plan replacement stock.', residentId: null, medicineId: 5, targetRole: 'all', isRead: false, createdAt: new Date().toISOString() },
  { id: 3, type: 'low_stock', severity: 'warning', title: 'Low Stock: Metformin (500 mg)', message: 'Only 18 tablets remaining (minimum threshold: 35).', residentId: null, medicineId: 2, targetRole: 'all', isRead: false, createdAt: new Date().toISOString() },
  { id: 4, type: 'missed', severity: 'warning', title: 'Missed Dose: Harold Mercer', message: 'Morning Albuterol Inhaler (09:00) was marked missed.', residentId: 4, medicineId: 7, targetRole: 'nurse', isRead: false, createdAt: new Date().toISOString() },
  { id: 5, type: 'prescription', severity: 'info', title: '2 Prescriptions Pending Approval', message: 'Levothyroxine and Furosemide await doctor review.', residentId: null, medicineId: null, targetRole: 'doctor', isRead: false, createdAt: new Date().toISOString() },
];

const consultations = [
  { id: 1, doctorId: 1, doctorName: 'Dr. Sarah Thompson', residentId: 1, residentName: 'Margaret Holloway', consultationDate: dateOffset(-14), summary: 'Routine geriatric wellness review.', diagnosis: 'Stable primary hypertension', recommendations: 'Continue Amlodipine 5mg daily.', followUpDate: dateOffset(30) },
  { id: 2, doctorId: 2, doctorName: 'Dr. Rajesh Patel', residentId: 2, residentName: 'Arthur Pendelton', consultationDate: dateOffset(-10), summary: 'Cardiology check and INR assessment.', diagnosis: 'Atrial fibrillation (INR 2.4)', recommendations: 'Maintain Warfarin 2.5mg evening.', followUpDate: dateOffset(20) },
  { id: 3, doctorId: 3, doctorName: 'Dr. Maya Lin', residentId: 3, residentName: 'Lakshmi Nair', consultationDate: dateOffset(-7), summary: 'Quarterly diabetes follow-up.', diagnosis: 'Controlled Type 2 diabetes', recommendations: 'Continue Metformin twice daily.', followUpDate: dateOffset(45) },
];

const adherenceSeries = Array.from({ length: 7 }, (_, i) => {
  const d = new Date();
  d.setDate(d.getDate() - (6 - i));
  return {
    date: d.toISOString().slice(0, 10),
    label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    administered: i === 6 ? 3 : 8 + (i % 3),
    delayed: i === 6 ? 1 : 1,
    held: i % 2 === 0 ? 1 : 0,
    missed: i === 6 ? 1 : i % 3 === 0 ? 1 : 0,
  };
});

export function getPreviewResponse(path: string, method = 'GET'): Response {
  const cleanPath = path.split('?')[0];

  if (method !== 'GET') {
    return new Response(
      JSON.stringify({
        error: 'You are viewing Preview Mode. Please sign in with Google to save changes.',
      }),
      { status: 401, headers: { 'Content-Type': 'application/json' } },
    );
  }

  let body: unknown = {};

  if (cleanPath === '/api/dashboard') {
    body = {
      stats: {
        totalResidents: residents.length,
        totalMedicines: medicines.length,
        todayScheduled: schedules.length,
        completedToday: 3,
        missedToday: 1,
        delayedToday: 1,
        heldToday: 0,
        pendingToday: 4,
        lowStockCount: 2,
        expiringSoonCount: 2,
        expiredCount: 1,
        unreadNotifications: notifications.length,
        pendingPrescriptions: 2,
      },
      adherenceSeries,
      slotDistribution: [
        { slot: 'Morning', count: 5 },
        { slot: 'Afternoon', count: 1 },
        { slot: 'Evening', count: 2 },
        { slot: 'Night', count: 1 },
      ],
      recentLogs: logs,
      urgentAlerts: notifications,
    };
  } else if (cleanPath === '/api/residents') {
    body = { residents };
  } else if (/^\/api\/residents\/\d+$/.test(cleanPath)) {
    const id = Number(cleanPath.split('/').pop());
    const resident = residents.find((r) => r.id === id) ?? residents[0];
    body = {
      resident,
      emergencyContacts: emergencyContacts.filter((c) => c.residentId === resident.id),
      prescriptions: prescriptions.filter((p) => p.residentId === resident.id),
      schedules: schedules.filter((s) => s.residentId === resident.id),
      medicationLogs: logs.filter((l) => l.residentId === resident.id),
    };
  } else if (cleanPath === '/api/medicines') {
    body = { medicines };
  } else if (cleanPath === '/api/prescriptions') {
    body = { prescriptions };
  } else if (cleanPath === '/api/schedules') {
    body = { date: today, schedules };
  } else if (cleanPath === '/api/medication-logs') {
    body = { logs };
  } else if (cleanPath === '/api/doctors') {
    body = { doctors };
  } else if (cleanPath === '/api/consultations') {
    body = { consultations };
  } else if (cleanPath === '/api/emergency-contacts') {
    body = { contacts: emergencyContacts };
  } else if (cleanPath === '/api/notifications') {
    body = { notifications };
  } else if (cleanPath === '/api/reports') {
    body = {
      range: 'weekly',
      startDate: dateOffset(-6),
      endDate: today,
      statusBreakdown: { administered: 51, missed: 4, delayed: 7, held: 3 },
      timeline: adherenceSeries,
      logs,
      stockReport: medicines.map((m) => {
        const exp = new Date(`${m.expiryDate}T00:00:00`);
        const now = new Date();
        const days = Math.ceil((exp.getTime() - new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) / 86400000);
        return {
          ...m,
          isLowStock: m.stockQuantity <= m.lowStockThreshold,
          daysUntilExpiry: days,
          expiryStatus: days < 0 ? 'expired' : days <= 30 ? 'expiring_soon' : 'ok',
        };
      }),
    };
  } else if (cleanPath === '/api/family-portal') {
    body = {
      linkedResidents: [
        {
          resident: {
            id: 1,
            residentCode: 'RES-1001',
            fullName: 'Margaret Holloway',
            roomNumber: '104-A',
            allergies: 'Penicillin (moderate rash)',
            dietaryNotes: 'Low sodium diet',
            photoUrl: '/src/assets/images/avatar_resident_portrait_1798619838135.jpg',
            doctor: doctors[0],
          },
          adherenceRate: 96,
          upcomingSchedules: schedules.filter((s) => s.residentId === 1),
          recentUpdates: logs.filter((l) => l.residentId === 1),
        },
      ],
    };
  } else if (cleanPath === '/api/family-members') {
    body = {
      familyMembers: [
        {
          id: 1,
          residentId: 1,
          residentName: 'Margaret Holloway',
          residentRoom: '104-A',
          name: 'David Holloway',
          relationship: 'Son',
          email: 'david.holloway@example.com',
          phone: '+1 (555) 740-2211',
          accessLevel: 'full_family',
          active: true,
        },
      ],
    };
  } else if (cleanPath === '/api/ai/identifications') {
    body = { identifications: [] };
  } else if (cleanPath === '/api/users') {
    body = {
      users: [
        { id: 1, uid: 'preview', email: 'preview@medicarehome.org', fullName: 'Preview Visitor', role: 'admin', phone: null, active: true },
      ],
    };
  }

  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}
