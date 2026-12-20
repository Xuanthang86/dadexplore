-- Migration 0004: Multi-version quotations, CRM interactions, Operations/Dispatch, and Finance tables.
-- Reuses existing `quotations` table from 0001_init.sql by adding versioning and status columns.

-- 1. Extend existing quotations table
ALTER TABLE quotations ADD COLUMN version INTEGER NOT NULL DEFAULT 1;
ALTER TABLE quotations ADD COLUMN discount_usd REAL NOT NULL DEFAULT 0;
ALTER TABLE quotations ADD COLUMN status TEXT NOT NULL DEFAULT 'draft';
ALTER TABLE quotations ADD COLUMN sent_at TEXT;
ALTER TABLE quotations ADD COLUMN responded_at TEXT;
ALTER TABLE quotations ADD COLUMN updated_at TEXT;

CREATE INDEX IF NOT EXISTS idx_quotations_booking_version ON quotations(booking_id, version DESC);

-- 2. CRM customer interaction / care logs
CREATE TABLE IF NOT EXISTS customer_interactions (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('whatsapp', 'email', 'phone', 'note', 'in_person')) DEFAULT 'note',
  summary TEXT NOT NULL,
  created_by TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_customer_interactions_cust ON customer_interactions(customer_id, created_at DESC);

-- 3. Operations: Drivers, Guides, Fleet Units & Dispatch Assignments
CREATE TABLE IF NOT EXISTS drivers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  license_no TEXT,
  languages TEXT DEFAULT 'Vietnamese',
  status TEXT NOT NULL CHECK (status IN ('active', 'busy', 'off', 'inactive')) DEFAULT 'active',
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS guides (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  languages TEXT DEFAULT 'English, Vietnamese',
  specialty TEXT,
  status TEXT NOT NULL CHECK (status IN ('active', 'busy', 'off', 'inactive')) DEFAULT 'active',
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS fleet_units (
  id TEXT PRIMARY KEY,
  plate_number TEXT NOT NULL UNIQUE,
  model TEXT NOT NULL,
  seats INTEGER NOT NULL DEFAULT 4,
  vehicle_type_id TEXT,
  owner_type TEXT NOT NULL CHECK (owner_type IN ('company', 'partner')) DEFAULT 'company',
  partner_name TEXT,
  status TEXT NOT NULL CHECK (status IN ('available', 'in_use', 'maintenance', 'inactive')) DEFAULT 'available',
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS dispatch_assignments (
  id TEXT PRIMARY KEY,
  booking_id TEXT NOT NULL,
  service_date TEXT NOT NULL,
  fleet_unit_id TEXT,
  driver_id TEXT,
  guide_id TEXT,
  status TEXT NOT NULL CHECK (status IN ('scheduled', 'dispatched', 'in_progress', 'completed', 'cancelled')) DEFAULT 'scheduled',
  notes TEXT,
  assigned_by TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
  FOREIGN KEY (fleet_unit_id) REFERENCES fleet_units(id) ON DELETE SET NULL,
  FOREIGN KEY (driver_id) REFERENCES drivers(id) ON DELETE SET NULL,
  FOREIGN KEY (guide_id) REFERENCES guides(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_dispatch_date ON dispatch_assignments(service_date);
CREATE INDEX IF NOT EXISTS idx_dispatch_booking ON dispatch_assignments(booking_id);

-- 4. Finance: Payments (deposits, installments, refunds) & Expenses
CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY,
  booking_id TEXT NOT NULL,
  payment_type TEXT NOT NULL CHECK (payment_type IN ('deposit', 'installment', 'final', 'refund')) DEFAULT 'deposit',
  amount_usd REAL NOT NULL,
  currency TEXT NOT NULL DEFAULT 'USD',
  method TEXT NOT NULL CHECK (method IN ('cash', 'bank_transfer', 'card', 'wise', 'paypal', 'other')) DEFAULT 'bank_transfer',
  reference TEXT,
  status TEXT NOT NULL CHECK (status IN ('pending', 'paid', 'failed', 'refunded')) DEFAULT 'paid',
  paid_at TEXT,
  notes TEXT,
  recorded_by TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_payments_booking ON payments(booking_id, created_at DESC);

CREATE TABLE IF NOT EXISTS expenses (
  id TEXT PRIMARY KEY,
  booking_id TEXT,
  category TEXT NOT NULL CHECK (category IN ('fuel', 'tickets', 'driver_fee', 'guide_fee', 'partner_car', 'toll_parking', 'meal', 'marketing', 'other')) DEFAULT 'other',
  amount_usd REAL NOT NULL,
  description TEXT NOT NULL,
  incurred_date TEXT NOT NULL,
  recorded_by TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(incurred_date DESC);
CREATE INDEX IF NOT EXISTS idx_expenses_booking ON expenses(booking_id);
