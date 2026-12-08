<div align="center">

<a href="https://github.com/widushan/Institute-Management-System">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./public/images/footer-logo.png" />
    <source media="(prefers-color-scheme: light)" srcset="./public/images/instivra-logo.png" />
    <img src="./public/images/instivra-logo.png" alt="Instivra — Smart Institute & Class Management System" width="320" />
  </picture>
</a>

<h3>Smarter Management. Stronger Classes. Brighter Minds.</h3>

<p>
  <strong>The core multi-tenant Web Management Platform &amp; Versioned REST API for Instivra</strong> — built with Laravel 12, Sanctum, React, TypeScript, Tailwind CSS v4, and Filament v5 for tuition centers, academies, and private learning institutes.
</p>

<p>
  <a href="https://instivra.vercel.app/">
    <img src="https://img.shields.io/badge/Marketing%20Site-instivra.vercel.app-1FBF84?style=for-the-badge&logo=vercel&logoColor=white" alt="Marketing Site" />
  </a>
  <a href="#-versioned-rest-api-v1">
    <img src="https://img.shields.io/badge/REST%20API-v1%20Mobile%20Ready-0F2A24?style=for-the-badge&logo=laravel&logoColor=1FBF84" alt="REST API v1" />
  </a>
  <a href="#-testing--verification">
    <img src="https://img.shields.io/badge/PHPUnit-153%20Assertions%20Passing-147a55?style=for-the-badge&logo=php&logoColor=white" alt="Tests Passing" />
  </a>
</p>

<p>
  <img src="https://img.shields.io/badge/Laravel-12-FF2D20?style=flat-square&logo=laravel&logoColor=white" alt="Laravel 12" />
  <img src="https://img.shields.io/badge/PHP-8.2+-777BB4?style=flat-square&logo=php&logoColor=white" alt="PHP 8.2+" />
  <img src="https://img.shields.io/badge/Sanctum-Bearer%20Auth-1FBF84?style=flat-square&logo=laravel&logoColor=white" alt="Laravel Sanctum" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=0F2A24" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-Strict-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind%20CSS-4.0-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/Filament-v5-FDAE4B?style=flat-square&logo=laravel&logoColor=0F2A24" alt="Filament v5" />
  <img src="https://img.shields.io/badge/MySQL-8.0-4479A1?style=flat-square&logo=mysql&logoColor=white" alt="MySQL" />
</p>

<p>
  <a href="#-architecture-overview">Architecture</a> &bull;
  <a href="#-five-role-based-portals">Role Portals</a> &bull;
  <a href="#-signature-features">Signature Features</a> &bull;
  <a href="#-versioned-rest-api-v1">REST API v1</a> &bull;
  <a href="#-database-schema">Database</a> &bull;
  <a href="#-getting-started">Getting Started</a> &bull;
  <a href="#-roadmap">Roadmap</a>
</p>

</div>

---

## ✨ About Instivra Web Management System

**Instivra** is a multi-tenant SaaS Class Management System designed from the ground up to manage multiple independent academies under one roof while keeping every institute's teachers, students, classes, and fee records strictly isolated.

Instead of coupling authentication to web-only sessions, Instivra runs on a clean, **versioned Laravel Sanctum REST API (`/api/v1`)** consumed by the **React + TypeScript SPA** today and ready out-of-the-box for future **iOS & Android Mobile Apps**.

---

## 🏗️ Architecture Overview

```mermaid
flowchart LR
    MW["Marketing Web (Next.js)\ninstivra.vercel.app"] -->|"POST /api/v1/public/institute-submissions"| API
    WEB["React 19 + TypeScript SPA\n5 Role-Based Portals"] -->|"Bearer Token (Sanctum)"| API["Laravel 12 REST API\n/api/v1/*"]
    MOB["Future Mobile App\n(Flutter / React Native)"] -.->|"Same Bearer Token API"| API
    API --> SVC["AnalyticsReportService\n& Multi-Tenant Middleware"]
    SVC --> DB[("MySQL Database\n(instivra)")]
    API --> ST["Public Storage\nLogos & <1MB Avatars"]
```

---

## 👥 Five Role-Based Portals

Every user authenticates through one unified `/login` screen (with Show/Hide password toggle) and is routed automatically to their role-scoped workspace:

| Role | Route Prefix | Access Scope | Core Responsibilities |
| :--- | :--- | :--- | :--- |
| **🛡️ Super Admin** | `/super-admin/*` | Platform-Wide | Review onboarding submissions from `instivra.vercel.app/request-institute`, provision & **Block/Unblock** institutes, create Admin/Assistant credentials, inspect all institute workspaces, view global users/directory, and generate institute-wise financial reports. |
| **🏫 Institute Admin** | `/admin/*` | Single Institute (Tenant) | Manage Subjects, Grades, Teachers, Classes, Students, Payment Types, monthly Class Fees, Student ID Cards, and Academy / Class-Wise / Teacher-Wise Income Reports. |
| **🧾 Admin-Assistant** | `/admin/*` | Single Institute (Tenant) | Shares full operational institute capabilities (permission-architected for granular restriction in future phases) with active session indicators. |
| **👨‍🏫 Teacher** | `/teacher/*` | Assigned Classes Only | Track delivered classes, enrolled student counts (Full / Half / Free Cards), monthly fee collection progress, 12-month trends, and export **Full Income** & **Class-Wise Income** reports. |
| **🎓 Student** | `/student/*` | Personal Records Only | View enrolled classes, delivering teachers, 12-month Paid/Unpaid fee status & receipts, and print/download their official **Digital Student ID Card** (zero student-to-student visibility). |

---

## 🚀 Signature Features

### 1. Seamless Onboarding Pipeline & Workspace Access Control
- **Public Onboarding Webhook:** Receives live institute requests (including official logos) from `https://instivra.vercel.app/request-institute` with pre-configured CORS.
- **One-Click "Move to Registration":** Pre-fills every Institute & Primary Administrator field directly into the `+ Add Institute` registration modal and links the submission status automatically.
- **Instant Institute Block / Unblock:** Blocking an institute sets it to `suspended` and **immediately revokes all active Sanctum Bearer tokens** for every Admin, Admin-Assistant, Teacher, and Student in that institute.

### 2. Smart Academic Operations & Live Validation
- **Instant `onBlur` Duplicate Detection:** Entering a Teacher's **NIC No** or **Email** (or a Student's **Email**) validates immediately upon moving to the next field and displays the **existing Teacher / Student's name** if a conflict exists in that institute.
- **Auto-Generated Class Names:** Searchable type-to-suggest comboboxes for Teacher, Grade, and Subject automatically generate consistent class names in the format:
  `Grade - Subject - Teacher First & Second Name` (e.g., `Grade 11 - Mathematics - Kamal Perera`).
- **Multi-Class Student Enrollment:** Enroll a single student across multiple classes in one form with individual card types (**Full Card**, **Half Card**, **Free Card**).

### 3. Safe `< 1 MB` Student Avatars & Printable CR80 Student ID Cards
- **Double-Guarded Uploads:** Strict `<= 1 MB` (`JPG / PNG / WEBP`) validation on both frontend and backend, graceful `413` handling (`PostTooLargeException`), and automatic cleanup of replaced/deleted avatars.
- **Auto-Generated Official Student ID Card:** Immediately generated on student creation and accessible anytime for both Admins and Students:
  - Deep navy header with **Institute Official Logo** & serif **Institute Name**
  - Overlapping white-framed **Student Portrait Photo**
  - Auto-generated unique **Student Number** (e.g. `AA20260001`)
  - Translucent bottom-left **Institute Logo Watermark**
  - Authentic, scannable **Code 39 SVG Barcode** + **Issue Date**
  - Built-in **High-Res PNG Download (`1160×728`)** & **CR80 (`85.6mm × 54mm`) Print Layout**

### 4. Monthly Class Fees & Financial Reporting Studio
- **Class Payment Types:** Configure per-class **Full Card** and **Half Card** fees with **Free Card** strictly locked to `0.00`.
- **Class Fees Collection:** Filter any class & billing month (`YYYY-MM`) by **All / Paid / Unpaid** and **Card Type**, mark fees paid with auto-generated receipt numbers (`RCP-YYYYMM-0001`), revert mistakes, and inspect any student's **12-Month Payment Grid**.
- **Rebuilt Analytics Dashboards & Exportable Reports:**
  - **Admin / Admin-Assistant & Super Admin (Institute-Wise):** Academy Class Count, Teacher Count, Class-Wise Student Totals (**Full / Half / Free Card counts**), Academy Income, Class-Wise Income, Teacher-Wise Income across **Current Month**, **Previous Month**, **Past Months**, and **12-Month Annual Breakdown**.
  - **Teacher Portal:** Teacher Monthly Full Income Reports & Individual Class-Wise Monthly Income Reports.
  - **Export Anywhere:** One-click **Download Excel-Ready CSV** and **Branded A4 Print / Save PDF**.

---

## 🔌 Versioned REST API (`v1`)

All endpoints return a consistent JSON envelope (`{ success, message, data, meta? }`) authenticated via `Authorization: Bearer <sanctum_token>`:

| Group | Prefix | Highlights |
| :--- | :--- | :--- |
| **Public** | `/api/v1/public/*` | `POST /institute-submissions` (camelCase & snake_case + logo multipart) |
| **Auth** | `/api/v1/auth/*` | `POST /login`, `GET /me`, `POST /logout`, `POST /logout-all`, `PUT /password` |
| **Super Admin** | `/api/v1/super-admin/*` | Dashboard, Submissions & Prefill, Institutes CRUD & `toggle-block`, Staff, Oversight (`teachers`, `classes`, `students`, `payment-types`, `users`), `reports/institute-analytics` |
| **Admin / Assistant** | `/api/v1/admin/*` | Dashboard, Admins & Assistants (`is_current_user`), Subjects, Grades, Teachers & `check-duplicate`, Classes, Students & `check-duplicate`, Payment Types, Class Fees (`roster`, `mark-paid`, `student/{id}`), `reports/income` |
| **Teacher** | `/api/v1/teacher/*` | Dashboard, Classes & Class Detail Roster, Students, Payments, `reports/income` |
| **Student** | `/api/v1/student/*` | Dashboard, Enrolled Classes, 12-Month Payments & Receipts, Profile / ID Card |

---

## 🗄️ Database Schema

Core relational MySQL tables (strictly multi-tenant via `institute_id`):

- `institute_submissions` — Public onboarding requests & review workflow
- `institutes` — Registered academies, logos, owner details & `active / inactive / suspended` status
- `users` — Unified Sanctum auth accounts across all 5 roles (`super_admin`, `admin`, `admin_assistant`, `teacher`, `student`)
- `subjects` & `grades` — Per-institute academic taxonomy
- `teachers` — Teacher profiles linked to user accounts (unique per-institute `nic_no` & `email`)
- `school_classes` — Auto-named classes linking Teacher, Grade & Subject
- `class_payment_types` — Per-class Full Card, Half Card, and Free Card (`0.00`) amounts
- `students` & `student_class_enrollments` — Student profiles (`student_code`, `avatar_path`) & repeatable class-card enrollments
- `class_fee_payments` — Monthly fee transactions (`billing_month`, `receipt_no`, `payment_method`, unique per student/class/month)

---

## 🎨 Design System

Crafted to match the **Instivra** brand identity:

| Token | Hex | Usage |
| :--- | :---: | :--- |
| **Primary Emerald** | `#1FBF84` | Primary CTAs, active nav highlights, paid states |
| **Deep Forest** | `#0F2A24` | Portal sidebar, editorial headings, dark badges |
| **Soft Mint** | `#E8F8F1` | Subtle highlight cards, modal headers, analytics surfaces |
| **Royal Navy (ID Card)** | `#0A356B` | Official CR80 Student ID Card header, typography & corner accent |

- **Headings:** `Playfair Display` (Editorial Serif)
- **Interface:** `Plus Jakarta Sans` (Geometric Sans)

---

## ⚡ Getting Started

### Prerequisites
- PHP `8.2+` (with `pdo_mysql`, `intl`, `mbstring`, `zip`, `fileinfo`)
- Composer `2.x`
- Node.js `20+` & npm
- MySQL `8.0+` (e.g., XAMPP / Laragon / local MySQL server)

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/widushan/Institute-Management-System.git
cd Institute-Management-System

# 2. Install backend & frontend dependencies
composer install
npm install

# 3. Environment setup
cp .env.example .env
php artisan key:generate
```

Configure your MySQL connection in `.env`:

```env
APP_NAME=Instivra
APP_URL=http://127.0.0.1:8000

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=instivra
DB_USERNAME=root
DB_PASSWORD=
```

Create the `instivra` database in MySQL, then run migrations, seed the Super Admin, link storage, and build assets:

```bash
# 4. Run migrations, seed Super Admin & create storage symlink
php artisan migrate --seed
php artisan storage:link

# 5. Build production frontend assets
npm run build
```

### Run Development Servers

```bash
# Terminal 1 — Laravel Backend & REST API (http://127.0.0.1:8000)
php artisan serve

# Terminal 2 — Vite + React Hot Reload
npm run dev
```

### Default Seeded Super Admin (`UserSeeder`)

| Field | Value |
| :--- | :--- |
| **Login URL** | `http://127.0.0.1:8000/login` |
| **Email** | `instivra2027@gmail.com` |
| **Password** | `Instivra@#2027` |

---

## 🧪 Testing & Verification

Run the end-to-end Laravel PHPUnit feature test suite (covering all 5 roles, CORS, duplicate validation, `< 1 MB` avatar uploads, Class Fees, Financial Reports, and Institute Block/Unblock) plus strict TypeScript compilation:

```bash
# Backend Feature & Unit Tests (153 assertions)
php artisan test

# Frontend TypeScript & Vite Production Build
npx tsc --noEmit
npm run build
```

---

## 🗺️ Roadmap

- [x] **Phase 1:** Multi-tenant Core, Sanctum REST API v1, Super Admin, Admin & Admin-Assistant Portals
- [x] **Phase 2:** Safe `< 1 MB` Student Avatars, Printable/Downloadable CR80 Student ID Cards & Monthly Class Fees
- [x] **Phase 3:** Teacher Portal, Student Portal, Institute Block/Unblock, Rebuilt Dashboards & Exportable Income Reports (CSV / Print PDF)
- [ ] **Phase 4:** Real-Time Notification Center (Registration, Enrollment, Fee Receipts, Teacher Class Assignment)
- [ ] **Phase 5:** Role-Controlled Messaging & Document Sharing (Admin ⇄ Teacher bidirectional, Admin → Student & Teacher → Student one-way, Student ✖ Student blocked)
- [ ] **Phase 6:** Mobile Application (iOS & Android) powered by `/api/v1`

---

<div align="center">
  <p>Built with ❤️ for modern education institutes by <a href="https://github.com/widushan"><strong>Pasindu Widushan</strong></a></p>
</div>
