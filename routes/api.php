<?php

use App\Http\Controllers\Api\V1\Admin\ClassFeePaymentController;
use App\Http\Controllers\Api\V1\Admin\ClassPaymentTypeController;
use App\Http\Controllers\Api\V1\Admin\DashboardController as AdminDashboardController;
use App\Http\Controllers\Api\V1\Admin\GradeController;
use App\Http\Controllers\Api\V1\Admin\SchoolClassController;
use App\Http\Controllers\Api\V1\Admin\StaffController as AdminStaffController;
use App\Http\Controllers\Api\V1\Admin\StudentController;
use App\Http\Controllers\Api\V1\Admin\SubjectController;
use App\Http\Controllers\Api\V1\Admin\TeacherController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\PublicSubmissionController;
use App\Http\Controllers\Api\V1\Student\StudentPortalController;
use App\Http\Controllers\Api\V1\SuperAdmin\ApiDocController;
use App\Http\Controllers\Api\V1\SuperAdmin\DashboardController as SuperAdminDashboardController;
use App\Http\Controllers\Api\V1\SuperAdmin\InstituteController;
use App\Http\Controllers\Api\V1\SuperAdmin\InstituteStaffController;
use App\Http\Controllers\Api\V1\SuperAdmin\OversightController;
use App\Http\Controllers\Api\V1\SuperAdmin\SubmissionController;
use App\Http\Controllers\Api\V1\Teacher\TeacherPortalController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    // Health check
    Route::get('/health', fn () => response()->json([
        'success' => true,
        'service' => 'Instivra REST API',
        'version' => '1.0.0',
        'timestamp' => now()->toISOString(),
    ]));

    // Public Institute Request Submission (from https://instivra.vercel.app/request-institute)
    Route::post('/public/institute-submissions', [PublicSubmissionController::class, 'store']);

    // Sanctum Authentication (Web + Future Mobile Apps)
    Route::prefix('auth')->group(function () {
        Route::post('/login', [AuthController::class, 'login']);

        Route::middleware('auth:sanctum')->group(function () {
            Route::get('/me', [AuthController::class, 'me']);
            Route::post('/logout', [AuthController::class, 'logout']);
            Route::post('/logout-all', [AuthController::class, 'logoutAll']);
            Route::put('/password', [AuthController::class, 'changePassword']);
        });
    });

    // =========================================================================
    // SUPER ADMIN ROUTES
    // =========================================================================
    Route::prefix('super-admin')
        ->middleware(['auth:sanctum', 'role:super_admin'])
        ->group(function () {
            Route::get('/dashboard', [SuperAdminDashboardController::class, 'index']);
            Route::get('/reports/institute-analytics', [SuperAdminDashboardController::class, 'instituteReport']);
            Route::get('/api-docs', [ApiDocController::class, 'index']);

            // Institute Onboarding Submissions
            Route::get('/submissions', [SubmissionController::class, 'index']);
            Route::get('/submissions/{submission}', [SubmissionController::class, 'show']);
            Route::get('/submissions/{submission}/prefill', [SubmissionController::class, 'prefill']);
            Route::patch('/submissions/{submission}/status', [SubmissionController::class, 'updateStatus']);
            Route::delete('/submissions/{submission}', [SubmissionController::class, 'destroy']);

            // Institutes Management & Full Drill-Down Overview
            Route::get('/institutes', [InstituteController::class, 'index']);
            Route::post('/institutes', [InstituteController::class, 'store']);
            Route::get('/institutes/{institute}', [InstituteController::class, 'show']);
            Route::get('/institutes/{institute}/overview', [InstituteController::class, 'overview']);
            Route::patch('/institutes/{institute}/toggle-block', [InstituteController::class, 'toggleBlock']);
            Route::match(['put', 'post'], '/institutes/{institute}', [InstituteController::class, 'update']);
            Route::delete('/institutes/{institute}', [InstituteController::class, 'destroy']);

            // Institute Staff (Admins & Admin-Assistants created by Super Admin)
            Route::get('/staff', [InstituteStaffController::class, 'index']);
            Route::post('/staff', [InstituteStaffController::class, 'store']);
            Route::put('/staff/{user}', [InstituteStaffController::class, 'update']);
            Route::delete('/staff/{user}', [InstituteStaffController::class, 'destroy']);

            // Platform-Wide Oversight Directory
            Route::get('/oversight/teachers', [OversightController::class, 'teachers']);
            Route::get('/oversight/classes', [OversightController::class, 'classes']);
            Route::get('/oversight/students', [OversightController::class, 'students']);
            Route::get('/oversight/payment-types', [OversightController::class, 'paymentTypes']);
            Route::get('/oversight/users', [OversightController::class, 'users']);
            Route::patch('/oversight/users/{user}/toggle-active', [OversightController::class, 'toggleUserActive']);
        });

    // =========================================================================
    // INSTITUTE ADMIN & ADMIN-ASSISTANT ROUTES (Multi-Tenant Scoped)
    // =========================================================================
    Route::prefix('admin')
        ->middleware(['auth:sanctum', 'role:admin,admin_assistant', 'institute.context'])
        ->group(function () {
            Route::get('/dashboard', [AdminDashboardController::class, 'index']);
            Route::get('/reports/income', [AdminDashboardController::class, 'incomeReport']);

            // Institute Content: Admins & Admin-Assistants (with logged-in indicator)
            Route::get('/admins', [AdminStaffController::class, 'admins']);
            Route::get('/admin-assistants', [AdminStaffController::class, 'adminAssistants']);

            // Institute Content: Subjects
            Route::get('/subjects', [SubjectController::class, 'index']);
            Route::post('/subjects', [SubjectController::class, 'store']);
            Route::put('/subjects/{subject}', [SubjectController::class, 'update']);
            Route::delete('/subjects/{subject}', [SubjectController::class, 'destroy']);

            // Institute Content: Grades
            Route::get('/grades', [GradeController::class, 'index']);
            Route::post('/grades', [GradeController::class, 'store']);
            Route::put('/grades/{grade}', [GradeController::class, 'update']);
            Route::delete('/grades/{grade}', [GradeController::class, 'destroy']);

            // Institute Content: Teachers (with live NIC & Email duplicate checks)
            Route::get('/teachers', [TeacherController::class, 'index']);
            Route::get('/teachers/check-duplicate', [TeacherController::class, 'checkDuplicate']);
            Route::post('/teachers', [TeacherController::class, 'store']);
            Route::put('/teachers/{teacher}', [TeacherController::class, 'update']);
            Route::delete('/teachers/{teacher}', [TeacherController::class, 'destroy']);

            // Institute Content: Classes (auto-generated name)
            Route::get('/classes', [SchoolClassController::class, 'index']);
            Route::post('/classes', [SchoolClassController::class, 'store']);
            Route::put('/classes/{schoolClass}', [SchoolClassController::class, 'update']);
            Route::delete('/classes/{schoolClass}', [SchoolClassController::class, 'destroy']);

            // Institute Content: Students (with live Email check, <1MB avatar upload & multi-class enrollments)
            Route::get('/students', [StudentController::class, 'index']);
            Route::get('/students/check-duplicate', [StudentController::class, 'checkDuplicate']);
            Route::post('/students', [StudentController::class, 'store']);
            Route::match(['put', 'post'], '/students/{student}', [StudentController::class, 'update']);
            Route::delete('/students/{student}', [StudentController::class, 'destroy']);

            // Class Payments: Payment Types (Full Card, Half Card, Free Card == 0)
            Route::get('/payment-types', [ClassPaymentTypeController::class, 'index']);
            Route::post('/payment-types', [ClassPaymentTypeController::class, 'store']);
            Route::put('/payment-types/{classPaymentType}', [ClassPaymentTypeController::class, 'update']);
            Route::delete('/payment-types/{classPaymentType}', [ClassPaymentTypeController::class, 'destroy']);

            // Class Payments: Class Fees (Mark Paid, Filter Paid/Unpaid, Student Payment History)
            Route::get('/class-fees/roster', [ClassFeePaymentController::class, 'roster']);
            Route::post('/class-fees/mark-paid', [ClassFeePaymentController::class, 'markPaid']);
            Route::get('/class-fees/student/{student}', [ClassFeePaymentController::class, 'studentHistory']);
            Route::delete('/class-fees/{classFeePayment}', [ClassFeePaymentController::class, 'destroy']);
        });

    // =========================================================================
    // TEACHER PORTAL ROUTES (Scoped strictly to authenticated Teacher)
    // =========================================================================
    Route::prefix('teacher')
        ->middleware(['auth:sanctum', 'role:teacher', 'institute.context'])
        ->group(function () {
            Route::get('/dashboard', [TeacherPortalController::class, 'dashboard']);
            Route::get('/reports/income', [TeacherPortalController::class, 'incomeReport']);
            Route::get('/classes', [TeacherPortalController::class, 'classes']);
            Route::get('/classes/{schoolClass}', [TeacherPortalController::class, 'classDetail']);
            Route::get('/students', [TeacherPortalController::class, 'students']);
            Route::get('/payments', [TeacherPortalController::class, 'payments']);
        });

    // =========================================================================
    // STUDENT PORTAL ROUTES (Scoped strictly to authenticated Student)
    // =========================================================================
    Route::prefix('student')
        ->middleware(['auth:sanctum', 'role:student', 'institute.context'])
        ->group(function () {
            Route::get('/dashboard', [StudentPortalController::class, 'dashboard']);
            Route::get('/classes', [StudentPortalController::class, 'classes']);
            Route::get('/payments', [StudentPortalController::class, 'payments']);
            Route::get('/profile', [StudentPortalController::class, 'profile']);
        });
});
