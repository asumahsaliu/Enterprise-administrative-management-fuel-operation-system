// In-memory data store with seed data for EAMFOS
const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcryptjs');

// Seed UUIDs for consistency
const COMPANY_ID = 'comp-001';
const ADMIN_ID = 'user-admin-001';
const MANAGER_ID = 'user-mgr-001';
const EMP_ID_1 = 'user-emp-001';
const EMP_ID_2 = 'user-emp-002';
const EMP_RECORD_1 = 'emp-rec-001';
const EMP_RECORD_2 = 'emp-rec-002';
const EMP_RECORD_3 = 'emp-rec-003';
const DEPOT_ID = 'depot-001';
const STATION_ID_1 = 'station-001';
const STATION_ID_2 = 'station-002';

const adminHash = bcrypt.hashSync('Admin@1234', 12);
const managerHash = bcrypt.hashSync('Manager@1234', 12);
const empHash = bcrypt.hashSync('Employee@1234', 12);

const db = {
  companies: [
    {
      id: COMPANY_ID,
      name: 'PetroCore Enterprises Ltd',
      config: {
        taxBrackets: [
          { min: 0, max: 50000, rate: 0.0 },
          { min: 50001, max: 150000, rate: 0.1 },
          { min: 150001, max: 300000, rate: 0.2 },
          { min: 300001, max: Infinity, rate: 0.3 }
        ],
        pensionRate: 0.075,
        payrollThreshold: 5000000
      },
      created_at: new Date('2024-01-01').toISOString()
    }
  ],

  users: [
    {
      id: ADMIN_ID, company_id: COMPANY_ID, email: 'admin@petrocore.com',
      password_hash: adminHash, role: 'admin', totp_secret: null,
      failed_login_count: 0, locked_until: null, is_active: true,
      created_at: new Date('2024-01-01').toISOString()
    },
    {
      id: MANAGER_ID, company_id: COMPANY_ID, email: 'manager@petrocore.com',
      password_hash: managerHash, role: 'manager', totp_secret: null,
      failed_login_count: 0, locked_until: null, is_active: true,
      created_at: new Date('2024-01-05').toISOString()
    },
    {
      id: EMP_ID_1, company_id: COMPANY_ID, email: 'john.doe@petrocore.com',
      password_hash: empHash, role: 'employee', totp_secret: null,
      failed_login_count: 0, locked_until: null, is_active: true,
      created_at: new Date('2024-02-01').toISOString()
    },
    {
      id: EMP_ID_2, company_id: COMPANY_ID, email: 'jane.smith@petrocore.com',
      password_hash: empHash, role: 'employee', totp_secret: null,
      failed_login_count: 0, locked_until: null, is_active: true,
      created_at: new Date('2024-02-15').toISOString()
    }
  ],

  employees: [
    {
      id: EMP_RECORD_1, company_id: COMPANY_ID, user_id: ADMIN_ID,
      employee_code: 'EMP-PCE-202401-00001', full_name: 'Abena Mensah',
      date_of_birth: '1985-03-15', national_id: 'GHA-10000001',
      contact_phone: '+233201234567', contact_email: 'admin@petrocore.com',
      department: 'Administration', job_position: 'Chief Administrator',
      employment_start: '2024-01-01', employment_status: 'active',
      photo_url: null, created_at: new Date('2024-01-01').toISOString()
    },
    {
      id: EMP_RECORD_2, company_id: COMPANY_ID, user_id: EMP_ID_1,
      employee_code: 'EMP-PCE-202402-00001', full_name: 'Kwame Asante',
      date_of_birth: '1990-07-22', national_id: 'GHA-20000001',
      contact_phone: '+233541111111', contact_email: 'john.doe@petrocore.com',
      department: 'Operations', job_position: 'Pump Attendant',
      employment_start: '2024-02-01', employment_status: 'active',
      photo_url: null, created_at: new Date('2024-02-01').toISOString()
    },
    {
      id: EMP_RECORD_3, company_id: COMPANY_ID, user_id: EMP_ID_2,
      employee_code: 'EMP-PCE-202402-00002', full_name: 'Ama Boateng',
      date_of_birth: '1993-11-10', national_id: 'GHA-30000001',
      contact_phone: '+233552222222', contact_email: 'jane.smith@petrocore.com',
      department: 'Finance', job_position: 'Finance Officer',
      employment_start: '2024-02-15', employment_status: 'active',
      photo_url: null, created_at: new Date('2024-02-15').toISOString()
    }
  ],

  payroll_runs: [
    {
      id: 'pr-001', company_id: COMPANY_ID, period_start: '2026-05-01',
      period_end: '2026-05-31', status: 'paid', initiated_by: ADMIN_ID,
      approved_by: ADMIN_ID, approval_timestamp: new Date('2026-06-01').toISOString(),
      rejection_reason: null, total_gross: 750000, total_net: 618750,
      created_at: new Date('2026-05-30').toISOString()
    },
    {
      id: 'pr-002', company_id: COMPANY_ID, period_start: '2026-06-01',
      period_end: '2026-06-30', status: 'pending_approval', initiated_by: ADMIN_ID,
      approved_by: null, approval_timestamp: null,
      rejection_reason: null, total_gross: 780000, total_net: 643500,
      created_at: new Date('2026-06-20').toISOString()
    }
  ],

  payroll_entries: [
    {
      id: 'pe-001', run_id: 'pr-001', employee_id: EMP_RECORD_1,
      basic_salary: 300000, allowances: [{ type: 'Housing', amount: 60000 }, { type: 'Transport', amount: 30000 }],
      overtime_pay: 15000, bonuses: 20000, gross_salary: 425000,
      income_tax: 55000, pension_deduction: 22500, loan_deductions: 0, net_salary: 347500,
      payslip_url: null, created_at: new Date('2026-05-30').toISOString()
    },
    {
      id: 'pe-002', run_id: 'pr-001', employee_id: EMP_RECORD_2,
      basic_salary: 150000, allowances: [{ type: 'Housing', amount: 30000 }],
      overtime_pay: 8000, bonuses: 5000, gross_salary: 193000,
      income_tax: 14300, pension_deduction: 11250, loan_deductions: 10000, net_salary: 157450,
      payslip_url: null, created_at: new Date('2026-05-30').toISOString()
    },
    {
      id: 'pe-003', run_id: 'pr-001', employee_id: EMP_RECORD_3,
      basic_salary: 180000, allowances: [{ type: 'Housing', amount: 36000 }, { type: 'Meal', amount: 15000 }],
      overtime_pay: 0, bonuses: 10000, gross_salary: 241000,
      income_tax: 24100, pension_deduction: 13500, loan_deductions: 0, net_salary: 203400,
      payslip_url: null, created_at: new Date('2026-05-30').toISOString()
    }
  ],

  employee_bank_accounts: [
    {
      id: 'bank-001', employee_id: EMP_RECORD_1, bank_code: 'GCB',
      account_number_enc: 'enc_0123456789', account_name: 'Abena Mensah',
      is_verified: true, is_primary: true, verified_at: new Date('2024-01-10').toISOString(),
      created_at: new Date('2024-01-10').toISOString()
    },
    {
      id: 'bank-002', employee_id: EMP_RECORD_2, bank_code: 'ECOBANK',
      account_number_enc: 'enc_9876543210', account_name: 'Kwame Asante',
      is_verified: true, is_primary: true, verified_at: new Date('2024-02-05').toISOString(),
      created_at: new Date('2024-02-05').toISOString()
    }
  ],

  fuel_depots: [
    {
      id: DEPOT_ID, company_id: COMPANY_ID, name: 'Main Fuel Depot - Accra',
      location: 'Tema, Greater Accra', manager_id: MANAGER_ID,
      created_at: new Date('2024-01-01').toISOString()
    }
  ],

  depot_stock: [
    {
      id: 'ds-001', depot_id: DEPOT_ID, fuel_type: 'petrol',
      capacity_litres: 500000, current_stock: 320000, reorder_threshold: 100000,
      cumulative_received: 600000, cumulative_dispatched: 280000, recorded_losses: 0,
      updated_at: new Date().toISOString()
    },
    {
      id: 'ds-002', depot_id: DEPOT_ID, fuel_type: 'diesel',
      capacity_litres: 300000, current_stock: 85000, reorder_threshold: 80000,
      cumulative_received: 350000, cumulative_dispatched: 265000, recorded_losses: 0,
      updated_at: new Date().toISOString()
    },
    {
      id: 'ds-003', depot_id: DEPOT_ID, fuel_type: 'gas',
      capacity_litres: 100000, current_stock: 45000, reorder_threshold: 20000,
      cumulative_received: 120000, cumulative_dispatched: 75000, recorded_losses: 0,
      updated_at: new Date().toISOString()
    }
  ],

  fuel_stations: [
    {
      id: STATION_ID_1, company_id: COMPANY_ID, name: 'PetroCore Station - Accra Central',
      location: 'Ring Road Central, Accra', gps_lat: 5.5600, gps_lng: -0.2057,
      manager_id: MANAGER_ID, operational_status: 'active',
      created_at: new Date('2024-01-01').toISOString()
    },
    {
      id: STATION_ID_2, company_id: COMPANY_ID, name: 'PetroCore Station - Kumasi',
      location: 'Adum, Kumasi', gps_lat: 6.6885, gps_lng: -1.6244,
      manager_id: MANAGER_ID, operational_status: 'active',
      created_at: new Date('2024-03-01').toISOString()
    }
  ],

  station_stock: [
    {
      id: 'ss-001', station_id: STATION_ID_1, fuel_type: 'petrol',
      capacity_litres: 50000, current_stock: 18000, reorder_threshold: 10000,
      cumulative_received: 150000, cumulative_sold: 132000, recorded_losses: 0,
      updated_at: new Date().toISOString()
    },
    {
      id: 'ss-002', station_id: STATION_ID_1, fuel_type: 'diesel',
      capacity_litres: 30000, current_stock: 8500, reorder_threshold: 5000,
      cumulative_received: 90000, cumulative_sold: 81500, recorded_losses: 0,
      updated_at: new Date().toISOString()
    },
    {
      id: 'ss-003', station_id: STATION_ID_2, fuel_type: 'petrol',
      capacity_litres: 40000, current_stock: 12000, reorder_threshold: 8000,
      cumulative_received: 120000, cumulative_sold: 108000, recorded_losses: 0,
      updated_at: new Date().toISOString()
    },
    {
      id: 'ss-004', station_id: STATION_ID_2, fuel_type: 'diesel',
      capacity_litres: 25000, current_stock: 6000, reorder_threshold: 4000,
      cumulative_received: 70000, cumulative_sold: 64000, recorded_losses: 0,
      updated_at: new Date().toISOString()
    }
  ],

  stock_transfers: [
    {
      id: 'st-001', company_id: COMPANY_ID, source_depot_id: DEPOT_ID,
      destination_station_id: STATION_ID_1, fuel_type: 'petrol', volume_litres: 20000,
      status: 'confirmed', initiated_by: ADMIN_ID, confirmed_by: MANAGER_ID,
      initiated_at: new Date('2026-06-10').toISOString(),
      confirmed_at: new Date('2026-06-11').toISOString()
    },
    {
      id: 'st-002', company_id: COMPANY_ID, source_depot_id: DEPOT_ID,
      destination_station_id: STATION_ID_2, fuel_type: 'petrol', volume_litres: 15000,
      status: 'in_transit', initiated_by: ADMIN_ID, confirmed_by: null,
      initiated_at: new Date('2026-06-20').toISOString(), confirmed_at: null
    }
  ],

  fuel_sales: [],

  attendance_records: [
    {
      id: 'att-001', employee_id: EMP_RECORD_2,
      clock_in: new Date('2026-06-21T08:02:00').toISOString(),
      clock_out: new Date('2026-06-21T17:05:00').toISOString(),
      gps_lat_in: 5.5600, gps_lng_in: -0.2057, gps_validated: true,
      worked_minutes: 543, overtime_minutes: 63, source: 'web'
    }
  ],

  leave_balances: [
    { employee_id: EMP_RECORD_1, leave_type: 'annual', balance_days: 22 },
    { employee_id: EMP_RECORD_1, leave_type: 'sick', balance_days: 10 },
    { employee_id: EMP_RECORD_2, leave_type: 'annual', balance_days: 18 },
    { employee_id: EMP_RECORD_2, leave_type: 'sick', balance_days: 10 },
    { employee_id: EMP_RECORD_3, leave_type: 'annual', balance_days: 20 },
    { employee_id: EMP_RECORD_3, leave_type: 'sick', balance_days: 10 }
  ],

  leave_requests: [],

  assets: [
    {
      id: 'asset-001', company_id: COMPANY_ID, asset_code: 'AST-VEH-001',
      asset_type: 'fuel_truck', serial_number: 'FT-2024-001',
      description: 'Fuel Tanker Truck 33,000L', purchase_date: '2024-01-15',
      assigned_to_employee: EMP_RECORD_1, assigned_to_department: 'Operations',
      status: 'active', created_at: new Date('2024-01-15').toISOString()
    },
    {
      id: 'asset-002', company_id: COMPANY_ID, asset_code: 'AST-EQP-001',
      asset_type: 'equipment', serial_number: 'PUMP-2024-001',
      description: 'Fuel Dispensing Pump Unit', purchase_date: '2024-01-20',
      assigned_to_employee: null, assigned_to_department: 'Operations',
      status: 'active', created_at: new Date('2024-01-20').toISOString()
    }
  ],

  notifications: [],
  audit_logs: [],
  documents: [],
  tokenDenyList: new Set()
};

// Generate 30 days of fuel sales history
const now = new Date();
for (let i = 29; i >= 0; i--) {
  const d = new Date(now);
  d.setDate(d.getDate() - i);
  const dateStr = d.toISOString().split('T')[0];
  db.fuel_sales.push(
    { id: uuidv4(), station_id: STATION_ID_1, fuel_type: 'petrol',
      volume_litres: 800 + Math.floor(Math.random() * 400), unit_price: 14.50,
      total_revenue: 0, sale_date: dateStr, pump_attendant_id: EMP_RECORD_2,
      recorded_by: MANAGER_ID, created_at: d.toISOString() },
    { id: uuidv4(), station_id: STATION_ID_1, fuel_type: 'diesel',
      volume_litres: 400 + Math.floor(Math.random() * 200), unit_price: 17.20,
      total_revenue: 0, sale_date: dateStr, pump_attendant_id: EMP_RECORD_2,
      recorded_by: MANAGER_ID, created_at: d.toISOString() },
    { id: uuidv4(), station_id: STATION_ID_2, fuel_type: 'petrol',
      volume_litres: 600 + Math.floor(Math.random() * 300), unit_price: 14.50,
      total_revenue: 0, sale_date: dateStr, pump_attendant_id: EMP_RECORD_3,
      recorded_by: MANAGER_ID, created_at: d.toISOString() }
  );
}
db.fuel_sales.forEach(s => { s.total_revenue = parseFloat((s.volume_litres * s.unit_price).toFixed(2)); });

module.exports = { db, COMPANY_ID, ADMIN_ID, MANAGER_ID, EMP_ID_1, EMP_ID_2, EMP_RECORD_1, EMP_RECORD_2, EMP_RECORD_3, DEPOT_ID, STATION_ID_1, STATION_ID_2 };
