-- MediCare – Old Age Home Medication Management System
-- PostgreSQL Relational Schema Reference (10 Core Tables + Consultations + AI Audit)
-- Note: In this runtime, tables are managed via Drizzle ORM (`src/db/schema.ts`)
-- on Cloud SQL for PostgreSQL, with Firebase Authentication replacing password columns.

CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  uid TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'nurse' CHECK (role IN ('admin', 'nurse', 'caretaker', 'doctor', 'family')),
  phone TEXT,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE doctors (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  specialization TEXT NOT NULL,
  contact_number TEXT NOT NULL,
  email TEXT NOT NULL,
  hospital_affiliation TEXT,
  avatar_url TEXT,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE residents (
  id SERIAL PRIMARY KEY,
  resident_code TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  date_of_birth TEXT NOT NULL,
  gender TEXT NOT NULL,
  room_number TEXT NOT NULL,
  contact_number TEXT,
  medical_history TEXT,
  allergies TEXT,
  dietary_notes TEXT,
  blood_group TEXT,
  emergency_notes TEXT,
  assigned_doctor_id INTEGER REFERENCES doctors(id) ON DELETE SET NULL,
  photo_url TEXT,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE emergency_contacts (
  id SERIAL PRIMARY KEY,
  resident_id INTEGER NOT NULL REFERENCES residents(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  relationship TEXT NOT NULL,
  phone TEXT NOT NULL,
  alternate_phone TEXT,
  email TEXT,
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE medicines (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT,
  dosage_form TEXT NOT NULL DEFAULT 'Tablet',
  strength TEXT,
  stock_quantity INTEGER NOT NULL DEFAULT 0,
  low_stock_threshold INTEGER NOT NULL DEFAULT 20,
  unit TEXT NOT NULL DEFAULT 'units',
  expiry_date TEXT NOT NULL,
  batch_number TEXT NOT NULL,
  supplier_name TEXT,
  supplier_contact TEXT,
  storage_instructions TEXT,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE prescriptions (
  id SERIAL PRIMARY KEY,
  resident_id INTEGER NOT NULL REFERENCES residents(id) ON DELETE CASCADE,
  doctor_id INTEGER NOT NULL REFERENCES doctors(id) ON DELETE RESTRICT,
  medicine_id INTEGER REFERENCES medicines(id) ON DELETE SET NULL,
  medicine_name TEXT NOT NULL,
  dosage TEXT NOT NULL,
  frequency TEXT NOT NULL,
  start_date TEXT NOT NULL,
  end_date TEXT,
  special_instructions TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'completed')),
  approved_by_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  approved_by_name TEXT,
  approved_at TIMESTAMPTZ,
  document_name TEXT,
  document_mime_type TEXT,
  document_data TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE schedules (
  id SERIAL PRIMARY KEY,
  resident_id INTEGER NOT NULL REFERENCES residents(id) ON DELETE CASCADE,
  medicine_id INTEGER REFERENCES medicines(id) ON DELETE SET NULL,
  prescription_id INTEGER REFERENCES prescriptions(id) ON DELETE SET NULL,
  medicine_name TEXT NOT NULL,
  dosage TEXT NOT NULL,
  slot TEXT NOT NULL CHECK (slot IN ('morning', 'afternoon', 'evening', 'night')),
  scheduled_time TEXT NOT NULL,
  days_of_week TEXT NOT NULL DEFAULT 'daily',
  instructions TEXT,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE medication_logs (
  id SERIAL PRIMARY KEY,
  schedule_id INTEGER REFERENCES schedules(id) ON DELETE SET NULL,
  resident_id INTEGER NOT NULL REFERENCES residents(id) ON DELETE CASCADE,
  medicine_id INTEGER REFERENCES medicines(id) ON DELETE SET NULL,
  medicine_name TEXT NOT NULL,
  dosage TEXT NOT NULL,
  scheduled_date TEXT NOT NULL,
  slot TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('administered', 'missed', 'delayed', 'held')),
  administered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  staff_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  staff_name TEXT NOT NULL,
  reason TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (schedule_id, scheduled_date)
);

CREATE TABLE notifications (
  id SERIAL PRIMARY KEY,
  type TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'info',
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  resident_id INTEGER REFERENCES residents(id) ON DELETE SET NULL,
  medicine_id INTEGER REFERENCES medicines(id) ON DELETE SET NULL,
  target_role TEXT NOT NULL DEFAULT 'all',
  dedup_key TEXT,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_by_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE family_members (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  resident_id INTEGER NOT NULL REFERENCES residents(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  relationship TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  access_level TEXT NOT NULL DEFAULT 'view_updates',
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE consultations (
  id SERIAL PRIMARY KEY,
  doctor_id INTEGER NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
  resident_id INTEGER NOT NULL REFERENCES residents(id) ON DELETE CASCADE,
  consultation_date TEXT NOT NULL,
  summary TEXT NOT NULL,
  diagnosis TEXT,
  recommendations TEXT,
  follow_up_date TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE ai_identifications (
  id SERIAL PRIMARY KEY,
  medicine_name_candidate TEXT NOT NULL,
  confidence TEXT NOT NULL,
  details TEXT NOT NULL,
  warnings TEXT,
  imprint_notes TEXT,
  verified_status TEXT NOT NULL DEFAULT 'pending_review',
  verified_by_name TEXT,
  verified_at TIMESTAMPTZ,
  uploaded_by_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  uploaded_by_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- Supabase Storage & Row Level Security (RLS) Setup
-- Project: lwjezfgpoulynavihzyt (Region: eu-west-1)
-- Paste this entire script into the Supabase SQL Editor and click Run.
-- =============================================================================

-- Storage bucket for prescription uploads
INSERT INTO storage.buckets (id, name, public)
VALUES ('prescriptions', 'prescriptions', false)
ON CONFLICT (id) DO NOTHING;

-- Enable RLS across all application tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE doctors ENABLE ROW LEVEL SECURITY;
ALTER TABLE residents ENABLE ROW LEVEL SECURITY;
ALTER TABLE emergency_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE medicines ENABLE ROW LEVEL SECURITY;
ALTER TABLE prescriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE medication_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE family_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE consultations ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_identifications ENABLE ROW LEVEL SECURITY;

-- Example helper: resolve authenticated user's role from public.users via auth.uid()
CREATE OR REPLACE FUNCTION public.current_app_role()
RETURNS TEXT AS $$
  SELECT role FROM public.users WHERE uid = auth.uid()::text LIMIT 1;
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- Users can read their own profile; Admins can read/manage all profiles
CREATE POLICY "users_read_own_or_admin" ON users
  FOR SELECT USING (uid = auth.uid()::text OR public.current_app_role() = 'admin');

-- Staff (admin, nurse, caretaker, doctor) can read residents & schedules
CREATE POLICY "staff_read_residents" ON residents
  FOR SELECT USING (
    public.current_app_role() IN ('admin', 'nurse', 'caretaker', 'doctor')
    OR id IN (
      SELECT resident_id FROM family_members
      WHERE email = (SELECT email FROM auth.users WHERE id = auth.uid())
        AND active = true
    )
  );

CREATE POLICY "staff_write_residents" ON residents
  FOR ALL USING (public.current_app_role() IN ('admin', 'nurse', 'doctor'));

CREATE POLICY "staff_read_logs" ON medication_logs
  FOR SELECT USING (
    public.current_app_role() IN ('admin', 'nurse', 'caretaker', 'doctor')
    OR resident_id IN (
      SELECT resident_id FROM family_members
      WHERE email = (SELECT email FROM auth.users WHERE id = auth.uid())
        AND active = true
    )
  );

CREATE POLICY "staff_insert_logs" ON medication_logs
  FOR INSERT WITH CHECK (
    public.current_app_role() IN ('admin', 'nurse', 'caretaker', 'doctor')
  );

CREATE POLICY "medical_approve_prescriptions" ON prescriptions
  FOR UPDATE USING (public.current_app_role() IN ('admin', 'doctor'));

CREATE POLICY "staff_read_prescriptions" ON prescriptions
  FOR SELECT USING (public.current_app_role() IN ('admin', 'nurse', 'caretaker', 'doctor'));

CREATE POLICY "staff_read_medicines" ON medicines
  FOR SELECT USING (public.current_app_role() IN ('admin', 'nurse', 'caretaker', 'doctor'));

CREATE POLICY "staff_manage_medicines" ON medicines
  FOR ALL USING (public.current_app_role() IN ('admin', 'nurse', 'doctor'));

CREATE POLICY "auth_read_storage_prescriptions" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'prescriptions'
    AND auth.role() = 'authenticated'
  );

CREATE POLICY "staff_upload_storage_prescriptions" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'prescriptions'
    AND public.current_app_role() IN ('admin', 'nurse', 'doctor')
  );
