# Construction Pro Manager

Full-stack Construction Company Management and Accounting Web Application built with **React.js + Tailwind CSS + Recharts** and **Node.js + Express + MongoDB**, deployable 100% on **Vercel Free Tier** + **MongoDB Atlas Free M0**.

## Features (All 11 Modules)
1. **Dashboard**: Total Income, Total Expenses, Today's / Weekly / Monthly Expenses, Available Cash Balance, Outstanding Payments, Active Projects, Total Labourers, Monthly P&L Chart, Project-wise Chart, Recent Transactions.
2. **Projects**: Contract value, budget, customer details, automatic project Profit & Loss.
3. **Labour & Wages**: 11 categories, Present/Absent/Half Day attendance, OT, advances, salary settlement (deducts advances & never double-counts wages).
4. **Vehicles & Lorry**: Fleet registry & 16 expense categories (Lorry/Tipper/JCB/Tractor/Excavator rent, diesel, maintenance, etc.).
5. **Materials**: 14 material categories, Paid/Partial/Unpaid credit bills, Pay Due workflow.
6. **Employee & Staff Salaries**: 7 roles, advances, monthly salary payout with duplicate-month guard.
7. **Other Company Expenses**: 14 overhead categories separated from project costs.
8. **Income Management**: Customer advances, milestone & final payments, customer outstanding balances.
9. **Daily Accounting**: Daily transaction entry with GridFS bill/receipt attachment & closing balance.
10. **Reports**: All 10 operational & financial reports with **PDF** and **Excel (.xlsx)** downloads.
11. **Settings**: Company profile, GST, logo upload, Admin/Staff user management, JSON Backup & Restore.

---

## Run Locally
1. **Configure Backend**:
   Copy `backend/.env.example` to `backend/.env` and set `MONGODB_URI` (local MongoDB or MongoDB Atlas M0) and `JWT_SECRET`.
2. **Install Dependencies**:
   ```bash
   npm --prefix backend install
   npm --prefix frontend install
   ```
3. **Start Backend & Frontend**:
   ```bash
   npm run dev:backend
   npm run dev:frontend
   ```
   Open `http://localhost:5173` and complete the first-run **Admin Setup** screen.

## Run Automated Tests
```bash
npm test
```

## Deploy Online (100% Free Tier — Vercel + MongoDB Atlas)
1. Create a free **MongoDB Atlas M0** cluster (no credit card required) and copy the connection string (`MONGODB_URI`).
2. Push this repository to **GitHub**.
3. Import the repository into **Vercel** (Hobby Free Tier).
4. In Vercel Project **Settings → Environment Variables**, add:
   - `MONGODB_URI` = your MongoDB Atlas connection string
   - `JWT_SECRET` = any long random secret string
5. Deploy! Vercel builds `frontend/dist` and serves `/api/*` via `api/index.js` automatically using `vercel.json`.
