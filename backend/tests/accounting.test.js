import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

let mongoServer;
let app;
let adminToken;
let staffToken;
let projectId;

beforeAll(async () => {
  process.env.JWT_SECRET = 'test_secret_key_123';
  process.env.NODE_ENV = 'test';
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  const connectDB = require('../src/config/db');
  await connectDB(uri);
  app = require('../src/app');
}, 60000);

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
});

describe('Construction Pro Manager — Security & Accounting Rules', () => {
  it('completes first-run Admin setup and blocks second setup', async () => {
    const statusRes = await request(app).get('/api/auth/status');
    expect(statusRes.status).toBe(200);
    expect(statusRes.body.needsSetup).toBe(true);

    const setupRes = await request(app).post('/api/auth/setup').send({
      name: 'Admin User',
      email: 'admin@cpm.in',
      password: 'password123',
      companyName: 'Apex Builders',
    });
    expect(setupRes.status).toBe(201);
    expect(setupRes.body.token).toBeTruthy();
    adminToken = setupRes.body.token;

    const secondSetup = await request(app).post('/api/auth/setup').send({
      name: 'Hacker',
      email: 'hack@cpm.in',
      password: 'password123',
    });
    expect(secondSetup.status).toBe(400);
  });

  it('enforces JWT protection and Staff vs Admin RBAC', async () => {
    const unauth = await request(app).get('/api/dashboard/summary');
    expect(unauth.status).toBe(401);

    const staffCreate = await request(app)
      .post('/api/auth/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Site Staff',
        email: 'staff@cpm.in',
        password: 'password123',
        role: 'staff',
      });
    expect(staffCreate.status).toBe(201);

    const staffLogin = await request(app).post('/api/auth/login').send({
      email: 'staff@cpm.in',
      password: 'password123',
    });
    staffToken = staffLogin.body.token;

    const staffSettings = await request(app)
      .put('/api/settings')
      .set('Authorization', `Bearer ${staffToken}`)
      .send({ companyName: 'Unauthorized' });
    expect(staffSettings.status).toBe(403);
  });

  it('tracks Project Income, Labour Attendance + Advance + Salary without double counting', async () => {
    // 1. Create Project
    const projRes = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Villa Alpha',
        location: 'Chennai',
        customerName: 'Ramesh',
        customerPhone: '9876543210',
        startDate: new Date().toISOString(),
        contractAmount: 1000000,
        budgetAllocation: 800000,
        status: 'Active',
      });
    expect(projRes.status).toBe(201);
    projectId = projRes.body._id;

    // 2. Record Project Income ₹2,00,000
    const incRes = await request(app)
      .post('/api/transactions')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        date: new Date().toISOString(),
        type: 'INCOME',
        scope: 'PROJECT',
        project: projectId,
        category: 'Customer advances',
        incomeType: 'Customer advances',
        description: 'Booking advance',
        amount: 200000,
        paymentMethod: 'Bank Transfer',
        partyName: 'Ramesh',
        sourceModule: 'INCOME',
      });
    expect(incRes.status).toBe(201);

    // 3. Create Labourer (₹1000/day) & mark Present (₹1000 earned)
    const labRes = await request(app)
      .post('/api/labour')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Karthik',
        phone: '9999999999',
        category: 'Mason',
        dailyWage: 1000,
      });
    expect(labRes.status).toBe(201);
    const labourerId = labRes.body._id;

    const attRes = await request(app)
      .post('/api/labour/attendance')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        labourer: labourerId,
        project: projectId,
        date: new Date().toISOString(),
        status: 'Present',
        overtimeHours: 0,
      });
    expect(attRes.status).toBe(201);

    // 4. Give Advance ₹400
    const advRes = await request(app)
      .post('/api/labour/payments/advance')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        labourer: labourerId,
        project: projectId,
        date: new Date().toISOString(),
        amount: 400,
        paymentMethod: 'Cash',
      });
    expect(advRes.status).toBe(201);

    // 5. Settle Salary -> Gross ₹1000 - Advance ₹400 = Net Paid ₹600
    const settleRes = await request(app)
      .post('/api/labour/payments/settle')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        labourer: labourerId,
        project: projectId,
        date: new Date().toISOString(),
        paymentMethod: 'Cash',
      });
    expect(settleRes.status).toBe(201);
    expect(settleRes.body.grossWage).toBe(1000);
    expect(settleRes.body.advanceDeducted).toBe(400);
    expect(settleRes.body.netPaid).toBe(600);

    // Dashboard Total Expenses must be ₹400 + ₹600 = ₹1000 (NOT ₹1400 or ₹2000)
    const dashRes = await request(app)
      .get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(dashRes.status).toBe(200);
    expect(dashRes.body.totalCompanyIncome).toBe(200000);
    expect(dashRes.body.totalCompanyExpenses).toBe(1000);
    expect(dashRes.body.todayExpenses).toBe(1000);
    expect(dashRes.body.weeklyExpenses).toBe(1000);
    expect(dashRes.body.monthlyExpenses).toBe(1000);
    expect(dashRes.body.availableCashBalance).toBe(199000);
  });

  it('tracks unpaid material bills separately and updates cash balance only when paid', async () => {
    const matRes = await request(app)
      .post('/api/materials')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        materialCategory: 'Cement',
        quantity: 100,
        unit: 'Bags',
        rate: 400,
        paymentStatus: 'UNPAID',
        supplierName: 'UltraTech Depot',
        invoiceNumber: 'INV-101',
        date: new Date().toISOString(),
        project: projectId,
      });
    expect(matRes.status).toBe(201);
    expect(matRes.body.totalAmount).toBe(40000);
    expect(matRes.body.balanceAmount).toBe(40000);

    // Cash balance must still be 199000; unpaidMaterialBills must be 40000
    let dash = await request(app)
      .get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(dash.body.availableCashBalance).toBe(199000);
    expect(dash.body.unpaidMaterialBills).toBe(40000);

    // Pay ₹15,000 against the bill
    const payDueRes = await request(app)
      .post(`/api/materials/${matRes.body._id}/pay`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ amount: 15000, paymentMethod: 'UPI' });
    expect(payDueRes.status).toBe(200);
    expect(payDueRes.body.paymentStatus).toBe('PARTIAL');
    expect(payDueRes.body.balanceAmount).toBe(25000);

    dash = await request(app)
      .get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(dash.body.availableCashBalance).toBe(184000);
    expect(dash.body.unpaidMaterialBills).toBe(25000);
  });

  it('prevents duplicate employee salary for the same month', async () => {
    const empRes = await request(app)
      .post('/api/employees')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Suresh',
        role: 'Site Engineer',
        monthlySalary: 35000,
      });
    expect(empRes.status).toBe(201);

    const pay1 = await request(app)
      .post('/api/employees/salaries/pay')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ employee: empRes.body._id, month: '2026-12' });
    expect(pay1.status).toBe(201);

    const pay2 = await request(app)
      .post('/api/employees/salaries/pay')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ employee: empRes.body._id, month: '2026-12' });
    expect(pay2.status).toBe(409);
  });
});
