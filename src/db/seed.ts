import { count } from 'drizzle-orm';
import { db } from './index.ts';
import {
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
} from './schema.ts';

function formatDateOffset(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

export async function seedInitialDataIfEmpty(ownerEmail?: string): Promise<{ seeded: boolean }> {
  const [{ value: existingResidents }] = await db.select({ value: count() }).from(residents);
  if (existingResidents > 0) {
    return { seeded: false };
  }

  // 1. Doctors
  const insertedDoctors = await db
    .insert(doctors)
    .values([
      {
        name: 'Dr. Sarah Thompson',
        specialization: 'Geriatric Medicine',
        contactNumber: '+1 (555) 234-8910',
        email: 's.thompson@medicarehome.org',
        hospitalAffiliation: 'St. Luke Senior Health Center',
        avatarUrl: '/src/assets/images/avatar_doctor_default_1798619836021.jpg',
      },
      {
        name: 'Dr. Rajesh Patel',
        specialization: 'Cardiology',
        contactNumber: '+1 (555) 392-4411',
        email: 'r.patel@medicarehome.org',
        hospitalAffiliation: 'Metro Heart & Vascular Institute',
      },
      {
        name: 'Dr. Maya Lin',
        specialization: 'Endocrinology & Internal Medicine',
        contactNumber: '+1 (555) 488-7720',
        email: 'm.lin@medicarehome.org',
        hospitalAffiliation: 'Oakridge Medical Center',
      },
    ])
    .returning();

  const [drSarah, drRajesh, drMaya] = insertedDoctors;

  // 2. Residents
  const insertedResidents = await db
    .insert(residents)
    .values([
      {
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
        assignedDoctorId: drSarah.id,
        photoUrl: '/src/assets/images/avatar_resident_portrait_1798619838135.jpg',
      },
      {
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
        assignedDoctorId: drRajesh.id,
      },
      {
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
        assignedDoctorId: drMaya.id,
      },
      {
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
        assignedDoctorId: drSarah.id,
      },
      {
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
        assignedDoctorId: drMaya.id,
      },
      {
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
        assignedDoctorId: drRajesh.id,
      },
    ])
    .returning();

  const [margaret, arthur, lakshmi, harold, clara, walter] = insertedResidents;

  // 3. Emergency Contacts
  await db.insert(emergencyContacts).values([
    {
      residentId: margaret.id,
      name: 'David Holloway',
      relationship: 'Son',
      phone: '+1 (555) 740-2211',
      alternatePhone: '+1 (555) 740-2299',
      email: 'david.holloway@example.com',
      isPrimary: true,
      notes: 'Lives 15 minutes away. Available 24/7 for urgent calls.',
    },
    {
      residentId: arthur.id,
      name: 'Rebecca Grant',
      relationship: 'Daughter',
      phone: '+1 (555) 741-8833',
      email: 'rebecca.grant@example.com',
      isPrimary: true,
      notes: 'Healthcare power of attorney on file.',
    },
    {
      residentId: lakshmi.id,
      name: 'Anand Nair',
      relationship: 'Son',
      phone: '+1 (555) 742-6644',
      email: 'anand.nair@example.com',
      isPrimary: true,
    },
    {
      residentId: harold.id,
      name: 'Thomas Mercer',
      relationship: 'Brother',
      phone: '+1 (555) 743-5521',
      email: 't.mercer@example.com',
      isPrimary: true,
    },
    {
      residentId: clara.id,
      name: 'Elena Morales',
      relationship: 'Daughter',
      phone: '+1 (555) 744-9012',
      email: 'elena.morales@example.com',
      isPrimary: true,
      notes: 'Primary family point of contact.',
    },
    {
      residentId: walter.id,
      name: 'Grace Chen',
      relationship: 'Daughter',
      phone: '+1 (555) 745-3180',
      email: 'grace.chen@example.com',
      isPrimary: true,
    },
  ]);

  // 4. Family Member Links (link owner email to Margaret Holloway so Family Portal works immediately)
  await db.insert(familyMembers).values([
    {
      residentId: margaret.id,
      name: 'David Holloway',
      relationship: 'Son',
      email: ownerEmail || 'david.holloway@example.com',
      phone: '+1 (555) 740-2211',
      accessLevel: 'full_family',
    },
    {
      residentId: lakshmi.id,
      name: 'Anand Nair',
      relationship: 'Son',
      email: 'anand.nair@example.com',
      phone: '+1 (555) 742-6644',
      accessLevel: 'view_reports',
    },
    {
      residentId: clara.id,
      name: 'Elena Morales',
      relationship: 'Daughter',
      email: 'elena.morales@example.com',
      phone: '+1 (555) 744-9012',
      accessLevel: 'view_updates',
    },
  ]);

  // 5. Medicines Inventory (includes low stock, expiring soon, and expired for smart alerts)
  const insertedMedicines = await db
    .insert(medicines)
    .values([
      {
        name: 'Amlodipine',
        category: 'Antihypertensive',
        description: 'Calcium channel blocker for blood pressure control.',
        dosageForm: 'Tablet',
        strength: '5 mg',
        stockQuantity: 120,
        lowStockThreshold: 30,
        unit: 'tablets',
        expiryDate: formatDateOffset(240),
        batchNumber: 'AML-2026-81A',
        supplierName: 'CareLine Pharma Supply',
        supplierContact: '+1 (800) 555-0142',
        storageInstructions: 'Store at room temperature away from moisture.',
      },
      {
        name: 'Metformin',
        category: 'Antidiabetic',
        description: 'Oral glycemic control tablet taken with meals.',
        dosageForm: 'Tablet',
        strength: '500 mg',
        stockQuantity: 18, // LOW STOCK
        lowStockThreshold: 35,
        unit: 'tablets',
        expiryDate: formatDateOffset(190),
        batchNumber: 'MET-2026-14C',
        supplierName: 'NovaMed Distribution',
        supplierContact: '+1 (800) 555-0188',
        storageInstructions: 'Store below 25°C in tightly closed container.',
      },
      {
        name: 'Atorvastatin',
        category: 'Cardiovascular',
        description: 'Statin medication to reduce LDL cholesterol.',
        dosageForm: 'Tablet',
        strength: '20 mg',
        stockQuantity: 90,
        lowStockThreshold: 25,
        unit: 'tablets',
        expiryDate: formatDateOffset(18), // EXPIRING SOON
        batchNumber: 'ATV-2025-99F',
        supplierName: 'CareLine Pharma Supply',
        supplierContact: '+1 (800) 555-0142',
        storageInstructions: 'Keep in original blister pack.',
      },
      {
        name: 'Levothyroxine',
        category: 'Thyroid Hormone',
        description: 'Daily thyroid replacement taken on an empty stomach.',
        dosageForm: 'Tablet',
        strength: '50 mcg',
        stockQuantity: 74,
        lowStockThreshold: 20,
        unit: 'tablets',
        expiryDate: formatDateOffset(310),
        batchNumber: 'LEV-2026-04B',
        supplierName: 'Pacific Health Depot',
        supplierContact: '+1 (800) 555-0195',
        storageInstructions: 'Protect from light and heat.',
      },
      {
        name: 'Furosemide',
        category: 'Diuretic',
        description: 'Loop diuretic for fluid balance and heart failure care.',
        dosageForm: 'Tablet',
        strength: '40 mg',
        stockQuantity: 12, // LOW STOCK
        lowStockThreshold: 25,
        unit: 'tablets',
        expiryDate: formatDateOffset(14), // EXPIRING SOON
        batchNumber: 'FUR-2025-77K',
        supplierName: 'NovaMed Distribution',
        supplierContact: '+1 (800) 555-0188',
        storageInstructions: 'Store dry at 20–25°C.',
      },
      {
        name: 'Warfarin',
        category: 'Anticoagulant',
        description: 'Blood thinner requiring routine INR monitoring.',
        dosageForm: 'Tablet',
        strength: '2.5 mg',
        stockQuantity: 62,
        lowStockThreshold: 20,
        unit: 'tablets',
        expiryDate: formatDateOffset(160),
        batchNumber: 'WRF-2026-52M',
        supplierName: 'CareLine Pharma Supply',
        supplierContact: '+1 (800) 555-0142',
        storageInstructions: 'Locked cabinet. Double-check dose before dispensing.',
      },
      {
        name: 'Albuterol Inhaler',
        category: 'Bronchodilator',
        description: 'Fast-acting rescue inhaler for COPD management.',
        dosageForm: 'Inhaler',
        strength: '90 mcg/actuation',
        stockQuantity: 9,
        lowStockThreshold: 5,
        unit: 'inhalers',
        expiryDate: formatDateOffset(120),
        batchNumber: 'ALB-2026-22D',
        supplierName: 'RespiraCare Medical',
        supplierContact: '+1 (800) 555-0171',
        storageInstructions: 'Store upright at room temperature.',
      },
      {
        name: 'Omeprazole',
        category: 'Gastrointestinal',
        description: 'Proton pump inhibitor for GERD relief.',
        dosageForm: 'Capsule',
        strength: '20 mg',
        stockQuantity: 84,
        lowStockThreshold: 20,
        unit: 'capsules',
        expiryDate: formatDateOffset(275),
        batchNumber: 'OMP-2026-63H',
        supplierName: 'Pacific Health Depot',
        supplierContact: '+1 (800) 555-0195',
        storageInstructions: 'Keep tightly sealed.',
      },
      {
        name: 'Vitamin D3',
        category: 'Supplement',
        description: 'Cholecalciferol supplement for bone health.',
        dosageForm: 'Softgel',
        strength: '1000 IU',
        stockQuantity: 150,
        lowStockThreshold: 30,
        unit: 'softgels',
        expiryDate: formatDateOffset(-5), // EXPIRED
        batchNumber: 'VD3-2024-11Z',
        supplierName: 'VitalSenior Wellness',
        supplierContact: '+1 (800) 555-0133',
        storageInstructions: 'Quarantine if past expiration date.',
      },
      {
        name: 'Calcium Carbonate',
        category: 'Supplement',
        description: 'Bone density support taken after meals.',
        dosageForm: 'Tablet',
        strength: '600 mg',
        stockQuantity: 110,
        lowStockThreshold: 25,
        unit: 'tablets',
        expiryDate: formatDateOffset(340),
        batchNumber: 'CAL-2026-38R',
        supplierName: 'VitalSenior Wellness',
        supplierContact: '+1 (800) 555-0133',
        storageInstructions: 'Store in cool dry shelf.',
      },
    ])
    .returning();

  const medByName = new Map(insertedMedicines.map((m) => [m.name, m]));
  const amlodipine = medByName.get('Amlodipine')!;
  const metformin = medByName.get('Metformin')!;
  const atorvastatin = medByName.get('Atorvastatin')!;
  const levothyroxine = medByName.get('Levothyroxine')!;
  const furosemide = medByName.get('Furosemide')!;
  const warfarin = medByName.get('Warfarin')!;
  const albuterol = medByName.get('Albuterol Inhaler')!;
  const omeprazole = medByName.get('Omeprazole')!;
  const calcium = medByName.get('Calcium Carbonate')!;

  // 6. Prescriptions
  const insertedPrescriptions = await db
    .insert(prescriptions)
    .values([
      {
        residentId: margaret.id,
        doctorId: drSarah.id,
        medicineId: amlodipine.id,
        medicineName: 'Amlodipine',
        dosage: '5 mg (1 tablet)',
        frequency: 'Once daily (Morning)',
        startDate: formatDateOffset(-45),
        endDate: formatDateOffset(90),
        specialInstructions: 'Check seated blood pressure prior to administration.',
        status: 'approved',
        approvedByName: 'Dr. Sarah Thompson',
        approvedAt: new Date(Date.now() - 86400000 * 44),
      },
      {
        residentId: margaret.id,
        doctorId: drSarah.id,
        medicineId: calcium.id,
        medicineName: 'Calcium Carbonate',
        dosage: '600 mg (1 tablet)',
        frequency: 'Once daily (Afternoon)',
        startDate: formatDateOffset(-30),
        endDate: formatDateOffset(120),
        specialInstructions: 'Administer with lunch and full glass of water.',
        status: 'approved',
        approvedByName: 'Dr. Sarah Thompson',
        approvedAt: new Date(Date.now() - 86400000 * 29),
      },
      {
        residentId: arthur.id,
        doctorId: drRajesh.id,
        medicineId: warfarin.id,
        medicineName: 'Warfarin',
        dosage: '2.5 mg (1 tablet)',
        frequency: 'Once daily (Evening)',
        startDate: formatDateOffset(-60),
        endDate: formatDateOffset(120),
        specialInstructions: 'Monitor for bruising or bleeding gums. Weekly INR lab.',
        status: 'approved',
        approvedByName: 'Dr. Rajesh Patel',
        approvedAt: new Date(Date.now() - 86400000 * 59),
      },
      {
        residentId: arthur.id,
        doctorId: drRajesh.id,
        medicineId: atorvastatin.id,
        medicineName: 'Atorvastatin',
        dosage: '20 mg (1 tablet)',
        frequency: 'Once daily (Night)',
        startDate: formatDateOffset(-60),
        endDate: formatDateOffset(60),
        specialInstructions: 'Take at bedtime; avoid grapefruit juice.',
        status: 'approved',
        approvedByName: 'Dr. Rajesh Patel',
        approvedAt: new Date(Date.now() - 86400000 * 59),
      },
      {
        residentId: lakshmi.id,
        doctorId: drMaya.id,
        medicineId: metformin.id,
        medicineName: 'Metformin',
        dosage: '500 mg (1 tablet)',
        frequency: 'Twice daily (Morning & Evening)',
        startDate: formatDateOffset(-90),
        endDate: formatDateOffset(90),
        specialInstructions: 'Give immediately after breakfast and dinner.',
        status: 'approved',
        approvedByName: 'Dr. Maya Lin',
        approvedAt: new Date(Date.now() - 86400000 * 89),
      },
      {
        residentId: harold.id,
        doctorId: drSarah.id,
        medicineId: albuterol.id,
        medicineName: 'Albuterol Inhaler',
        dosage: '2 puffs',
        frequency: 'Morning & Evening',
        startDate: formatDateOffset(-20),
        endDate: formatDateOffset(100),
        specialInstructions: 'Use spacer chamber. Wait 60 seconds between puffs.',
        status: 'approved',
        approvedByName: 'Dr. Sarah Thompson',
        approvedAt: new Date(Date.now() - 86400000 * 19),
      },
      {
        residentId: clara.id,
        doctorId: drMaya.id,
        medicineId: levothyroxine.id,
        medicineName: 'Levothyroxine',
        dosage: '50 mcg (1 tablet)',
        frequency: 'Once daily (Morning)',
        startDate: formatDateOffset(-5),
        endDate: formatDateOffset(180),
        specialInstructions: 'Administer 30 minutes before breakfast on empty stomach.',
        status: 'pending',
      },
      {
        residentId: walter.id,
        doctorId: drRajesh.id,
        medicineId: furosemide.id,
        medicineName: 'Furosemide',
        dosage: '40 mg (1 tablet)',
        frequency: 'Once daily (Morning)',
        startDate: formatDateOffset(-2),
        endDate: formatDateOffset(45),
        specialInstructions: 'Record daily weight and watch potassium levels.',
        status: 'pending',
      },
    ])
    .returning();

  // 7. Schedules across all 4 slots (Morning, Afternoon, Evening, Night)
  const insertedSchedules = await db
    .insert(schedules)
    .values([
      {
        residentId: margaret.id,
        medicineId: amlodipine.id,
        prescriptionId: insertedPrescriptions[0].id,
        medicineName: 'Amlodipine',
        dosage: '5 mg',
        slot: 'morning',
        scheduledTime: '08:00',
        instructions: 'Take after seated BP check.',
      },
      {
        residentId: lakshmi.id,
        medicineId: metformin.id,
        prescriptionId: insertedPrescriptions[4].id,
        medicineName: 'Metformin',
        dosage: '500 mg',
        slot: 'morning',
        scheduledTime: '08:15',
        instructions: 'Give right after breakfast.',
      },
      {
        residentId: clara.id,
        medicineId: levothyroxine.id,
        prescriptionId: insertedPrescriptions[6].id,
        medicineName: 'Levothyroxine',
        dosage: '50 mcg',
        slot: 'morning',
        scheduledTime: '07:15',
        instructions: 'Empty stomach, 30 min prior to meal.',
      },
      {
        residentId: walter.id,
        medicineId: furosemide.id,
        prescriptionId: insertedPrescriptions[7].id,
        medicineName: 'Furosemide',
        dosage: '40 mg',
        slot: 'morning',
        scheduledTime: '08:30',
        instructions: 'Log weight before giving dose.',
      },
      {
        residentId: harold.id,
        medicineId: albuterol.id,
        prescriptionId: insertedPrescriptions[5].id,
        medicineName: 'Albuterol Inhaler',
        dosage: '2 puffs',
        slot: 'morning',
        scheduledTime: '09:00',
        instructions: 'Use spacer; rinse mouth afterward.',
      },
      {
        residentId: margaret.id,
        medicineId: calcium.id,
        prescriptionId: insertedPrescriptions[1].id,
        medicineName: 'Calcium Carbonate',
        dosage: '600 mg',
        slot: 'afternoon',
        scheduledTime: '13:00',
        instructions: 'With lunch and full glass of water.',
      },
      {
        residentId: walter.id,
        medicineId: omeprazole.id,
        medicineName: 'Omeprazole',
        dosage: '20 mg',
        slot: 'afternoon',
        scheduledTime: '12:30',
        instructions: 'Give before midday meal.',
      },
      {
        residentId: arthur.id,
        medicineId: warfarin.id,
        prescriptionId: insertedPrescriptions[2].id,
        medicineName: 'Warfarin',
        dosage: '2.5 mg',
        slot: 'evening',
        scheduledTime: '18:00',
        instructions: 'Observe for any bruising. Evening consistency.',
      },
      {
        residentId: lakshmi.id,
        medicineId: metformin.id,
        prescriptionId: insertedPrescriptions[4].id,
        medicineName: 'Metformin',
        dosage: '500 mg',
        slot: 'evening',
        scheduledTime: '19:00',
        instructions: 'Immediately after dinner.',
      },
      {
        residentId: harold.id,
        medicineId: albuterol.id,
        prescriptionId: insertedPrescriptions[5].id,
        medicineName: 'Albuterol Inhaler',
        dosage: '2 puffs',
        slot: 'evening',
        scheduledTime: '19:30',
        instructions: 'Evening breathing support with spacer.',
      },
      {
        residentId: arthur.id,
        medicineId: atorvastatin.id,
        prescriptionId: insertedPrescriptions[3].id,
        medicineName: 'Atorvastatin',
        dosage: '20 mg',
        slot: 'night',
        scheduledTime: '21:00',
        instructions: 'Bedtime lipid care. Assist with walker.',
      },
      {
        residentId: margaret.id,
        medicineId: omeprazole.id,
        medicineName: 'Omeprazole',
        dosage: '20 mg',
        slot: 'night',
        scheduledTime: '21:15',
        instructions: 'With warm water before rest.',
      },
    ])
    .returning();

  // 8. Medication Logs (7 days history for rich Recharts analytics + partial today)
  const logsToInsert: Array<typeof medicationLogs.$inferInsert> = [];
  const staffPool = ['Nurse Olivia Bennett', 'Caretaker Samuel Ortiz', 'Nurse Priya Menon'];

  for (let dayOffset = 6; dayOffset >= 1; dayOffset--) {
    const dateStr = formatDateOffset(-dayOffset);
    insertedSchedules.forEach((sched, idx) => {
      const seedNum = (dayOffset * 13 + idx * 7) % 20;
      let status: string = 'administered';
      let reason: string | null = null;
      let notes: string | null = 'Tolerance good; resident rested comfortably.';

      if (seedNum === 3) {
        status = 'missed';
        reason = 'Resident temporarily away at family outing';
        notes = 'Family notified and physician updated.';
      } else if (seedNum === 9) {
        status = 'delayed';
        reason = 'Delayed breakfast schedule';
        notes = 'Administered 35 minutes after meal completion.';
      } else if (seedNum === 16) {
        status = 'held';
        reason = 'Vitals borderline; held per protocol';
        notes = 'Doctor reviewed reading later in the shift.';
      }

      logsToInsert.push({
        scheduleId: sched.id,
        residentId: sched.residentId,
        medicineId: sched.medicineId,
        medicineName: sched.medicineName,
        dosage: sched.dosage,
        scheduledDate: dateStr,
        slot: sched.slot,
        status,
        administeredAt: new Date(`${dateStr}T${sched.scheduledTime}:00Z`),
        staffName: staffPool[(idx + dayOffset) % staffPool.length],
        reason,
        notes,
      });
    });
  }

  // Today: mark first 5 morning doses (3 administered, 1 delayed, 1 missed) and leave afternoon/evening/night pending!
  const todayStr = formatDateOffset(0);
  const todayStatuses = [
    { status: 'administered', reason: null, notes: 'BP 124/78 before dose. Given smoothly.' },
    { status: 'administered', reason: null, notes: 'Fasting glucose 112 mg/dL. Taken after breakfast.' },
    { status: 'delayed', reason: 'Awaiting lab blood draw', notes: 'Given 25 minutes later.' },
    { status: 'administered', reason: null, notes: 'Weight stable at 74.2 kg.' },
    { status: 'missed', reason: 'Resident refused morning inhaler', notes: 'Encouraging retry during midday round.' },
  ];

  todayStatuses.forEach((entry, idx) => {
    const sched = insertedSchedules[idx];
    if (!sched) return;
    logsToInsert.push({
      scheduleId: sched.id,
      residentId: sched.residentId,
      medicineId: sched.medicineId,
      medicineName: sched.medicineName,
      dosage: sched.dosage,
      scheduledDate: todayStr,
      slot: sched.slot,
      status: entry.status,
      administeredAt: new Date(),
      staffName: staffPool[idx % staffPool.length],
      reason: entry.reason,
      notes: entry.notes,
    });
  });

  await db.insert(medicationLogs).values(logsToInsert).onConflictDoNothing();

  // 9. Consultations
  await db.insert(consultations).values([
    {
      doctorId: drSarah.id,
      residentId: margaret.id,
      consultationDate: formatDateOffset(-14),
      summary: 'Routine geriatric wellness review. Blood pressure consistently controlled.',
      diagnosis: 'Stable primary hypertension',
      recommendations: 'Continue Amlodipine 5mg daily and Calcium supplementation.',
      followUpDate: formatDateOffset(30),
    },
    {
      doctorId: drRajesh.id,
      residentId: arthur.id,
      consultationDate: formatDateOffset(-10),
      summary: 'Cardiology check and INR stability assessment.',
      diagnosis: 'Atrial fibrillation (rate controlled), INR 2.4',
      recommendations: 'Maintain Warfarin 2.5mg each evening; monitor fall precautions.',
      followUpDate: formatDateOffset(20),
    },
    {
      doctorId: drMaya.id,
      residentId: lakshmi.id,
      consultationDate: formatDateOffset(-7),
      summary: 'Quarterly diabetes follow-up. HbA1c improved to 6.8%.',
      diagnosis: 'Controlled Type 2 diabetes mellitus',
      recommendations: 'Continue Metformin 500mg twice daily with balanced meals.',
      followUpDate: formatDateOffset(45),
    },
    {
      doctorId: drRajesh.id,
      residentId: walter.id,
      consultationDate: formatDateOffset(-3),
      summary: 'Assessed mild lower-extremity fluid retention.',
      diagnosis: 'Mild volume overload secondary to CHF',
      recommendations: 'Initiate Furosemide 40mg once daily pending prescription sign-off.',
      followUpDate: formatDateOffset(14),
    },
  ]);

  // 10. Initial Notifications
  await db.insert(notifications).values([
    {
      type: 'expiry',
      severity: 'critical',
      title: 'Expired Medicine: Vitamin D3',
      message: 'Batch VD3-2024-11Z has passed its expiry date. Quarantine immediately and reorder.',
      medicineId: medByName.get('Vitamin D3')!.id,
      targetRole: 'all',
      dedupKey: 'expiry-VD3-2024-11Z',
    },
    {
      type: 'expiry',
      severity: 'warning',
      title: 'Expiring Soon: Furosemide',
      message: 'Batch FUR-2025-77K expires in 14 days. Plan replacement stock.',
      medicineId: furosemide.id,
      targetRole: 'all',
      dedupKey: 'expiring-FUR-2025-77K',
    },
    {
      type: 'low_stock',
      severity: 'warning',
      title: 'Low Stock: Metformin (500 mg)',
      message: 'Only 18 tablets remaining (minimum threshold: 35 tablets).',
      medicineId: metformin.id,
      targetRole: 'all',
      dedupKey: 'lowstock-MET-2026-14C',
    },
    {
      type: 'missed',
      severity: 'warning',
      title: 'Missed Dose: Harold Mercer',
      message: 'Morning Albuterol Inhaler (09:00) was marked missed. Follow-up required.',
      residentId: harold.id,
      medicineId: albuterol.id,
      targetRole: 'nurse',
      dedupKey: `missed-harold-${todayStr}`,
    },
    {
      type: 'prescription',
      severity: 'info',
      title: '2 Prescriptions Pending Medical Approval',
      message: 'Levothyroxine (Clara Morales) and Furosemide (Walter Chen) await doctor approval.',
      targetRole: 'doctor',
    },
  ]);

  return { seeded: true };
}
