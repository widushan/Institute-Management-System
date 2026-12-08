# Instivra — Institute & Class Management System

Multi-tenant Class & Institute Management System built with **Laravel 12**, **Laravel Sanctum** (token authentication for Web & Mobile), **React + TypeScript**, **Tailwind CSS v4**, and **Filament v5**.

---

## Roles & Portals

- **Super Admin (`/super-admin/*`)**: Platform overview, institute onboarding submissions (`Move to Registration` pre-fill), institute provisioning & Block/Unblock access control, Admin & Admin-Assistant credential management, institute-wise financial & enrollment reports (CSV & Print/PDF), Global Directory, and All Users management.
- **Institute Admin & Admin-Assistant (`/admin/*`)**: Multi-tenant institute dashboard, Admins & Admin-Assistants views, Subjects, Grades, Teachers (with live duplicate NIC & Email checks), Classes (auto-generated names), Students (with `< 1MB` portrait photo upload, repeatable class enrollments, and printable/downloadable Student ID Cards with institute watermark & barcode), Class Payment Types, Class Fees (Mark Paid, Paid/Unpaid filters, 12-month student history), and Academy Income & Student Reports (CSV & Print/PDF).
- **Teacher (`/teacher/*`)**: Delivered classes, enrolled students, monthly fee payment analytics, Teacher Monthly Full Income & Class-Wise Income Reports (CSV & Print/PDF).
- **Student (`/student/*`)**: Enrolled classes with delivering teacher details, 12-month fee payment status tracker & receipts, and digital Student ID Card viewer/downloader.

---

## Local Setup

```bash
# 1. Install PHP & Node dependencies
composer install
npm install

# 2. Configure environment
cp .env.example .env
php artisan key:generate
# Update DB_DATABASE=instivra and MySQL credentials in .env

# 3. Migrate database, seed Super Admin & link storage
php artisan migrate --seed
php artisan storage:link

# 4. Build frontend assets (or run Vite dev server)
npm run build

# 5. Start servers
php artisan serve
npm run dev
```

### Default Seeded Super Admin (`UserSeeder`)
- **Email:** `instivra2027@gmail.com`
- **Password:** `Instivra@#2027`

---

## Testing

```bash
php artisan test
npx tsc --noEmit
npm run build
```
