<?php

namespace Tests\Feature;

use Database\Seeders\UserSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class InstivraApiFlowTest extends TestCase
{
    use RefreshDatabase;

    public function test_complete_super_admin_admin_and_admin_assistant_workflow(): void
    {
        // 1. Seed Super Admin via UserSeeder
        $this->seed(UserSeeder::class);

        // 2. Public Marketing-Web submission (camelCase fields from request-institute page + CORS from localhost:3000)
        $subRes = $this->withHeaders([
            'Origin' => 'http://localhost:3000',
        ])->postJson('/api/v1/public/institute-submissions', [
            'instituteName' => 'Apex Royal Academy',
            'category' => 'Tuition Institute',
            'district' => 'Colombo',
            'instituteDescription' => 'Leading O/L and A/L academy',
            'ownerName' => 'Sanjeewa Wickramasinghe',
            'ownerNic' => '199512345678',
            'ownerEmail' => 'owner@apexroyal.lk',
            'ownerPhone' => '+94 77 123 4567',
            'estimatedClasses' => 15,
            'studentCount' => '100 - 500 Students',
        ]);
        $subRes->assertCreated()
            ->assertHeader('Access-Control-Allow-Origin', 'http://localhost:3000')
            ->assertJsonPath('data.status', 'pending');
        $submissionId = $subRes->json('data.id');

        // 3. Super Admin login with seeded Sanctum credentials
        $superLogin = $this->postJson('/api/v1/auth/login', [
            'email' => 'instivra2027@gmail.com',
            'password' => 'Instivra@#2027',
        ]);
        $superLogin->assertOk()->assertJsonPath('data.user.role', 'super_admin');
        $superToken = $superLogin->json('data.token');

        // 4. Super Admin gets Move-to-Registration prefill payload
        $prefillRes = $this->withToken($superToken)
            ->getJson("/api/v1/super-admin/submissions/{$submissionId}/prefill");
        $prefillRes->assertOk()
            ->assertJsonPath('data.name', 'Apex Royal Academy')
            ->assertJsonPath('data.owner_nic', '199512345678');

        // 5. Super Admin registers Institute + Primary Admin from submission
        $instRes = $this->withToken($superToken)->postJson('/api/v1/super-admin/institutes', [
            'submission_id' => $submissionId,
            'name' => 'Apex Royal Academy',
            'category' => 'Tuition Institute',
            'district' => 'Colombo',
            'owner_name' => 'Sanjeewa Wickramasinghe',
            'owner_nic' => '199512345678',
            'owner_email' => 'owner@apexroyal.lk',
            'owner_phone' => '+94 77 123 4567',
            'create_primary_admin' => true,
            'admin_name' => 'Sanjeewa Wickramasinghe',
            'admin_email' => 'admin@apexroyal.lk',
            'admin_password' => 'Admin@#2027',
        ]);
        $instRes->assertCreated()->assertJsonPath('data.institute.name', 'Apex Royal Academy');
        $instituteId = $instRes->json('data.institute.id');

        // Verify submission is now marked registered
        $this->withToken($superToken)
            ->getJson("/api/v1/super-admin/submissions/{$submissionId}")
            ->assertOk()
            ->assertJsonPath('data.status', 'registered');

        // 6. Super Admin adds an Admin-Assistant to the institute
        $this->withToken($superToken)->postJson('/api/v1/super-admin/staff', [
            'institute_id' => $instituteId,
            'role' => 'admin_assistant',
            'name' => 'Nimali Fernando',
            'email' => 'assistant@apexroyal.lk',
            'password' => 'Assist@#2027',
            'nic_no' => '199845678912',
            'contact_no' => '+94 76 555 4433',
        ])->assertCreated();

        // 7. Institute Admin logs in via Sanctum
        $this->app['auth']->forgetGuards();
        $adminLogin = $this->postJson('/api/v1/auth/login', [
            'email' => 'admin@apexroyal.lk',
            'password' => 'Admin@#2027',
        ]);
        $adminLogin->assertOk()->assertJsonPath('data.user.role', 'admin');
        $adminToken = $adminLogin->json('data.token');

        // Verify Admins list flags currently logged-in admin
        $this->withToken($adminToken)->getJson('/api/v1/admin/admins')
            ->assertOk()
            ->assertJsonPath('data.0.is_current_user', true);

        // 8. Admin-Assistant logs in and verifies is_current_user flag + full access
        $this->app['auth']->forgetGuards();
        $assistantLogin = $this->postJson('/api/v1/auth/login', [
            'email' => 'assistant@apexroyal.lk',
            'password' => 'Assist@#2027',
        ]);
        $assistantLogin->assertOk()->assertJsonPath('data.user.role', 'admin_assistant');
        $assistantToken = $assistantLogin->json('data.token');

        $this->withToken($assistantToken)->getJson('/api/v1/admin/admin-assistants')
            ->assertOk()
            ->assertJsonPath('data.0.is_current_user', true);

        // 9. Create Subjects and Grades
        $this->app['auth']->forgetGuards();
        $mathId = $this->withToken($adminToken)->postJson('/api/v1/admin/subjects', [
            'name' => 'Mathematics',
            'code' => 'MATH',
        ])->assertCreated()->json('data.id');

        $this->app['auth']->forgetGuards();
        $scienceId = $this->withToken($assistantToken)->postJson('/api/v1/admin/subjects', [
            'name' => 'Science',
            'code' => 'SCI',
        ])->assertCreated()->json('data.id');

        $this->app['auth']->forgetGuards();
        $grade11Id = $this->withToken($adminToken)->postJson('/api/v1/admin/grades', [
            'name' => 'Grade 11',
            'level_order' => 11,
        ])->assertCreated()->json('data.id');

        // 10. Create Teacher and verify live NIC & Email duplicate checks return existing teacher name
        $teacherId = $this->withToken($adminToken)->postJson('/api/v1/admin/teachers', [
            'title' => 'Mr',
            'full_name' => 'Kamal Perera Silva',
            'nic_no' => '199012345678',
            'contact_no' => '+94 77 111 2233',
            'email' => 'kamal@apexroyal.lk',
            'password' => 'Teacher@#2027',
            'grade_id' => $grade11Id,
            'subject_id' => $mathId,
        ])->assertCreated()->json('data.id');

        $this->withToken($adminToken)
            ->getJson('/api/v1/admin/teachers/check-duplicate?nic_no=199012345678')
            ->assertOk()
            ->assertJsonPath('data.exists', true)
            ->assertJsonPath('data.existing_teacher_name', 'Mr. Kamal Perera Silva');

        $this->withToken($adminToken)
            ->getJson('/api/v1/admin/teachers/check-duplicate?email=kamal@apexroyal.lk')
            ->assertOk()
            ->assertJsonPath('data.exists', true)
            ->assertJsonPath('data.existing_teacher_name', 'Mr. Kamal Perera Silva');

        // 11. Create 2 Classes and verify auto-generated Class Name (Grade + Subject + First & Second Name)
        $class1Res = $this->withToken($adminToken)->postJson('/api/v1/admin/classes', [
            'teacher_id' => $teacherId,
            'grade_id' => $grade11Id,
            'subject_id' => $mathId,
        ]);
        $class1Res->assertCreated()
            ->assertJsonPath('data.name', 'Grade 11 - Mathematics - Kamal Perera');
        $class1Id = $class1Res->json('data.id');

        $class2Id = $this->withToken($adminToken)->postJson('/api/v1/admin/classes', [
            'teacher_id' => $teacherId,
            'grade_id' => $grade11Id,
            'subject_id' => $scienceId,
        ])->assertCreated()
            ->assertJsonPath('data.name', 'Grade 11 - Science - Kamal Perera')
            ->json('data.id');

        // 12. Set Class Payment Types and verify Free Card is strictly 0.00
        $this->withToken($adminToken)->postJson('/api/v1/admin/payment-types', [
            'school_class_id' => $class1Id,
            'full_card_amount' => 3000,
            'half_card_amount' => 1500,
        ])->assertCreated()
            ->assertJsonPath('data.full_card_amount', '3000.00')
            ->assertJsonPath('data.half_card_amount', '1500.00')
            ->assertJsonPath('data.free_card_amount', '0.00');

        // 13. Register Student enrolled in multiple classes with <1MB avatar + reject >1MB avatar safely
        Storage::fake('public');

        // Reject oversized >1MB avatar gracefully with 422
        $oversizedAvatar = UploadedFile::fake()->create('huge.jpg', 1500, 'image/jpeg');
        $this->withToken($adminToken)->post('/api/v1/admin/students', [
            'full_name' => 'Oversized Test',
            'contact_no' => '+94 71 000 1111',
            'email' => 'oversized@student.lk',
            'password' => 'Student@#2027',
            'avatar' => $oversizedAvatar,
            'enrollments' => json_encode([
                ['school_class_id' => $class1Id, 'payment_type' => 'full_card'],
            ]),
        ], ['Accept' => 'application/json'])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['avatar']);

        // Valid <1MB PNG avatar succeeds and generates student_code + avatar_url
        $tinyPng = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==');
        $validAvatar = UploadedFile::fake()->createWithContent('student.png', $tinyPng);

        $studentRes = $this->withToken($adminToken)->post('/api/v1/admin/students', [
            'full_name' => 'Kavindi Fernando',
            'nic_no' => '',
            'contact_no' => '+94 71 999 8877',
            'email' => 'kavindi@student.lk',
            'password' => 'Student@#2027',
            'avatar' => $validAvatar,
            'enrollments' => json_encode([
                ['school_class_id' => $class1Id, 'payment_type' => 'full_card'],
                ['school_class_id' => $class2Id, 'payment_type' => 'half_card'],
            ]),
        ], ['Accept' => 'application/json']);
        $studentRes->assertCreated()
            ->assertJsonCount(2, 'data.enrollments');
        $this->assertNotEmpty($studentRes->json('data.avatar_url'));
        $this->assertNotEmpty($studentRes->json('data.student_code'));
        $studentId = $studentRes->json('data.id');

        // 13b. Class Fees: check unpaid filter, mark paid, check paid filter, check student payment history, revert
        $this->withToken($adminToken)
            ->getJson("/api/v1/admin/class-fees/roster?school_class_id={$class1Id}&billing_month=2026-12&status=unpaid")
            ->assertOk()
            ->assertJsonPath('data.summary.unpaid_count', 1)
            ->assertJsonPath('data.summary.paid_count', 0)
            ->assertJsonCount(1, 'data.students');

        $feePayRes = $this->withToken($adminToken)->postJson('/api/v1/admin/class-fees/mark-paid', [
            'school_class_id' => $class1Id,
            'student_id' => $studentId,
            'billing_month' => '2026-12',
            'payment_method' => 'cash',
            'notes' => 'Paid at counter',
        ]);
        $feePayRes->assertCreated()
            ->assertJsonPath('data.amount', '3000.00');
        $feePaymentId = $feePayRes->json('data.id');

        // Filter paid returns student, unpaid returns 0
        $this->withToken($adminToken)
            ->getJson("/api/v1/admin/class-fees/roster?school_class_id={$class1Id}&billing_month=2026-12&status=paid")
            ->assertOk()
            ->assertJsonPath('data.summary.paid_count', 1)
            ->assertJsonPath('data.summary.total_collected', '3000.00')
            ->assertJsonCount(1, 'data.students');

        $this->withToken($adminToken)
            ->getJson("/api/v1/admin/class-fees/roster?school_class_id={$class1Id}&billing_month=2026-12&status=unpaid")
            ->assertOk()
            ->assertJsonCount(0, 'data.students');

        // Student full payment history
        $this->withToken($adminToken)
            ->getJson("/api/v1/admin/class-fees/student/{$studentId}?year=2026")
            ->assertOk()
            ->assertJsonPath('data.summary.total_payments_count', 1)
            ->assertJsonPath('data.summary.total_amount_paid', '3000.00')
            ->assertJsonCount(2, 'data.class_schedules')
            ->assertJsonCount(1, 'data.payments');

        // Admin-Assistant can also access & revert if needed
        $this->app['auth']->forgetGuards();
        $this->withToken($assistantToken)
            ->deleteJson("/api/v1/admin/class-fees/{$feePaymentId}")
            ->assertOk();

        $this->withToken($assistantToken)
            ->getJson("/api/v1/admin/class-fees/roster?school_class_id={$class1Id}&billing_month=2026-12&status=unpaid")
            ->assertOk()
            ->assertJsonPath('data.summary.unpaid_count', 1);

        $this->app['auth']->forgetGuards();

        $this->withToken($adminToken)
            ->getJson('/api/v1/admin/students/check-duplicate?email=kavindi@student.lk')
            ->assertOk()
            ->assertJsonPath('data.exists', true)
            ->assertJsonPath('data.existing_student_name', 'Kavindi Fernando');

        // 14. Super Admin full visibility into everything added by the institute's admins
        $this->app['auth']->forgetGuards();
        $this->withToken($superToken)
            ->getJson("/api/v1/super-admin/institutes/{$instituteId}/overview")
            ->assertOk()
            ->assertJsonCount(1, 'data.admins')
            ->assertJsonCount(1, 'data.admin_assistants')
            ->assertJsonCount(2, 'data.subjects')
            ->assertJsonCount(1, 'data.grades')
            ->assertJsonCount(1, 'data.teachers')
            ->assertJsonCount(2, 'data.classes')
            ->assertJsonCount(1, 'data.students')
            ->assertJsonCount(1, 'data.payment_types');

        // 15. Verify unified Super Admin Oversight endpoints (Payment Types & All Users)
        $this->withToken($superToken)
            ->getJson('/api/v1/super-admin/oversight/payment-types')
            ->assertOk()
            ->assertJsonCount(1, 'data');

        $this->withToken($superToken)
            ->getJson('/api/v1/super-admin/oversight/users')
            ->assertOk()
            ->assertJsonCount(5, 'data'); // super_admin, admin, admin_assistant, teacher, student

        // Re-mark class1 paid for 2026-12 so Teacher & Student portals see a real paid record alongside an unpaid one
        $this->app['auth']->forgetGuards();
        $this->withToken($adminToken)->postJson('/api/v1/admin/class-fees/mark-paid', [
            'school_class_id' => $class1Id,
            'student_id' => $studentId,
            'billing_month' => '2026-12',
            'payment_method' => 'cash',
        ])->assertCreated();

        // 16. Teacher logs in and inspects delivered classes, students & payment analytics
        $this->app['auth']->forgetGuards();
        $teacherLogin = $this->postJson('/api/v1/auth/login', [
            'email' => 'kamal@apexroyal.lk',
            'password' => 'Teacher@#2027',
        ]);
        $teacherLogin->assertOk()->assertJsonPath('data.user.role', 'teacher');
        $teacherToken = $teacherLogin->json('data.token');

        $this->withToken($teacherToken)
            ->getJson('/api/v1/teacher/dashboard?billing_month=2026-12')
            ->assertOk()
            ->assertJsonPath('data.stats.total_classes', 2)
            ->assertJsonPath('data.stats.total_students', 1)
            ->assertJsonPath('data.stats.monthly_paid_count', 1)
            ->assertJsonPath('data.stats.monthly_unpaid_count', 1)
            ->assertJsonPath('data.stats.monthly_collected', '3000.00');

        $this->withToken($teacherToken)
            ->getJson("/api/v1/teacher/classes/{$class1Id}?billing_month=2026-12&status=paid")
            ->assertOk()
            ->assertJsonPath('data.summary.paid_count', 1)
            ->assertJsonCount(1, 'data.students');

        $this->withToken($teacherToken)
            ->getJson('/api/v1/teacher/students')
            ->assertOk()
            ->assertJsonCount(1, 'data');

        $this->withToken($teacherToken)
            ->getJson('/api/v1/teacher/payments?billing_month=2026-12')
            ->assertOk()
            ->assertJsonPath('data.summary.paid_count', 1);

        // Role isolation: Teacher cannot access Admin or Student routes
        $this->withToken($teacherToken)->getJson('/api/v1/admin/dashboard')->assertForbidden();
        $this->withToken($teacherToken)->getJson('/api/v1/student/dashboard')->assertForbidden();

        // 17. Student logs in and inspects enrolled classes, teachers, payment status & ID card profile
        $this->app['auth']->forgetGuards();
        $studentLogin = $this->postJson('/api/v1/auth/login', [
            'email' => 'kavindi@student.lk',
            'password' => 'Student@#2027',
        ]);
        $studentLogin->assertOk()->assertJsonPath('data.user.role', 'student');
        $studentToken = $studentLogin->json('data.token');

        $this->withToken($studentToken)
            ->getJson('/api/v1/student/dashboard?billing_month=2026-12')
            ->assertOk()
            ->assertJsonPath('data.stats.enrolled_classes_count', 2)
            ->assertJsonPath('data.stats.paid_this_month', 1)
            ->assertJsonPath('data.stats.unpaid_this_month', 1)
            ->assertJsonCount(2, 'data.enrolled_classes');

        $this->withToken($studentToken)
            ->getJson('/api/v1/student/classes?billing_month=2026-12')
            ->assertOk()
            ->assertJsonCount(2, 'data.classes');

        $this->withToken($studentToken)
            ->getJson('/api/v1/student/payments?year=2026')
            ->assertOk()
            ->assertJsonPath('data.summary.total_payments_count', 1)
            ->assertJsonCount(2, 'data.class_schedules');

        $this->withToken($studentToken)
            ->getJson('/api/v1/student/profile')
            ->assertOk()
            ->assertJsonPath('data.full_name', 'Kavindi Fernando');

        // Role isolation: Student cannot access Teacher or Admin routes
        $this->withToken($studentToken)->getJson('/api/v1/teacher/dashboard')->assertForbidden();
        $this->withToken($studentToken)->getJson('/api/v1/admin/dashboard')->assertForbidden();

        // 18. Verify Financial & Enrollment Analytics Reports across Admin, Teacher, and Super Admin
        // Also record a past-month (2026-11) payment to verify current vs past month comparisons
        $this->app['auth']->forgetGuards();
        $this->withToken($adminToken)->postJson('/api/v1/admin/class-fees/mark-paid', [
            'school_class_id' => $class1Id,
            'student_id' => $studentId,
            'billing_month' => '2026-11',
            'payment_method' => 'cash',
        ])->assertCreated();

        // Admin Income Report (Academy, Class-Wise with Full/Half/Free, Teacher-Wise, 12-Month Breakdown)
        $this->withToken($adminToken)
            ->getJson('/api/v1/admin/reports/income?billing_month=2026-12&year=2026')
            ->assertOk()
            ->assertJsonPath('data.summary.class_count', 2)
            ->assertJsonPath('data.summary.teacher_count', 1)
            ->assertJsonPath('data.summary.student_count', 1)
            ->assertJsonPath('data.summary.full_card_count', 1)
            ->assertJsonPath('data.summary.half_card_count', 1)
            ->assertJsonPath('data.summary.free_card_count', 0)
            ->assertJsonPath('data.summary.selected_month_income', '3000.00')
            ->assertJsonPath('data.summary.previous_month_income', '3000.00')
            ->assertJsonPath('data.summary.all_time_income', '6000.00')
            ->assertJsonCount(2, 'data.class_wise')
            ->assertJsonCount(1, 'data.teacher_wise')
            ->assertJsonCount(12, 'data.monthly_breakdown');

        // Teacher Full & Class-Wise Monthly Income Report
        $this->app['auth']->forgetGuards();
        $this->withToken($teacherToken)
            ->getJson('/api/v1/teacher/reports/income?billing_month=2026-12&year=2026')
            ->assertOk()
            ->assertJsonPath('data.summary.class_count', 2)
            ->assertJsonPath('data.summary.student_count', 1)
            ->assertJsonPath('data.summary.selected_month_income', '3000.00')
            ->assertJsonPath('data.summary.previous_month_income', '3000.00')
            ->assertJsonPath('data.summary.all_time_income', '6000.00')
            ->assertJsonCount(2, 'data.class_wise')
            ->assertJsonCount(12, 'data.monthly_breakdown');

        // Super Admin Institute-Wise Analytics Report
        $this->app['auth']->forgetGuards();
        $this->withToken($superToken)
            ->getJson("/api/v1/super-admin/reports/institute-analytics?institute_id={$instituteId}&billing_month=2026-12&year=2026")
            ->assertOk()
            ->assertJsonPath('data.summary.class_count', 2)
            ->assertJsonPath('data.summary.teacher_count', 1)
            ->assertJsonPath('data.summary.selected_month_income', '3000.00')
            ->assertJsonPath('data.summary.all_time_income', '6000.00');

        // 18b. Verify Super Admin-only API Documentation endpoint access control
        $this->flushHeaders();
        $this->app['auth']->forgetGuards();
        $this->getJson('/api/v1/super-admin/api-docs')->assertUnauthorized();

        $this->app['auth']->forgetGuards();
        $this->withToken($adminToken)->getJson('/api/v1/super-admin/api-docs')->assertForbidden();

        $this->app['auth']->forgetGuards();
        $this->withToken($assistantToken)->getJson('/api/v1/super-admin/api-docs')->assertForbidden();

        $this->app['auth']->forgetGuards();
        $this->withToken($teacherToken)->getJson('/api/v1/super-admin/api-docs')->assertForbidden();

        $this->app['auth']->forgetGuards();
        $this->withToken($studentToken)->getJson('/api/v1/super-admin/api-docs')->assertForbidden();

        $this->app['auth']->forgetGuards();
        $apiDocsRes = $this->withToken($superToken)->getJson('/api/v1/super-admin/api-docs');
        $apiDocsRes->assertOk()
            ->assertJsonPath('data.meta.title', 'Instivra API Reference')
            ->assertJsonCount(6, 'data.groups');
        $this->assertGreaterThanOrEqual(65, $apiDocsRes->json('data.meta.total_endpoints'));

        // 19. Super Admin blocks institute -> revokes active user tokens & blocks logins; unblock restores access
        $this->app['auth']->forgetGuards();
        $this->withToken($superToken)
            ->patchJson("/api/v1/super-admin/institutes/{$instituteId}/toggle-block")
            ->assertOk()
            ->assertJsonPath('data.status', 'suspended');

        // Existing admin token is revoked (401) and fresh login is rejected (403)
        $this->app['auth']->forgetGuards();
        $this->withToken($adminToken)->getJson('/api/v1/admin/dashboard')->assertUnauthorized();
        $this->postJson('/api/v1/auth/login', [
            'email' => 'admin@apexroyal.lk',
            'password' => 'Admin@#2027',
        ])->assertForbidden();

        // Unblock restores access
        $this->app['auth']->forgetGuards();
        $this->withToken($superToken)
            ->patchJson("/api/v1/super-admin/institutes/{$instituteId}/toggle-block")
            ->assertOk()
            ->assertJsonPath('data.status', 'active');

        $this->app['auth']->forgetGuards();
        $this->postJson('/api/v1/auth/login', [
            'email' => 'admin@apexroyal.lk',
            'password' => 'Admin@#2027',
        ])->assertOk();
    }
}
