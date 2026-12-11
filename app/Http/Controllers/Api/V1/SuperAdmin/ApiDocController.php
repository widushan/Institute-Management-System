<?php

namespace App\Http\Controllers\Api\V1\SuperAdmin;

use App\Http\Controllers\Api\V1\ApiResponse;
use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ApiDocController extends Controller
{
    use ApiResponse;

    /**
     * Return the complete Instivra REST API v1 documentation catalog with
     * Postman-ready Headers, Authorization, Query/Path examples, and Raw JSON / Form-Data bodies.
     * Strictly accessible only to authenticated Super Admin users.
     */
    public function index(Request $request): JsonResponse
    {
        $baseUrl = rtrim($request->getSchemeAndHttpHost(), '/').'/api/v1';
        $groups = $this->buildCatalog();

        $totalEndpoints = 0;
        $totalCategories = 0;
        foreach ($groups as $group) {
            foreach ($group['categories'] as $cat) {
                $totalCategories++;
                $totalEndpoints += count($cat['endpoints']);
            }
        }

        return $this->success([
            'meta' => [
                'title' => 'Instivra API Reference',
                'version' => 'v1.0',
                'base_url' => $baseUrl,
                'auth_scheme' => 'Laravel Sanctum Bearer Token',
                'auth_header' => 'Authorization: Bearer <sanctum_token>',
                'total_endpoints' => $totalEndpoints,
                'total_categories' => $totalCategories,
                'generated_at' => now()->toISOString(),
            ],
            'groups' => $groups,
        ]);
    }

    private function param(string $field, string $type, string $status, string $description, string $in = 'body'): array
    {
        return [
            'field' => $field,
            'type' => $type,
            'status' => $status,
            'in' => $in,
            'description' => $description,
        ];
    }

    private function buildAuthorizationMeta(string $auth): array
    {
        if ($auth === 'Public') {
            return [
                'type' => 'No Auth',
                'role_required' => 'Public (No login required)',
                'postman_tab' => 'Authorization → Type: No Auth',
                'header_key' => null,
                'header_value' => null,
            ];
        }

        $roleNote = match ($auth) {
            'Super Admin' => 'Super Admin token (login via POST /api/v1/auth/login with instivra2027@gmail.com)',
            'Admin / Assistant' => 'Institute Admin or Admin-Assistant token',
            'Teacher' => 'Teacher Portal token',
            'Student' => 'Student Portal token',
            default => 'Any authenticated user token (Super Admin, Admin, Assistant, Teacher, or Student)',
        };

        return [
            'type' => 'Bearer Token',
            'role_required' => $roleNote,
            'postman_tab' => 'Authorization → Type: Bearer Token → Paste data.token',
            'header_key' => 'Authorization',
            'header_value' => 'Bearer <sanctum_token>',
        ];
    }

    private function buildHeadersMeta(string $method, string $auth, string $contentType, ?array $requestExample): array
    {
        $headers = [
            [
                'key' => 'Accept',
                'value' => 'application/json',
                'required' => true,
                'note' => 'Always required so Laravel returns JSON errors & responses.',
            ],
        ];

        if ($auth !== 'Public') {
            $headers[] = [
                'key' => 'Authorization',
                'value' => 'Bearer <sanctum_token>',
                'required' => true,
                'note' => 'Auto-added by Postman when Authorization tab is set to Bearer Token.',
            ];
        }

        if ($requestExample !== null && in_array(strtoupper($method), ['POST', 'PUT', 'PATCH'], true)) {
            if ($contentType === 'multipart/form-data') {
                $headers[] = [
                    'key' => 'Content-Type',
                    'value' => 'multipart/form-data (Auto in Postman) OR application/json',
                    'required' => false,
                    'note' => 'Use Body → form-data when uploading files (let Postman set boundary), or Body → raw → JSON when omitting files.',
                ];
            } else {
                $headers[] = [
                    'key' => 'Content-Type',
                    'value' => 'application/json',
                    'required' => true,
                    'note' => 'Auto-added by Postman when Body → raw → JSON is selected.',
                ];
            }
        }

        return $headers;
    }

    private function buildBodyMode(string $method, string $contentType, ?array $requestExample): string
    {
        if ($requestExample === null || ! in_array(strtoupper($method), ['POST', 'PUT', 'PATCH'], true)) {
            return 'none';
        }

        return $contentType === 'multipart/form-data' ? 'form-data / raw (JSON)' : 'raw (JSON)';
    }

    private function endpoint(
        string $id,
        string $title,
        string $method,
        string $path,
        string $description,
        string $auth,
        array $parameters,
        int $statusCode,
        string $statusText,
        array $responseExample,
        ?array $requestExample = null,
        string $contentType = 'application/json',
        ?array $queryExample = null,
        ?array $pathExample = null,
        ?array $formDataFields = null
    ): array {
        $upperMethod = strtoupper($method);

        // Compute concrete example path with real IDs and query string for 1-click Postman paste
        $examplePath = $path;
        if ($pathExample) {
            foreach ($pathExample as $key => $val) {
                $examplePath = str_replace('{'.$key.'}', (string) $val, $examplePath);
            }
        }
        if ($queryExample && count($queryExample) > 0) {
            $examplePath .= '?'.http_build_query($queryExample);
        }

        return [
            'id' => $id,
            'title' => $title,
            'method' => $upperMethod,
            'path' => $path,
            'example_path' => $examplePath,
            'description' => $description,
            'auth' => $auth,
            'content_type' => $contentType,
            'authorization' => $this->buildAuthorizationMeta($auth),
            'headers' => $this->buildHeadersMeta($upperMethod, $auth, $contentType, $requestExample),
            'body_mode' => $this->buildBodyMode($upperMethod, $contentType, $requestExample),
            'parameters' => $parameters,
            'path_example' => $pathExample,
            'query_example' => $queryExample,
            'request_example' => $requestExample,
            'form_data_fields' => $formDataFields,
            'response_status' => $statusCode,
            'response_status_text' => $statusText,
            'response_example' => $responseExample,
        ];
    }

    private function buildCatalog(): array
    {
        return [
            // =====================================================================
            // 1. GENERAL & PUBLIC
            // =====================================================================
            [
                'id' => 'general',
                'label' => 'GENERAL & PUBLIC',
                'categories' => [
                    [
                        'id' => 'public-onboarding',
                        'title' => 'Health & Public Onboarding',
                        'subtitle' => 'Service health probe and public institute registration intake from the Instivra marketing website.',
                        'icon' => 'globe',
                        'endpoints' => [
                            $this->endpoint(
                                'health-check',
                                'API Health Check',
                                'GET',
                                '/api/v1/health',
                                'Verify API availability, service identity, version, and current server UTC timestamp.',
                                'Public',
                                [],
                                200,
                                '200 OK',
                                [
                                    'success' => true,
                                    'service' => 'Instivra REST API',
                                    'version' => '1.0.0',
                                    'timestamp' => '2026-12-11T10:30:00.000000Z',
                                ]
                            ),
                            $this->endpoint(
                                'public-institute-submission',
                                'Submit Institute Onboarding Request',
                                'POST',
                                '/api/v1/public/institute-submissions',
                                'Public intake endpoint used by https://instivra.vercel.app/request-institute. Accepts both camelCase and snake_case keys and optional multipart logo upload (max 5 MB).',
                                'Public',
                                [
                                    $this->param('institute_name', 'string', 'required', 'Institute name (also accepts camelCase instituteName).'),
                                    $this->param('category', 'string', 'optional', 'Institute type, e.g. Tuition Institute, Academy, School.'),
                                    $this->param('district', 'string', 'optional', 'District or city location of the institute.'),
                                    $this->param('institute_description', 'string', 'optional', 'Short overview of classes offered (max 2000 chars).'),
                                    $this->param('owner_name', 'string', 'required', 'Primary owner / administrator full name (or ownerName).'),
                                    $this->param('owner_nic', 'string', 'required', 'Owner National Identity Card number (or ownerNic).'),
                                    $this->param('owner_email', 'string', 'required', 'Owner contact email address (or ownerEmail).'),
                                    $this->param('owner_phone', 'string', 'required', 'Owner phone / WhatsApp number (or ownerPhone).'),
                                    $this->param('estimated_classes', 'integer', 'optional', 'Estimated active class count (1 to 10000).'),
                                    $this->param('student_count', 'string', 'optional', 'Estimated student volume band, e.g. "100 - 500 Students".'),
                                    $this->param('logo', 'file', 'optional', 'Institute logo file (png, jpg, jpeg, svg, webp; max 5 MB).'),
                                ],
                                201,
                                '201 CREATED',
                                [
                                    'success' => true,
                                    'message' => 'Institute onboarding request received successfully.',
                                    'data' => [
                                        'id' => 12,
                                        'institute_name' => 'Apex Royal Academy',
                                        'category' => 'Tuition Institute',
                                        'district' => 'Colombo',
                                        'owner_name' => 'Sanjeewa Wickramasinghe',
                                        'owner_nic' => '199512345678',
                                        'owner_email' => 'owner@apexroyal.lk',
                                        'owner_phone' => '+94 77 123 4567',
                                        'status' => 'pending',
                                    ],
                                ],
                                [
                                    'institute_name' => 'Apex Royal Academy',
                                    'category' => 'Tuition Institute',
                                    'district' => 'Colombo',
                                    'institute_description' => 'Leading O/L and A/L science and mathematics academy in Colombo.',
                                    'owner_name' => 'Sanjeewa Wickramasinghe',
                                    'owner_nic' => '199512345678',
                                    'owner_email' => 'owner@apexroyal.lk',
                                    'owner_phone' => '+94 77 123 4567',
                                    'estimated_classes' => 15,
                                    'student_count' => '100 - 500 Students',
                                ],
                                'multipart/form-data',
                                null,
                                null,
                                [
                                    ['key' => 'institute_name', 'type' => 'Text', 'value' => 'Apex Royal Academy'],
                                    ['key' => 'category', 'type' => 'Text', 'value' => 'Tuition Institute'],
                                    ['key' => 'district', 'type' => 'Text', 'value' => 'Colombo'],
                                    ['key' => 'institute_description', 'type' => 'Text', 'value' => 'Leading O/L and A/L academy'],
                                    ['key' => 'owner_name', 'type' => 'Text', 'value' => 'Sanjeewa Wickramasinghe'],
                                    ['key' => 'owner_nic', 'type' => 'Text', 'value' => '199512345678'],
                                    ['key' => 'owner_email', 'type' => 'Text', 'value' => 'owner@apexroyal.lk'],
                                    ['key' => 'owner_phone', 'type' => 'Text', 'value' => '+94 77 123 4567'],
                                    ['key' => 'estimated_classes', 'type' => 'Text', 'value' => '15'],
                                    ['key' => 'student_count', 'type' => 'Text', 'value' => '100 - 500 Students'],
                                    ['key' => 'logo', 'type' => 'File', 'value' => '<select-logo.png (optional, max 5MB)>'],
                                ]
                            ),
                        ],
                    ],
                ],
            ],

            // =====================================================================
            // 2. AUTHENTICATION
            // =====================================================================
            [
                'id' => 'authentication',
                'label' => 'AUTHENTICATION',
                'categories' => [
                    [
                        'id' => 'sanctum-auth',
                        'title' => 'Authentication (Sanctum)',
                        'subtitle' => 'Token-based login, profile inspection, session revocation, and password updates for Web & Mobile clients.',
                        'icon' => 'lock',
                        'endpoints' => [
                            $this->endpoint(
                                'auth-login',
                                'Login',
                                'POST',
                                '/api/v1/auth/login',
                                'Authenticate any Instivra role (super_admin, admin, admin_assistant, teacher, student) and issue a Laravel Sanctum Bearer token. Rejects deactivated users and suspended institutes.',
                                'Public',
                                [
                                    $this->param('email', 'string', 'required', 'Registered account email address.'),
                                    $this->param('password', 'string', 'required', 'Account password.'),
                                    $this->param('device_name', 'string', 'optional', 'Client label for Sanctum token audit (e.g. postman-client, ios-app).'),
                                ],
                                200,
                                '200 OK',
                                [
                                    'success' => true,
                                    'message' => 'Authenticated successfully.',
                                    'data' => [
                                        'token' => '1|k9xPqR7vLmN2wZa8BcDeFgHiJkLmNoPqRsTuVwXy',
                                        'token_type' => 'Bearer',
                                        'user' => [
                                            'id' => 1,
                                            'name' => 'Instivra Super Admin',
                                            'email' => 'instivra2027@gmail.com',
                                            'role' => 'super_admin',
                                            'is_active' => true,
                                            'institute_id' => null,
                                            'institute' => null,
                                            'permissions' => [
                                                'is_super_admin' => true,
                                                'can_manage_institute' => false,
                                            ],
                                        ],
                                    ],
                                ],
                                [
                                    'email' => 'instivra2027@gmail.com',
                                    'password' => 'Instivra@#2027',
                                    'device_name' => 'postman-client',
                                ]
                            ),
                            $this->endpoint(
                                'auth-me',
                                'Get Authenticated User',
                                'GET',
                                '/api/v1/auth/me',
                                'Return the currently authenticated user profile, assigned role, permissions, and attached institute workspace metadata (including logo_url).',
                                'Authenticated',
                                [],
                                200,
                                '200 OK',
                                [
                                    'success' => true,
                                    'message' => 'OK',
                                    'data' => [
                                        'user' => [
                                            'id' => 2,
                                            'name' => 'Sanjeewa Wickramasinghe',
                                            'email' => 'admin@apexroyal.lk',
                                            'role' => 'admin',
                                            'is_active' => true,
                                            'institute_id' => 1,
                                            'institute' => [
                                                'id' => 1,
                                                'name' => 'Apex Royal Academy',
                                                'slug' => 'apex-royal-academy',
                                                'category' => 'Tuition Institute',
                                                'district' => 'Colombo',
                                                'logo_url' => 'http://127.0.0.1:8000/storage/institutes/logos/apex.png',
                                                'status' => 'active',
                                            ],
                                        ],
                                    ],
                                ]
                            ),
                            $this->endpoint(
                                'auth-logout',
                                'Logout Current Device',
                                'POST',
                                '/api/v1/auth/logout',
                                'Revoke only the Sanctum access token used for the current request.',
                                'Authenticated',
                                [],
                                200,
                                '200 OK',
                                [
                                    'success' => true,
                                    'message' => 'Logged out successfully.',
                                    'data' => null,
                                ]
                            ),
                            $this->endpoint(
                                'auth-logout-all',
                                'Logout All Devices',
                                'POST',
                                '/api/v1/auth/logout-all',
                                'Revoke every active Sanctum token issued for the authenticated user across all web and mobile sessions.',
                                'Authenticated',
                                [],
                                200,
                                '200 OK',
                                [
                                    'success' => true,
                                    'message' => 'All active sessions revoked.',
                                    'data' => null,
                                ]
                            ),
                            $this->endpoint(
                                'auth-change-password',
                                'Change Password',
                                'PUT',
                                '/api/v1/auth/password',
                                'Update the authenticated user password after verifying the current password.',
                                'Authenticated',
                                [
                                    $this->param('current_password', 'string', 'required', 'Existing account password.'),
                                    $this->param('password', 'string', 'required', 'New password (minimum 8 characters).'),
                                    $this->param('password_confirmation', 'string', 'required', 'Must match the new password field.'),
                                ],
                                200,
                                '200 OK',
                                [
                                    'success' => true,
                                    'message' => 'Password updated successfully.',
                                    'data' => null,
                                ],
                                [
                                    'current_password' => 'OldPass@#2027',
                                    'password' => 'NewStrong@#2027',
                                    'password_confirmation' => 'NewStrong@#2027',
                                ]
                            ),
                        ],
                    ],
                ],
            ],

            // =====================================================================
            // 3. SUPER ADMIN API
            // =====================================================================
            [
                'id' => 'super-admin',
                'label' => 'SUPER ADMIN API',
                'categories' => [
                    [
                        'id' => 'sa-dashboard',
                        'title' => 'Dashboard, Reports & Docs',
                        'subtitle' => 'Platform-wide KPIs, institute-by-institute financial analytics, and live API specification.',
                        'icon' => 'chart',
                        'endpoints' => [
                            $this->endpoint(
                                'sa-dashboard',
                                'Platform Overview Dashboard',
                                'GET',
                                '/api/v1/super-admin/dashboard',
                                'Retrieve global platform metrics: institute counts, pending onboarding requests, total staff/teachers/classes/students, selected month vs previous month revenue, and institute breakdown.',
                                'Super Admin',
                                [
                                    $this->param('billing_month', 'string', 'optional', 'Target month in YYYY-MM format (defaults to current month).', 'query'),
                                    $this->param('year', 'integer', 'optional', 'Calendar year for 12-month trend analytics (defaults to current year).', 'query'),
                                ],
                                200,
                                '200 OK',
                                [
                                    'success' => true,
                                    'message' => 'OK',
                                    'data' => [
                                        'billing_month' => '2026-12',
                                        'previous_month' => '2026-11',
                                        'stats' => [
                                            'total_institutes' => 4,
                                            'active_institutes' => 3,
                                            'suspended_institutes' => 1,
                                            'pending_submissions' => 2,
                                            'total_teachers' => 28,
                                            'total_classes' => 42,
                                            'total_students' => 610,
                                            'selected_month_income' => '485000.00',
                                            'previous_month_income' => '452000.00',
                                            'all_time_income' => '3240000.00',
                                        ],
                                    ],
                                ],
                                null,
                                'application/json',
                                ['billing_month' => '2026-12', 'year' => 2026]
                            ),
                            $this->endpoint(
                                'sa-reports-analytics',
                                'Institute-Wise Analytics Report',
                                'GET',
                                '/api/v1/super-admin/reports/institute-analytics',
                                'Generate detailed monthly and annual financial & enrollment analytics for a specific institute (or across all institutes), including class-wise Full/Half/Free card counts and teacher-wise income.',
                                'Super Admin',
                                [
                                    $this->param('institute_id', 'integer', 'optional', 'Filter analytics to a single institute ID (omit for all institutes).', 'query'),
                                    $this->param('billing_month', 'string', 'optional', 'Target billing month in YYYY-MM format.', 'query'),
                                    $this->param('year', 'integer', 'optional', 'Target year for 12-month monthly breakdown.', 'query'),
                                ],
                                200,
                                '200 OK',
                                [
                                    'success' => true,
                                    'message' => 'OK',
                                    'data' => [
                                        'summary' => [
                                            'class_count' => 12,
                                            'teacher_count' => 8,
                                            'student_count' => 185,
                                            'full_card_count' => 140,
                                            'half_card_count' => 32,
                                            'free_card_count' => 13,
                                            'selected_month_income' => '245000.00',
                                            'previous_month_income' => '230000.00',
                                            'all_time_income' => '1640000.00',
                                        ],
                                        'class_wise' => [],
                                        'teacher_wise' => [],
                                        'monthly_breakdown' => [],
                                    ],
                                ],
                                null,
                                'application/json',
                                ['institute_id' => 1, 'billing_month' => '2026-12', 'year' => 2026]
                            ),
                            $this->endpoint(
                                'sa-api-docs',
                                'Fetch Live API Documentation Spec',
                                'GET',
                                '/api/v1/super-admin/api-docs',
                                'Returns the full structured REST API documentation schema rendered on /api-doc. Protected exclusively for authenticated Super Admin accounts.',
                                'Super Admin',
                                [],
                                200,
                                '200 OK',
                                [
                                    'success' => true,
                                    'message' => 'OK',
                                    'data' => [
                                        'meta' => [
                                            'title' => 'Instivra API Reference',
                                            'version' => 'v1.0',
                                            'total_endpoints' => 68,
                                        ],
                                        'groups' => [],
                                    ],
                                ]
                            ),
                        ],
                    ],
                    [
                        'id' => 'sa-submissions',
                        'title' => 'Onboarding Submissions',
                        'subtitle' => 'Review incoming institute registration requests from the marketing site and move approved leads to Institute Registration.',
                        'icon' => 'inbox',
                        'endpoints' => [
                            $this->endpoint(
                                'sa-submissions-index',
                                'List Submissions',
                                'GET',
                                '/api/v1/super-admin/submissions',
                                'List onboarding submissions with optional status filter and keyword search.',
                                'Super Admin',
                                [
                                    $this->param('status', 'string', 'optional', 'Filter by status: pending, reviewed, registered, rejected.', 'query'),
                                    $this->param('search', 'string', 'optional', 'Search by institute name, owner name, email, NIC, or district.', 'query'),
                                ],
                                200,
                                '200 OK',
                                [
                                    'success' => true,
                                    'message' => 'OK',
                                    'data' => [
                                        [
                                            'id' => 12,
                                            'institute_name' => 'Apex Royal Academy',
                                            'owner_name' => 'Sanjeewa Wickramasinghe',
                                            'owner_email' => 'owner@apexroyal.lk',
                                            'status' => 'pending',
                                        ],
                                    ],
                                ],
                                null,
                                'application/json',
                                ['status' => 'pending', 'search' => 'Apex']
                            ),
                            $this->endpoint(
                                'sa-submissions-show',
                                'Get Submission Details',
                                'GET',
                                '/api/v1/super-admin/submissions/{submission}',
                                'Fetch full details of a single onboarding request including uploaded logo URL.',
                                'Super Admin',
                                [
                                    $this->param('submission', 'integer', 'required', 'Submission record ID.', 'path'),
                                ],
                                200,
                                '200 OK',
                                [
                                    'success' => true,
                                    'message' => 'OK',
                                    'data' => [
                                        'id' => 12,
                                        'institute_name' => 'Apex Royal Academy',
                                        'category' => 'Tuition Institute',
                                        'district' => 'Colombo',
                                        'owner_name' => 'Sanjeewa Wickramasinghe',
                                        'owner_nic' => '199512345678',
                                        'owner_email' => 'owner@apexroyal.lk',
                                        'owner_phone' => '+94 77 123 4567',
                                        'status' => 'pending',
                                    ],
                                ],
                                null,
                                'application/json',
                                null,
                                ['submission' => 1]
                            ),
                            $this->endpoint(
                                'sa-submissions-prefill',
                                'Move to Registration Prefill',
                                'GET',
                                '/api/v1/super-admin/submissions/{submission}/prefill',
                                'Returns normalized payload mapped directly to the + Add Institute registration form fields.',
                                'Super Admin',
                                [
                                    $this->param('submission', 'integer', 'required', 'Submission record ID.', 'path'),
                                ],
                                200,
                                '200 OK',
                                [
                                    'success' => true,
                                    'message' => 'OK',
                                    'data' => [
                                        'submission_id' => 12,
                                        'name' => 'Apex Royal Academy',
                                        'category' => 'Tuition Institute',
                                        'district' => 'Colombo',
                                        'owner_name' => 'Sanjeewa Wickramasinghe',
                                        'owner_nic' => '199512345678',
                                        'owner_email' => 'owner@apexroyal.lk',
                                        'owner_phone' => '+94 77 123 4567',
                                    ],
                                ],
                                null,
                                'application/json',
                                null,
                                ['submission' => 1]
                            ),
                            $this->endpoint(
                                'sa-submissions-status',
                                'Update Submission Status',
                                'PATCH',
                                '/api/v1/super-admin/submissions/{submission}/status',
                                'Transition a submission status (e.g. pending -> reviewed or rejected) with optional reviewer notes.',
                                'Super Admin',
                                [
                                    $this->param('submission', 'integer', 'required', 'Submission record ID.', 'path'),
                                    $this->param('status', 'string', 'required', 'New status: pending, reviewed, registered, or rejected.'),
                                    $this->param('notes', 'string', 'optional', 'Internal Super Admin review note.'),
                                ],
                                200,
                                '200 OK',
                                [
                                    'success' => true,
                                    'message' => 'Submission status updated.',
                                    'data' => [
                                        'id' => 12,
                                        'status' => 'reviewed',
                                        'notes' => 'Verified owner contact via phone.',
                                    ],
                                ],
                                [
                                    'status' => 'reviewed',
                                    'notes' => 'Verified owner contact via phone.',
                                ],
                                'application/json',
                                null,
                                ['submission' => 1]
                            ),
                            $this->endpoint(
                                'sa-submissions-delete',
                                'Delete Submission',
                                'DELETE',
                                '/api/v1/super-admin/submissions/{submission}',
                                'Permanently delete a spam or rejected onboarding submission.',
                                'Super Admin',
                                [
                                    $this->param('submission', 'integer', 'required', 'Submission record ID.', 'path'),
                                ],
                                200,
                                '200 OK',
                                [
                                    'success' => true,
                                    'message' => 'Submission deleted successfully.',
                                    'data' => null,
                                ],
                                null,
                                'application/json',
                                null,
                                ['submission' => 1]
                            ),
                        ],
                    ],
                    [
                        'id' => 'sa-institutes',
                        'title' => 'Institutes Management',
                        'subtitle' => 'Register institutes with primary admin credentials, inspect full institute workspaces, and block/unblock access.',
                        'icon' => 'building',
                        'endpoints' => [
                            $this->endpoint(
                                'sa-institutes-index',
                                'List Institutes',
                                'GET',
                                '/api/v1/super-admin/institutes',
                                'Retrieve all registered institutes with workspace counts (admins, assistants, teachers, classes, students) and status.',
                                'Super Admin',
                                [
                                    $this->param('search', 'string', 'optional', 'Filter by institute name, owner, district, or category.', 'query'),
                                    $this->param('status', 'string', 'optional', 'Filter by status: active, suspended, inactive.', 'query'),
                                ],
                                200,
                                '200 OK',
                                [
                                    'success' => true,
                                    'message' => 'OK',
                                    'data' => [
                                        [
                                            'id' => 1,
                                            'name' => 'Apex Royal Academy',
                                            'category' => 'Tuition Institute',
                                            'district' => 'Colombo',
                                            'status' => 'active',
                                            'admins_count' => 1,
                                            'admin_assistants_count' => 1,
                                            'teachers_count' => 5,
                                            'classes_count' => 8,
                                            'students_count' => 120,
                                        ],
                                    ],
                                ],
                                null,
                                'application/json',
                                ['status' => 'active', 'search' => 'Apex']
                            ),
                            $this->endpoint(
                                'sa-institutes-store',
                                'Register Institute',
                                'POST',
                                '/api/v1/super-admin/institutes',
                                'Create a new institute workspace, optionally link & mark an onboarding submission as registered, and provision the Primary Admin login credentials.',
                                'Super Admin',
                                [
                                    $this->param('submission_id', 'integer', 'optional', 'Linked onboarding submission ID (marks it registered).'),
                                    $this->param('name', 'string', 'required', 'Institute display name.'),
                                    $this->param('category', 'string', 'optional', 'Institute category.'),
                                    $this->param('district', 'string', 'optional', 'District or city.'),
                                    $this->param('description', 'string', 'optional', 'Short description of the institute.'),
                                    $this->param('owner_name', 'string', 'required', 'Owner / primary contact name.'),
                                    $this->param('owner_nic', 'string', 'optional', 'Owner NIC number.'),
                                    $this->param('owner_email', 'string', 'required', 'Owner contact email.'),
                                    $this->param('owner_phone', 'string', 'required', 'Owner contact phone number.'),
                                    $this->param('logo', 'file', 'optional', 'Institute logo image (png, jpg, jpeg, svg, webp).'),
                                    $this->param('create_primary_admin', 'boolean', 'optional', 'When true, automatically provisions a primary admin user.'),
                                    $this->param('admin_name', 'string', 'required_if', 'Primary admin full name (required if create_primary_admin is true).'),
                                    $this->param('admin_email', 'string', 'required_if', 'Unique login email for the primary admin.'),
                                    $this->param('admin_password', 'string', 'required_if', 'Primary admin password (min 8 characters).'),
                                ],
                                201,
                                '201 CREATED',
                                [
                                    'success' => true,
                                    'message' => 'Institute registered successfully.',
                                    'data' => [
                                        'institute' => [
                                            'id' => 1,
                                            'name' => 'Apex Royal Academy',
                                            'status' => 'active',
                                        ],
                                        'primary_admin' => [
                                            'id' => 2,
                                            'name' => 'Sanjeewa Wickramasinghe',
                                            'email' => 'admin@apexroyal.lk',
                                            'role' => 'admin',
                                        ],
                                    ],
                                ],
                                [
                                    'submission_id' => 12,
                                    'name' => 'Apex Royal Academy',
                                    'category' => 'Tuition Institute',
                                    'district' => 'Colombo',
                                    'description' => 'Leading O/L and A/L academy.',
                                    'owner_name' => 'Sanjeewa Wickramasinghe',
                                    'owner_nic' => '199512345678',
                                    'owner_email' => 'owner@apexroyal.lk',
                                    'owner_phone' => '+94 77 123 4567',
                                    'create_primary_admin' => true,
                                    'admin_name' => 'Sanjeewa Wickramasinghe',
                                    'admin_email' => 'admin@apexroyal.lk',
                                    'admin_password' => 'Admin@#2027',
                                ],
                                'multipart/form-data',
                                null,
                                null,
                                [
                                    ['key' => 'name', 'type' => 'Text', 'value' => 'Apex Royal Academy'],
                                    ['key' => 'category', 'type' => 'Text', 'value' => 'Tuition Institute'],
                                    ['key' => 'district', 'type' => 'Text', 'value' => 'Colombo'],
                                    ['key' => 'owner_name', 'type' => 'Text', 'value' => 'Sanjeewa Wickramasinghe'],
                                    ['key' => 'owner_nic', 'type' => 'Text', 'value' => '199512345678'],
                                    ['key' => 'owner_email', 'type' => 'Text', 'value' => 'owner@apexroyal.lk'],
                                    ['key' => 'owner_phone', 'type' => 'Text', 'value' => '+94 77 123 4567'],
                                    ['key' => 'create_primary_admin', 'type' => 'Text', 'value' => '1'],
                                    ['key' => 'admin_name', 'type' => 'Text', 'value' => 'Sanjeewa Wickramasinghe'],
                                    ['key' => 'admin_email', 'type' => 'Text', 'value' => 'admin@apexroyal.lk'],
                                    ['key' => 'admin_password', 'type' => 'Text', 'value' => 'Admin@#2027'],
                                    ['key' => 'logo', 'type' => 'File', 'value' => '<select-logo.png (optional)>'],
                                ]
                            ),
                            $this->endpoint(
                                'sa-institutes-show',
                                'Get Institute Details',
                                'GET',
                                '/api/v1/super-admin/institutes/{institute}',
                                'Retrieve profile metadata and summary counts for a single institute.',
                                'Super Admin',
                                [
                                    $this->param('institute', 'integer', 'required', 'Institute ID.', 'path'),
                                ],
                                200,
                                '200 OK',
                                [
                                    'success' => true,
                                    'message' => 'OK',
                                    'data' => [
                                        'id' => 1,
                                        'name' => 'Apex Royal Academy',
                                        'status' => 'active',
                                        'logo_url' => 'http://127.0.0.1:8000/storage/institutes/logos/apex.png',
                                    ],
                                ],
                                null,
                                'application/json',
                                null,
                                ['institute' => 1]
                            ),
                            $this->endpoint(
                                'sa-institutes-overview',
                                'Full Institute Workspace Drill-Down',
                                'GET',
                                '/api/v1/super-admin/institutes/{institute}/overview',
                                'Inspect everything added inside an institute: admins, admin-assistants, subjects, grades, teachers, classes, students, and class payment types.',
                                'Super Admin',
                                [
                                    $this->param('institute', 'integer', 'required', 'Institute ID.', 'path'),
                                ],
                                200,
                                '200 OK',
                                [
                                    'success' => true,
                                    'message' => 'OK',
                                    'data' => [
                                        'institute' => ['id' => 1, 'name' => 'Apex Royal Academy'],
                                        'admins' => [],
                                        'admin_assistants' => [],
                                        'subjects' => [],
                                        'grades' => [],
                                        'teachers' => [],
                                        'classes' => [],
                                        'students' => [],
                                        'payment_types' => [],
                                    ],
                                ],
                                null,
                                'application/json',
                                null,
                                ['institute' => 1]
                            ),
                            $this->endpoint(
                                'sa-institutes-toggle-block',
                                'Block / Unblock Institute',
                                'PATCH',
                                '/api/v1/super-admin/institutes/{institute}/toggle-block',
                                'Toggle institute status between active and suspended. When blocked, all active Sanctum tokens for that institute\'s users are immediately revoked and logins are denied.',
                                'Super Admin',
                                [
                                    $this->param('institute', 'integer', 'required', 'Institute ID.', 'path'),
                                ],
                                200,
                                '200 OK',
                                [
                                    'success' => true,
                                    'message' => 'Institute has been blocked and all active sessions revoked.',
                                    'data' => [
                                        'id' => 1,
                                        'name' => 'Apex Royal Academy',
                                        'status' => 'suspended',
                                    ],
                                ],
                                null,
                                'application/json',
                                null,
                                ['institute' => 1]
                            ),
                            $this->endpoint(
                                'sa-institutes-update',
                                'Update Institute',
                                'PUT',
                                '/api/v1/super-admin/institutes/{institute}',
                                'Update institute metadata, status, or replace its logo. When uploading a new logo in Postman, send POST with form-data and include _method = PUT.',
                                'Super Admin',
                                [
                                    $this->param('institute', 'integer', 'required', 'Institute ID.', 'path'),
                                    $this->param('name', 'string', 'optional', 'Updated institute name.'),
                                    $this->param('category', 'string', 'optional', 'Updated category.'),
                                    $this->param('district', 'string', 'optional', 'Updated district.'),
                                    $this->param('owner_name', 'string', 'optional', 'Updated owner name.'),
                                    $this->param('owner_email', 'string', 'optional', 'Updated owner email.'),
                                    $this->param('owner_phone', 'string', 'optional', 'Updated owner phone.'),
                                    $this->param('status', 'string', 'optional', 'Status: active, suspended, inactive.'),
                                    $this->param('logo', 'file', 'optional', 'New logo file (png, jpg, jpeg, svg, webp).'),
                                ],
                                200,
                                '200 OK',
                                [
                                    'success' => true,
                                    'message' => 'Institute updated successfully.',
                                    'data' => [
                                        'id' => 1,
                                        'name' => 'Apex Royal Academy',
                                        'status' => 'active',
                                    ],
                                ],
                                [
                                    'name' => 'Apex Royal Academy',
                                    'category' => 'Tuition Institute',
                                    'district' => 'Colombo',
                                    'owner_name' => 'Sanjeewa Wickramasinghe',
                                    'owner_email' => 'owner@apexroyal.lk',
                                    'owner_phone' => '+94 77 123 4567',
                                    'status' => 'active',
                                ],
                                'multipart/form-data',
                                null,
                                ['institute' => 1],
                                [
                                    ['key' => '_method', 'type' => 'Text', 'value' => 'PUT (use POST request when attaching logo)'],
                                    ['key' => 'name', 'type' => 'Text', 'value' => 'Apex Royal Academy'],
                                    ['key' => 'district', 'type' => 'Text', 'value' => 'Colombo'],
                                    ['key' => 'status', 'type' => 'Text', 'value' => 'active'],
                                    ['key' => 'logo', 'type' => 'File', 'value' => '<select-new-logo.png (optional)>'],
                                ]
                            ),
                            $this->endpoint(
                                'sa-institutes-delete',
                                'Delete Institute',
                                'DELETE',
                                '/api/v1/super-admin/institutes/{institute}',
                                'Delete an institute workspace and cascade-remove its scoped data.',
                                'Super Admin',
                                [
                                    $this->param('institute', 'integer', 'required', 'Institute ID.', 'path'),
                                ],
                                200,
                                '200 OK',
                                [
                                    'success' => true,
                                    'message' => 'Institute deleted successfully.',
                                    'data' => null,
                                ],
                                null,
                                'application/json',
                                null,
                                ['institute' => 1]
                            ),
                        ],
                    ],
                    [
                        'id' => 'sa-staff',
                        'title' => 'Institute Staff Provisioning',
                        'subtitle' => 'Create and manage Institute Admins and Admin-Assistants across all registered workspaces.',
                        'icon' => 'shield',
                        'endpoints' => [
                            $this->endpoint(
                                'sa-staff-index',
                                'List Institute Staff',
                                'GET',
                                '/api/v1/super-admin/staff',
                                'List all Admins and Admin-Assistants across the platform with optional institute and role filtering.',
                                'Super Admin',
                                [
                                    $this->param('institute_id', 'integer', 'optional', 'Filter staff belonging to a specific institute.', 'query'),
                                    $this->param('role', 'string', 'optional', 'Filter by role: admin or admin_assistant.', 'query'),
                                    $this->param('search', 'string', 'optional', 'Search by name, email, or NIC.', 'query'),
                                ],
                                200,
                                '200 OK',
                                [
                                    'success' => true,
                                    'message' => 'OK',
                                    'data' => [
                                        [
                                            'id' => 3,
                                            'name' => 'Nimali Fernando',
                                            'email' => 'assistant@apexroyal.lk',
                                            'role' => 'admin_assistant',
                                            'institute_id' => 1,
                                            'is_active' => true,
                                        ],
                                    ],
                                ],
                                null,
                                'application/json',
                                ['institute_id' => 1, 'role' => 'admin_assistant']
                            ),
                            $this->endpoint(
                                'sa-staff-store',
                                'Create Admin or Admin-Assistant',
                                'POST',
                                '/api/v1/super-admin/staff',
                                'Provision a new Admin or Admin-Assistant account bound to a specific institute.',
                                'Super Admin',
                                [
                                    $this->param('institute_id', 'integer', 'required', 'Target institute ID.'),
                                    $this->param('role', 'string', 'required', 'Role: admin or admin_assistant.'),
                                    $this->param('name', 'string', 'required', 'Staff member full name.'),
                                    $this->param('email', 'string', 'required', 'Unique login email address.'),
                                    $this->param('password', 'string', 'required', 'Login password (min 8 chars).'),
                                    $this->param('nic_no', 'string', 'optional', 'NIC number.'),
                                    $this->param('contact_no', 'string', 'optional', 'Contact phone number.'),
                                ],
                                201,
                                '201 CREATED',
                                [
                                    'success' => true,
                                    'message' => 'Staff account created successfully.',
                                    'data' => [
                                        'id' => 3,
                                        'name' => 'Nimali Fernando',
                                        'email' => 'assistant@apexroyal.lk',
                                        'role' => 'admin_assistant',
                                        'institute_id' => 1,
                                    ],
                                ],
                                [
                                    'institute_id' => 1,
                                    'role' => 'admin_assistant',
                                    'name' => 'Nimali Fernando',
                                    'email' => 'assistant@apexroyal.lk',
                                    'password' => 'Assist@#2027',
                                    'nic_no' => '199845678912',
                                    'contact_no' => '+94 76 555 4433',
                                ]
                            ),
                            $this->endpoint(
                                'sa-staff-update',
                                'Update Staff Account',
                                'PUT',
                                '/api/v1/super-admin/staff/{user}',
                                'Update an Admin or Admin-Assistant profile, role, active state, or reset their password.',
                                'Super Admin',
                                [
                                    $this->param('user', 'integer', 'required', 'Staff user ID.', 'path'),
                                    $this->param('name', 'string', 'optional', 'Updated full name.'),
                                    $this->param('email', 'string', 'optional', 'Updated unique email.'),
                                    $this->param('role', 'string', 'optional', 'Role: admin or admin_assistant.'),
                                    $this->param('nic_no', 'string', 'optional', 'Updated NIC number.'),
                                    $this->param('contact_no', 'string', 'optional', 'Updated phone number.'),
                                    $this->param('password', 'string', 'optional', 'Optional new password (min 8 chars).'),
                                    $this->param('is_active', 'boolean', 'optional', 'Enable or disable account login.'),
                                ],
                                200,
                                '200 OK',
                                [
                                    'success' => true,
                                    'message' => 'Staff member updated successfully.',
                                    'data' => ['id' => 3, 'name' => 'Nimali Fernando', 'is_active' => true],
                                ],
                                [
                                    'name' => 'Nimali Fernando',
                                    'email' => 'assistant@apexroyal.lk',
                                    'role' => 'admin_assistant',
                                    'nic_no' => '199845678912',
                                    'contact_no' => '+94 76 555 4433',
                                    'is_active' => true,
                                ],
                                'application/json',
                                null,
                                ['user' => 3]
                            ),
                            $this->endpoint(
                                'sa-staff-delete',
                                'Delete Staff Account',
                                'DELETE',
                                '/api/v1/super-admin/staff/{user}',
                                'Delete an Admin or Admin-Assistant user account and revoke their tokens.',
                                'Super Admin',
                                [
                                    $this->param('user', 'integer', 'required', 'Staff user ID.', 'path'),
                                ],
                                200,
                                '200 OK',
                                [
                                    'success' => true,
                                    'message' => 'Staff account deleted successfully.',
                                    'data' => null,
                                ],
                                null,
                                'application/json',
                                null,
                                ['user' => 3]
                            ),
                        ],
                    ],
                    [
                        'id' => 'sa-oversight',
                        'title' => 'Global Oversight Directory',
                        'subtitle' => 'Read-only global inspection of every teacher, class, student, payment configuration, and user across all institutes.',
                        'icon' => 'layers',
                        'endpoints' => [
                            $this->endpoint(
                                'sa-oversight-teachers',
                                'Global Teachers Directory',
                                'GET',
                                '/api/v1/super-admin/oversight/teachers',
                                'List teachers across all institutes with optional institute and keyword filters.',
                                'Super Admin',
                                [
                                    $this->param('institute_id', 'integer', 'optional', 'Filter by institute ID.', 'query'),
                                    $this->param('search', 'string', 'optional', 'Search by teacher name, NIC, or email.', 'query'),
                                ],
                                200,
                                '200 OK',
                                [
                                    'success' => true,
                                    'message' => 'OK',
                                    'data' => [
                                        ['id' => 1, 'display_name' => 'Mr. Kamal Perera Silva', 'nic_no' => '199012345678', 'institute' => ['id' => 1, 'name' => 'Apex Royal Academy']],
                                    ],
                                ],
                                null,
                                'application/json',
                                ['institute_id' => 1, 'search' => 'Kamal']
                            ),
                            $this->endpoint(
                                'sa-oversight-classes',
                                'Global Classes Directory',
                                'GET',
                                '/api/v1/super-admin/oversight/classes',
                                'List classes across all institutes including teacher, grade, subject, and enrollment counts.',
                                'Super Admin',
                                [
                                    $this->param('institute_id', 'integer', 'optional', 'Filter by institute ID.', 'query'),
                                    $this->param('search', 'string', 'optional', 'Search by class name.', 'query'),
                                ],
                                200,
                                '200 OK',
                                [
                                    'success' => true,
                                    'message' => 'OK',
                                    'data' => [
                                        ['id' => 1, 'name' => 'Grade 11 - Mathematics - Kamal Perera', 'students_count' => 24],
                                    ],
                                ],
                                null,
                                'application/json',
                                ['institute_id' => 1, 'search' => 'Mathematics']
                            ),
                            $this->endpoint(
                                'sa-oversight-students',
                                'Global Students Directory',
                                'GET',
                                '/api/v1/super-admin/oversight/students',
                                'List students across all institutes along with their class enrollments and payment card types.',
                                'Super Admin',
                                [
                                    $this->param('institute_id', 'integer', 'optional', 'Filter by institute ID.', 'query'),
                                    $this->param('search', 'string', 'optional', 'Search by student name, code, NIC, or email.', 'query'),
                                ],
                                200,
                                '200 OK',
                                [
                                    'success' => true,
                                    'message' => 'OK',
                                    'data' => [
                                        ['id' => 1, 'student_code' => 'STU-0001', 'full_name' => 'Kavindi Fernando', 'email' => 'kavindi@student.lk'],
                                    ],
                                ],
                                null,
                                'application/json',
                                ['institute_id' => 1, 'search' => 'Kavindi']
                            ),
                            $this->endpoint(
                                'sa-oversight-payment-types',
                                'Global Class Payment Types',
                                'GET',
                                '/api/v1/super-admin/oversight/payment-types',
                                'Inspect Full Card and Half Card fee structures configured by all institutes (Free Card is always 0.00).',
                                'Super Admin',
                                [
                                    $this->param('institute_id', 'integer', 'optional', 'Filter by institute ID.', 'query'),
                                ],
                                200,
                                '200 OK',
                                [
                                    'success' => true,
                                    'message' => 'OK',
                                    'data' => [
                                        ['id' => 1, 'full_card_amount' => '3000.00', 'half_card_amount' => '1500.00', 'free_card_amount' => '0.00'],
                                    ],
                                ],
                                null,
                                'application/json',
                                ['institute_id' => 1]
                            ),
                            $this->endpoint(
                                'sa-oversight-users',
                                'All Platform Users',
                                'GET',
                                '/api/v1/super-admin/oversight/users',
                                'List every account across all 5 roles with institute affiliation, status, and last login timestamp.',
                                'Super Admin',
                                [
                                    $this->param('role', 'string', 'optional', 'Filter by role: super_admin, admin, admin_assistant, teacher, student.', 'query'),
                                    $this->param('institute_id', 'integer', 'optional', 'Filter by institute ID.', 'query'),
                                    $this->param('search', 'string', 'optional', 'Search by name or email.', 'query'),
                                ],
                                200,
                                '200 OK',
                                [
                                    'success' => true,
                                    'message' => 'OK',
                                    'data' => [
                                        ['id' => 1, 'name' => 'Instivra Super Admin', 'email' => 'instivra2027@gmail.com', 'role' => 'super_admin', 'is_active' => true],
                                    ],
                                ],
                                null,
                                'application/json',
                                ['role' => 'admin', 'institute_id' => 1]
                            ),
                            $this->endpoint(
                                'sa-oversight-toggle-active',
                                'Toggle User Active Status',
                                'PATCH',
                                '/api/v1/super-admin/oversight/users/{user}/toggle-active',
                                'Activate or deactivate any non-Super-Admin user account. Deactivating revokes all active Sanctum tokens for that user.',
                                'Super Admin',
                                [
                                    $this->param('user', 'integer', 'required', 'Target user ID.', 'path'),
                                ],
                                200,
                                '200 OK',
                                [
                                    'success' => true,
                                    'message' => 'User account status updated.',
                                    'data' => ['id' => 5, 'is_active' => false],
                                ],
                                null,
                                'application/json',
                                null,
                                ['user' => 5]
                            ),
                        ],
                    ],
                ],
            ],

            // =====================================================================
            // 4. ADMIN & ADMIN-ASSISTANT API
            // =====================================================================
            [
                'id' => 'admin-assistant',
                'label' => 'ADMIN & ASSISTANT API',
                'categories' => [
                    [
                        'id' => 'admin-dashboard-staff',
                        'title' => 'Academy Dashboard & Staff',
                        'subtitle' => 'Multi-tenant scoped academy KPIs, income reports, and logged-in staff directory.',
                        'icon' => 'chart',
                        'endpoints' => [
                            $this->endpoint(
                                'admin-dashboard',
                                'Academy Dashboard Analytics',
                                'GET',
                                '/api/v1/admin/dashboard',
                                'Retrieve academy summary: class count, teacher count, class-wise student totals (Full/Half/Free cards), current vs previous month income, and recent activity.',
                                'Admin / Assistant',
                                [
                                    $this->param('billing_month', 'string', 'optional', 'Target month in YYYY-MM format.', 'query'),
                                    $this->param('year', 'integer', 'optional', 'Target year for trend breakdown.', 'query'),
                                ],
                                200,
                                '200 OK',
                                [
                                    'success' => true,
                                    'message' => 'OK',
                                    'data' => [
                                        'billing_month' => '2026-12',
                                        'stats' => [
                                            'class_count' => 8,
                                            'teacher_count' => 5,
                                            'student_count' => 120,
                                            'selected_month_income' => '185000.00',
                                            'previous_month_income' => '172000.00',
                                        ],
                                    ],
                                ],
                                null,
                                'application/json',
                                ['billing_month' => '2026-12', 'year' => 2026]
                            ),
                            $this->endpoint(
                                'admin-reports-income',
                                'Academy Income & Card-Wise Report',
                                'GET',
                                '/api/v1/admin/reports/income',
                                'Full financial & enrollment report with academy totals, class-wise Full/Half/Free breakdown, teacher-wise income, and 12-month history (used for CSV export & A4 Print/PDF).',
                                'Admin / Assistant',
                                [
                                    $this->param('billing_month', 'string', 'optional', 'Selected billing month (YYYY-MM).', 'query'),
                                    $this->param('year', 'integer', 'optional', 'Calendar year for 12-month monthly breakdown.', 'query'),
                                ],
                                200,
                                '200 OK',
                                [
                                    'success' => true,
                                    'message' => 'OK',
                                    'data' => [
                                        'summary' => [
                                            'class_count' => 8,
                                            'teacher_count' => 5,
                                            'student_count' => 120,
                                            'full_card_count' => 95,
                                            'half_card_count' => 18,
                                            'free_card_count' => 7,
                                            'selected_month_income' => '185000.00',
                                            'previous_month_income' => '172000.00',
                                            'all_time_income' => '1120000.00',
                                        ],
                                        'class_wise' => [],
                                        'teacher_wise' => [],
                                        'monthly_breakdown' => [],
                                    ],
                                ],
                                null,
                                'application/json',
                                ['billing_month' => '2026-12', 'year' => 2026]
                            ),
                            $this->endpoint(
                                'admin-list-admins',
                                'List Institute Admins',
                                'GET',
                                '/api/v1/admin/admins',
                                'Returns all Admins assigned to this institute by the Super Admin, flagging the currently logged-in user with is_current_user: true.',
                                'Admin / Assistant',
                                [],
                                200,
                                '200 OK',
                                [
                                    'success' => true,
                                    'message' => 'OK',
                                    'data' => [
                                        ['id' => 2, 'name' => 'Sanjeewa Wickramasinghe', 'email' => 'admin@apexroyal.lk', 'role' => 'admin', 'is_current_user' => true],
                                    ],
                                ]
                            ),
                            $this->endpoint(
                                'admin-list-assistants',
                                'List Institute Admin-Assistants',
                                'GET',
                                '/api/v1/admin/admin-assistants',
                                'Returns all Admin-Assistants assigned to this institute, flagging the currently logged-in assistant with is_current_user: true.',
                                'Admin / Assistant',
                                [],
                                200,
                                '200 OK',
                                [
                                    'success' => true,
                                    'message' => 'OK',
                                    'data' => [
                                        ['id' => 3, 'name' => 'Nimali Fernando', 'email' => 'assistant@apexroyal.lk', 'role' => 'admin_assistant', 'is_current_user' => false],
                                    ],
                                ]
                            ),
                        ],
                    ],
                    [
                        'id' => 'admin-subjects-grades',
                        'title' => 'Subjects & Grades',
                        'subtitle' => 'Manage academic subjects and grade levels scoped strictly to the logged-in institute.',
                        'icon' => 'book',
                        'endpoints' => [
                            $this->endpoint(
                                'admin-subjects-index',
                                'List Subjects',
                                'GET',
                                '/api/v1/admin/subjects',
                                'Fetch all subjects defined inside the current institute.',
                                'Admin / Assistant',
                                [$this->param('search', 'string', 'optional', 'Filter by subject name or code.', 'query')],
                                200,
                                '200 OK',
                                ['success' => true, 'message' => 'OK', 'data' => [['id' => 1, 'name' => 'Mathematics', 'code' => 'MATH']]],
                                null,
                                'application/json',
                                ['search' => 'Math']
                            ),
                            $this->endpoint(
                                'admin-subjects-store',
                                'Add Subject',
                                'POST',
                                '/api/v1/admin/subjects',
                                'Create a new subject inside the current institute.',
                                'Admin / Assistant',
                                [
                                    $this->param('name', 'string', 'required', 'Unique subject name within the institute.'),
                                    $this->param('code', 'string', 'optional', 'Short subject code, e.g. MATH, SCI.'),
                                    $this->param('description', 'string', 'optional', 'Optional subject notes.'),
                                ],
                                201,
                                '201 CREATED',
                                ['success' => true, 'message' => 'Subject created successfully.', 'data' => ['id' => 1, 'name' => 'Mathematics', 'code' => 'MATH']],
                                [
                                    'name' => 'Mathematics',
                                    'code' => 'MATH',
                                    'description' => 'Ordinary & Advanced Level Mathematics',
                                ]
                            ),
                            $this->endpoint(
                                'admin-subjects-update',
                                'Update Subject',
                                'PUT',
                                '/api/v1/admin/subjects/{subject}',
                                'Update an existing institute subject.',
                                'Admin / Assistant',
                                [
                                    $this->param('subject', 'integer', 'required', 'Subject ID.', 'path'),
                                    $this->param('name', 'string', 'required', 'Updated subject name.'),
                                    $this->param('code', 'string', 'optional', 'Updated subject code.'),
                                    $this->param('description', 'string', 'optional', 'Updated description.'),
                                ],
                                200,
                                '200 OK',
                                ['success' => true, 'message' => 'Subject updated successfully.', 'data' => ['id' => 1, 'name' => 'Combined Mathematics', 'code' => 'CMATH']],
                                [
                                    'name' => 'Combined Mathematics',
                                    'code' => 'CMATH',
                                    'description' => 'Pure and Applied Combined Mathematics',
                                ],
                                'application/json',
                                null,
                                ['subject' => 1]
                            ),
                            $this->endpoint(
                                'admin-subjects-delete',
                                'Delete Subject',
                                'DELETE',
                                '/api/v1/admin/subjects/{subject}',
                                'Delete a subject belonging to the current institute.',
                                'Admin / Assistant',
                                [$this->param('subject', 'integer', 'required', 'Subject ID.', 'path')],
                                200,
                                '200 OK',
                                ['success' => true, 'message' => 'Subject deleted successfully.', 'data' => null],
                                null,
                                'application/json',
                                null,
                                ['subject' => 1]
                            ),
                            $this->endpoint(
                                'admin-grades-index',
                                'List Grades',
                                'GET',
                                '/api/v1/admin/grades',
                                'Fetch all grade levels ordered by level_order.',
                                'Admin / Assistant',
                                [$this->param('search', 'string', 'optional', 'Filter by grade name.', 'query')],
                                200,
                                '200 OK',
                                ['success' => true, 'message' => 'OK', 'data' => [['id' => 1, 'name' => 'Grade 11', 'level_order' => 11]]],
                                null,
                                'application/json',
                                ['search' => 'Grade 11']
                            ),
                            $this->endpoint(
                                'admin-grades-store',
                                'Add Grade',
                                'POST',
                                '/api/v1/admin/grades',
                                'Create a new grade level inside the current institute.',
                                'Admin / Assistant',
                                [
                                    $this->param('name', 'string', 'required', 'Grade label, e.g. Grade 11, A/L 2027.'),
                                    $this->param('level_order', 'integer', 'optional', 'Numeric sort priority.'),
                                ],
                                201,
                                '201 CREATED',
                                ['success' => true, 'message' => 'Grade created successfully.', 'data' => ['id' => 1, 'name' => 'Grade 11', 'level_order' => 11]],
                                [
                                    'name' => 'Grade 11',
                                    'level_order' => 11,
                                ]
                            ),
                            $this->endpoint(
                                'admin-grades-update',
                                'Update Grade',
                                'PUT',
                                '/api/v1/admin/grades/{grade}',
                                'Update grade label or level order.',
                                'Admin / Assistant',
                                [
                                    $this->param('grade', 'integer', 'required', 'Grade ID.', 'path'),
                                    $this->param('name', 'string', 'required', 'Updated grade label.'),
                                    $this->param('level_order', 'integer', 'optional', 'Updated sort order.'),
                                ],
                                200,
                                '200 OK',
                                ['success' => true, 'message' => 'Grade updated successfully.', 'data' => ['id' => 1, 'name' => 'Grade 11 (O/L)', 'level_order' => 11]],
                                [
                                    'name' => 'Grade 11 (O/L)',
                                    'level_order' => 11,
                                ],
                                'application/json',
                                null,
                                ['grade' => 1]
                            ),
                            $this->endpoint(
                                'admin-grades-delete',
                                'Delete Grade',
                                'DELETE',
                                '/api/v1/admin/grades/{grade}',
                                'Delete a grade belonging to the current institute.',
                                'Admin / Assistant',
                                [$this->param('grade', 'integer', 'required', 'Grade ID.', 'path')],
                                200,
                                '200 OK',
                                ['success' => true, 'message' => 'Grade deleted successfully.', 'data' => null],
                                null,
                                'application/json',
                                null,
                                ['grade' => 1]
                            ),
                        ],
                    ],
                    [
                        'id' => 'admin-teachers',
                        'title' => 'Teachers',
                        'subtitle' => 'Manage institute teachers with real-time duplicate NIC and Email validation.',
                        'icon' => 'users',
                        'endpoints' => [
                            $this->endpoint(
                                'admin-teachers-index',
                                'List Teachers',
                                'GET',
                                '/api/v1/admin/teachers',
                                'List all teachers registered under the current institute with subject details.',
                                'Admin / Assistant',
                                [$this->param('search', 'string', 'optional', 'Search by teacher name, NIC, email, or phone.', 'query')],
                                200,
                                '200 OK',
                                [
                                    'success' => true,
                                    'message' => 'OK',
                                    'data' => [
                                        ['id' => 1, 'title' => 'Mr', 'full_name' => 'Kamal Perera Silva', 'display_name' => 'Mr. Kamal Perera Silva', 'nic_no' => '199012345678', 'email' => 'kamal@apexroyal.lk'],
                                    ],
                                ],
                                null,
                                'application/json',
                                ['search' => 'Kamal']
                            ),
                            $this->endpoint(
                                'admin-teachers-duplicate',
                                'Check Duplicate Teacher (NIC / Email)',
                                'GET',
                                '/api/v1/admin/teachers/check-duplicate',
                                'Live onBlur validator ensuring no two teachers in the same institute share the same NIC number or email. Returns the existing teacher name if found.',
                                'Admin / Assistant',
                                [
                                    $this->param('nic_no', 'string', 'optional', 'NIC number to verify within the institute.', 'query'),
                                    $this->param('email', 'string', 'optional', 'Email address to verify within the institute.', 'query'),
                                    $this->param('ignore_id', 'integer', 'optional', 'Teacher ID to exclude when editing an existing teacher.', 'query'),
                                ],
                                200,
                                '200 OK',
                                [
                                    'success' => true,
                                    'message' => 'OK',
                                    'data' => [
                                        'exists' => true,
                                        'field' => 'nic_no',
                                        'existing_teacher_name' => 'Mr. Kamal Perera Silva',
                                    ],
                                ],
                                null,
                                'application/json',
                                ['nic_no' => '199012345678', 'email' => 'kamal@apexroyal.lk']
                            ),
                            $this->endpoint(
                                'admin-teachers-store',
                                'Add Teacher',
                                'POST',
                                '/api/v1/admin/teachers',
                                'Create a new teacher profile and linked Teacher Portal login account.',
                                'Admin / Assistant',
                                [
                                    $this->param('title', 'string', 'required', 'Salutation: Mr, Mrs, or Miss.'),
                                    $this->param('full_name', 'string', 'required', 'Teacher full name.'),
                                    $this->param('nic_no', 'string', 'required', 'Unique NIC number within the institute.'),
                                    $this->param('contact_no', 'string', 'required', 'Teacher contact phone number.'),
                                    $this->param('email', 'string', 'required', 'Unique login email address.'),
                                    $this->param('password', 'string', 'required', 'Initial Teacher Portal password (min 8 chars).'),
                                    $this->param('subject_id', 'integer', 'optional', 'Primary subject ID.'),
                                ],
                                201,
                                '201 CREATED',
                                [
                                    'success' => true,
                                    'message' => 'Teacher added successfully.',
                                    'data' => [
                                        'id' => 1,
                                        'title' => 'Mr',
                                        'full_name' => 'Kamal Perera Silva',
                                        'nic_no' => '199012345678',
                                        'email' => 'kamal@apexroyal.lk',
                                    ],
                                ],
                                [
                                    'title' => 'Mr',
                                    'full_name' => 'Kamal Perera Silva',
                                    'nic_no' => '199012345678',
                                    'contact_no' => '+94 77 111 2233',
                                    'email' => 'kamal@apexroyal.lk',
                                    'password' => 'Teacher@#2027',
                                    'subject_id' => 1,
                                ]
                            ),
                            $this->endpoint(
                                'admin-teachers-update',
                                'Update Teacher',
                                'PUT',
                                '/api/v1/admin/teachers/{teacher}',
                                'Update teacher contact info, NIC, email, primary subject, or reset password.',
                                'Admin / Assistant',
                                [
                                    $this->param('teacher', 'integer', 'required', 'Teacher ID.', 'path'),
                                    $this->param('title', 'string', 'optional', 'Mr, Mrs, or Miss.'),
                                    $this->param('full_name', 'string', 'optional', 'Updated full name.'),
                                    $this->param('nic_no', 'string', 'optional', 'Updated NIC.'),
                                    $this->param('contact_no', 'string', 'optional', 'Updated contact phone.'),
                                    $this->param('email', 'string', 'optional', 'Updated login email.'),
                                    $this->param('password', 'string', 'optional', 'Optional new password (min 8 chars).'),
                                    $this->param('subject_id', 'integer', 'optional', 'Updated subject ID.'),
                                ],
                                200,
                                '200 OK',
                                ['success' => true, 'message' => 'Teacher updated successfully.', 'data' => ['id' => 1, 'full_name' => 'Kamal Perera Silva']],
                                [
                                    'title' => 'Mr',
                                    'full_name' => 'Kamal Perera Silva',
                                    'nic_no' => '199012345678',
                                    'contact_no' => '+94 77 222 3344',
                                    'email' => 'kamal@apexroyal.lk',
                                    'subject_id' => 1,
                                ],
                                'application/json',
                                null,
                                ['teacher' => 1]
                            ),
                            $this->endpoint(
                                'admin-teachers-delete',
                                'Delete Teacher',
                                'DELETE',
                                '/api/v1/admin/teachers/{teacher}',
                                'Delete a teacher record and linked portal login account.',
                                'Admin / Assistant',
                                [$this->param('teacher', 'integer', 'required', 'Teacher ID.', 'path')],
                                200,
                                '200 OK',
                                ['success' => true, 'message' => 'Teacher deleted successfully.', 'data' => null],
                                null,
                                'application/json',
                                null,
                                ['teacher' => 1]
                            ),
                        ],
                    ],
                    [
                        'id' => 'admin-classes',
                        'title' => 'Classes',
                        'subtitle' => 'Create and manage classes with auto-generated naming: Grade - Subject - Teacher First & Second Name.',
                        'icon' => 'school',
                        'endpoints' => [
                            $this->endpoint(
                                'admin-classes-index',
                                'List Classes',
                                'GET',
                                '/api/v1/admin/classes',
                                'List all classes in the institute with teacher, grade, subject, payment type, and student enrollment count.',
                                'Admin / Assistant',
                                [$this->param('search', 'string', 'optional', 'Filter by class name, teacher, grade, or subject.', 'query')],
                                200,
                                '200 OK',
                                [
                                    'success' => true,
                                    'message' => 'OK',
                                    'data' => [
                                        ['id' => 1, 'name' => 'Grade 11 - Mathematics - Kamal Perera', 'students_count' => 18],
                                    ],
                                ],
                                null,
                                'application/json',
                                ['search' => 'Grade 11']
                            ),
                            $this->endpoint(
                                'admin-classes-store',
                                'Create Class',
                                'POST',
                                '/api/v1/admin/classes',
                                'Create a class by combining Teacher, Grade, and Subject. Class Name is automatically generated as "Grade - Subject - Teacher First & Second Name".',
                                'Admin / Assistant',
                                [
                                    $this->param('teacher_id', 'integer', 'required', 'Assigned teacher ID.'),
                                    $this->param('grade_id', 'integer', 'required', 'Target grade ID.'),
                                    $this->param('subject_id', 'integer', 'required', 'Target subject ID.'),
                                    $this->param('schedule_note', 'string', 'optional', 'Optional timetable note, e.g. "Saturdays 8:00 AM - 10:30 AM".'),
                                ],
                                201,
                                '201 CREATED',
                                [
                                    'success' => true,
                                    'message' => 'Class created successfully.',
                                    'data' => [
                                        'id' => 1,
                                        'name' => 'Grade 11 - Mathematics - Kamal Perera',
                                        'teacher_id' => 1,
                                        'grade_id' => 1,
                                        'subject_id' => 1,
                                    ],
                                ],
                                [
                                    'teacher_id' => 1,
                                    'grade_id' => 1,
                                    'subject_id' => 1,
                                    'schedule_note' => 'Saturdays 8:00 AM - 10:30 AM',
                                ]
                            ),
                            $this->endpoint(
                                'admin-classes-update',
                                'Update Class',
                                'PUT',
                                '/api/v1/admin/classes/{schoolClass}',
                                'Update teacher, grade, subject, or schedule note and re-compute the auto-generated class name.',
                                'Admin / Assistant',
                                [
                                    $this->param('schoolClass', 'integer', 'required', 'Class ID.', 'path'),
                                    $this->param('teacher_id', 'integer', 'required', 'Assigned teacher ID.'),
                                    $this->param('grade_id', 'integer', 'required', 'Grade ID.'),
                                    $this->param('subject_id', 'integer', 'required', 'Subject ID.'),
                                    $this->param('schedule_note', 'string', 'optional', 'Schedule note.'),
                                ],
                                200,
                                '200 OK',
                                ['success' => true, 'message' => 'Class updated successfully.', 'data' => ['id' => 1, 'name' => 'Grade 11 - Mathematics - Kamal Perera']],
                                [
                                    'teacher_id' => 1,
                                    'grade_id' => 1,
                                    'subject_id' => 1,
                                    'schedule_note' => 'Sundays 9:00 AM - 11:30 AM',
                                ],
                                'application/json',
                                null,
                                ['schoolClass' => 1]
                            ),
                            $this->endpoint(
                                'admin-classes-delete',
                                'Delete Class',
                                'DELETE',
                                '/api/v1/admin/classes/{schoolClass}',
                                'Delete a class from the institute.',
                                'Admin / Assistant',
                                [$this->param('schoolClass', 'integer', 'required', 'Class ID.', 'path')],
                                200,
                                '200 OK',
                                ['success' => true, 'message' => 'Class deleted successfully.', 'data' => null],
                                null,
                                'application/json',
                                null,
                                ['schoolClass' => 1]
                            ),
                        ],
                    ],
                    [
                        'id' => 'admin-students',
                        'title' => 'Students & Multi-Class Enrollment',
                        'subtitle' => 'Register students with < 1 MB avatar upload, auto-generated Student ID codes, duplicate email checks, and multi-class payment cards.',
                        'icon' => 'graduation',
                        'endpoints' => [
                            $this->endpoint(
                                'admin-students-index',
                                'List Students',
                                'GET',
                                '/api/v1/admin/students',
                                'List all students in the institute with their generated student_code, avatar_url, and enrolled classes with card types.',
                                'Admin / Assistant',
                                [$this->param('search', 'string', 'optional', 'Search by name, student code, NIC, email, or phone.', 'query')],
                                200,
                                '200 OK',
                                [
                                    'success' => true,
                                    'message' => 'OK',
                                    'data' => [
                                        [
                                            'id' => 1,
                                            'student_code' => 'STU-0001',
                                            'full_name' => 'Kavindi Fernando',
                                            'email' => 'kavindi@student.lk',
                                            'avatar_url' => 'http://127.0.0.1:8000/storage/students/avatars/kavindi.png',
                                            'enrollments' => [
                                                ['school_class_id' => 1, 'payment_type' => 'full_card'],
                                            ],
                                        ],
                                    ],
                                ],
                                null,
                                'application/json',
                                ['search' => 'Kavindi']
                            ),
                            $this->endpoint(
                                'admin-students-duplicate',
                                'Check Duplicate Student Email',
                                'GET',
                                '/api/v1/admin/students/check-duplicate',
                                'Live onBlur validator preventing duplicate student emails within the same institute. Returns existing_student_name when matched.',
                                'Admin / Assistant',
                                [
                                    $this->param('email', 'string', 'required', 'Student email to verify.', 'query'),
                                    $this->param('ignore_id', 'integer', 'optional', 'Student ID to exclude during edit.', 'query'),
                                ],
                                200,
                                '200 OK',
                                [
                                    'success' => true,
                                    'message' => 'OK',
                                    'data' => [
                                        'exists' => true,
                                        'existing_student_name' => 'Kavindi Fernando',
                                    ],
                                ],
                                null,
                                'application/json',
                                ['email' => 'kavindi@student.lk']
                            ),
                            $this->endpoint(
                                'admin-students-store',
                                'Register Student',
                                'POST',
                                '/api/v1/admin/students',
                                'Register a student with optional < 1 MB avatar image, generate a unique Student ID code (STU-XXXX), provision Student Portal credentials, and attach multiple class enrollments with Full/Half/Free Card types.',
                                'Admin / Assistant',
                                [
                                    $this->param('full_name', 'string', 'required', 'Student full name.'),
                                    $this->param('nic_no', 'string', 'optional', 'Optional NIC number.'),
                                    $this->param('contact_no', 'string', 'required', 'Student or guardian contact number.'),
                                    $this->param('email', 'string', 'required', 'Unique Student Portal login email.'),
                                    $this->param('password', 'string', 'required', 'Student Portal password (min 8 chars).'),
                                    $this->param('avatar', 'file', 'optional', 'Student photo (jpg, jpeg, png, webp; strictly <= 1024 KB / 1 MB).'),
                                    $this->param('enrollments', 'array', 'required', 'Array (or JSON string in multipart) of { school_class_id, payment_type: full_card | half_card | free_card }.'),
                                ],
                                201,
                                '201 CREATED',
                                [
                                    'success' => true,
                                    'message' => 'Student registered successfully.',
                                    'data' => [
                                        'id' => 1,
                                        'student_code' => 'STU-0001',
                                        'full_name' => 'Kavindi Fernando',
                                        'avatar_url' => 'http://127.0.0.1:8000/storage/students/avatars/kavindi.png',
                                        'enrollments' => [
                                            ['school_class_id' => 1, 'payment_type' => 'full_card'],
                                            ['school_class_id' => 2, 'payment_type' => 'half_card'],
                                        ],
                                    ],
                                ],
                                [
                                    'full_name' => 'Kavindi Fernando',
                                    'nic_no' => '',
                                    'contact_no' => '+94 71 999 8877',
                                    'email' => 'kavindi@student.lk',
                                    'password' => 'Student@#2027',
                                    'enrollments' => [
                                        ['school_class_id' => 1, 'payment_type' => 'full_card'],
                                        ['school_class_id' => 2, 'payment_type' => 'half_card'],
                                    ],
                                ],
                                'multipart/form-data',
                                null,
                                null,
                                [
                                    ['key' => 'full_name', 'type' => 'Text', 'value' => 'Kavindi Fernando'],
                                    ['key' => 'nic_no', 'type' => 'Text', 'value' => ''],
                                    ['key' => 'contact_no', 'type' => 'Text', 'value' => '+94 71 999 8877'],
                                    ['key' => 'email', 'type' => 'Text', 'value' => 'kavindi@student.lk'],
                                    ['key' => 'password', 'type' => 'Text', 'value' => 'Student@#2027'],
                                    ['key' => 'enrollments', 'type' => 'Text', 'value' => '[{"school_class_id":1,"payment_type":"full_card"},{"school_class_id":2,"payment_type":"half_card"}]'],
                                    ['key' => 'avatar', 'type' => 'File', 'value' => '<select-photo.png (optional, <= 1MB)>'],
                                ]
                            ),
                            $this->endpoint(
                                'admin-students-update',
                                'Update Student',
                                'PUT',
                                '/api/v1/admin/students/{student}',
                                'Update student details, replace avatar (< 1 MB), reset password, or sync multi-class enrollments. When uploading an avatar in Postman, use POST with form-data and _method = PUT.',
                                'Admin / Assistant',
                                [
                                    $this->param('student', 'integer', 'required', 'Student ID.', 'path'),
                                    $this->param('full_name', 'string', 'optional', 'Updated full name.'),
                                    $this->param('nic_no', 'string', 'optional', 'Updated NIC number.'),
                                    $this->param('contact_no', 'string', 'optional', 'Updated contact phone.'),
                                    $this->param('email', 'string', 'optional', 'Updated email.'),
                                    $this->param('password', 'string', 'optional', 'Optional new password.'),
                                    $this->param('avatar', 'file', 'optional', 'Replacement photo (<= 1 MB).'),
                                    $this->param('enrollments', 'array', 'optional', 'Updated class enrollment list.'),
                                ],
                                200,
                                '200 OK',
                                ['success' => true, 'message' => 'Student updated successfully.', 'data' => ['id' => 1, 'student_code' => 'STU-0001', 'full_name' => 'Kavindi Fernando']],
                                [
                                    'full_name' => 'Kavindi Fernando',
                                    'nic_no' => '',
                                    'contact_no' => '+94 71 888 7766',
                                    'email' => 'kavindi@student.lk',
                                    'enrollments' => [
                                        ['school_class_id' => 1, 'payment_type' => 'full_card'],
                                        ['school_class_id' => 2, 'payment_type' => 'free_card'],
                                    ],
                                ],
                                'multipart/form-data',
                                null,
                                ['student' => 1],
                                [
                                    ['key' => '_method', 'type' => 'Text', 'value' => 'PUT (use POST request when attaching avatar)'],
                                    ['key' => 'full_name', 'type' => 'Text', 'value' => 'Kavindi Fernando'],
                                    ['key' => 'contact_no', 'type' => 'Text', 'value' => '+94 71 888 7766'],
                                    ['key' => 'email', 'type' => 'Text', 'value' => 'kavindi@student.lk'],
                                    ['key' => 'enrollments', 'type' => 'Text', 'value' => '[{"school_class_id":1,"payment_type":"full_card"}]'],
                                    ['key' => 'avatar', 'type' => 'File', 'value' => '<select-photo.png (optional, <= 1MB)>'],
                                ]
                            ),
                            $this->endpoint(
                                'admin-students-delete',
                                'Delete Student',
                                'DELETE',
                                '/api/v1/admin/students/{student}',
                                'Remove a student, their enrollments, stored avatar, and portal login.',
                                'Admin / Assistant',
                                [$this->param('student', 'integer', 'required', 'Student ID.', 'path')],
                                200,
                                '200 OK',
                                ['success' => true, 'message' => 'Student deleted successfully.', 'data' => null],
                                null,
                                'application/json',
                                null,
                                ['student' => 1]
                            ),
                        ],
                    ],
                    [
                        'id' => 'admin-payments',
                        'title' => 'Payment Types & Class Fees',
                        'subtitle' => 'Configure per-class Full/Half card fees, mark monthly class fee payments, filter Paid/Unpaid students, and audit 12-month histories.',
                        'icon' => 'credit-card',
                        'endpoints' => [
                            $this->endpoint(
                                'admin-payment-types-index',
                                'List Class Payment Types',
                                'GET',
                                '/api/v1/admin/payment-types',
                                'Fetch configured Full Card and Half Card fees for institute classes (Free Card is automatically 0.00).',
                                'Admin / Assistant',
                                [],
                                200,
                                '200 OK',
                                [
                                    'success' => true,
                                    'message' => 'OK',
                                    'data' => [
                                        ['id' => 1, 'school_class_id' => 1, 'full_card_amount' => '3000.00', 'half_card_amount' => '1500.00', 'free_card_amount' => '0.00'],
                                    ],
                                ]
                            ),
                            $this->endpoint(
                                'admin-payment-types-store',
                                'Set Class Payment Type',
                                'POST',
                                '/api/v1/admin/payment-types',
                                'Assign Full Card and Half Card monthly fee amounts for a class. Free Card is stored as 0.00.',
                                'Admin / Assistant',
                                [
                                    $this->param('school_class_id', 'integer', 'required', 'Class ID (must not already have a payment type).'),
                                    $this->param('full_card_amount', 'decimal', 'required', 'Monthly fee in LKR for Full Card students.'),
                                    $this->param('half_card_amount', 'decimal', 'required', 'Monthly fee in LKR for Half Card students.'),
                                ],
                                201,
                                '201 CREATED',
                                [
                                    'success' => true,
                                    'message' => 'Class payment type saved.',
                                    'data' => ['id' => 1, 'school_class_id' => 1, 'full_card_amount' => '3000.00', 'half_card_amount' => '1500.00', 'free_card_amount' => '0.00'],
                                ],
                                [
                                    'school_class_id' => 1,
                                    'full_card_amount' => 3000,
                                    'half_card_amount' => 1500,
                                ]
                            ),
                            $this->endpoint(
                                'admin-payment-types-update',
                                'Update Class Payment Type',
                                'PUT',
                                '/api/v1/admin/payment-types/{classPaymentType}',
                                'Modify Full Card or Half Card monthly fee amounts for a class.',
                                'Admin / Assistant',
                                [
                                    $this->param('classPaymentType', 'integer', 'required', 'Payment Type record ID.', 'path'),
                                    $this->param('full_card_amount', 'decimal', 'required', 'Updated Full Card fee.'),
                                    $this->param('half_card_amount', 'decimal', 'required', 'Updated Half Card fee.'),
                                ],
                                200,
                                '200 OK',
                                ['success' => true, 'message' => 'Class payment type updated.', 'data' => ['id' => 1, 'full_card_amount' => '3500.00', 'half_card_amount' => '1750.00']],
                                [
                                    'full_card_amount' => 3500,
                                    'half_card_amount' => 1750,
                                ],
                                'application/json',
                                null,
                                ['classPaymentType' => 1]
                            ),
                            $this->endpoint(
                                'admin-payment-types-delete',
                                'Delete Class Payment Type',
                                'DELETE',
                                '/api/v1/admin/payment-types/{classPaymentType}',
                                'Remove a class payment configuration.',
                                'Admin / Assistant',
                                [$this->param('classPaymentType', 'integer', 'required', 'Payment Type record ID.', 'path')],
                                200,
                                '200 OK',
                                ['success' => true, 'message' => 'Class payment type deleted.', 'data' => null],
                                null,
                                'application/json',
                                null,
                                ['classPaymentType' => 1]
                            ),
                            $this->endpoint(
                                'admin-class-fees-roster',
                                'Class Monthly Fee Roster',
                                'GET',
                                '/api/v1/admin/class-fees/roster',
                                'Fetch students enrolled in a class for a given billing month, filterable by Paid / Unpaid / All status, with total collected & pending summary.',
                                'Admin / Assistant',
                                [
                                    $this->param('school_class_id', 'integer', 'required', 'Class ID to inspect.', 'query'),
                                    $this->param('billing_month', 'string', 'optional', 'Billing month in YYYY-MM format (defaults to current month).', 'query'),
                                    $this->param('status', 'string', 'optional', 'Filter students: all, paid, or unpaid.', 'query'),
                                    $this->param('search', 'string', 'optional', 'Search by student name or code.', 'query'),
                                ],
                                200,
                                '200 OK',
                                [
                                    'success' => true,
                                    'message' => 'OK',
                                    'data' => [
                                        'billing_month' => '2026-12',
                                        'summary' => [
                                            'total_students' => 24,
                                            'paid_count' => 18,
                                            'unpaid_count' => 6,
                                            'total_collected' => '51000.00',
                                        ],
                                        'students' => [
                                            ['student_id' => 1, 'student_code' => 'STU-0001', 'full_name' => 'Kavindi Fernando', 'payment_type' => 'full_card', 'due_amount' => '3000.00', 'is_paid' => true],
                                        ],
                                    ],
                                ],
                                null,
                                'application/json',
                                [
                                    'school_class_id' => 1,
                                    'billing_month' => '2026-12',
                                    'status' => 'unpaid',
                                ]
                            ),
                            $this->endpoint(
                                'admin-class-fees-mark-paid',
                                'Mark Class Fee Paid',
                                'POST',
                                '/api/v1/admin/class-fees/mark-paid',
                                'Record a student monthly fee payment for a specific class & billing month. Auto-computes due amount from the student\'s card type and issues a unique receipt number.',
                                'Admin / Assistant',
                                [
                                    $this->param('school_class_id', 'integer', 'required', 'Class ID.'),
                                    $this->param('student_id', 'integer', 'required', 'Enrolled student ID.'),
                                    $this->param('billing_month', 'string', 'required', 'Month being paid in YYYY-MM format.'),
                                    $this->param('payment_method', 'string', 'optional', 'cash, bank_transfer, card, or online.'),
                                    $this->param('notes', 'string', 'optional', 'Optional counter receipt remarks.'),
                                ],
                                201,
                                '201 CREATED',
                                [
                                    'success' => true,
                                    'message' => 'Class fee marked as paid.',
                                    'data' => [
                                        'id' => 45,
                                        'receipt_number' => 'RCP-202612-0045',
                                        'billing_month' => '2026-12',
                                        'amount' => '3000.00',
                                        'payment_method' => 'cash',
                                    ],
                                ],
                                [
                                    'school_class_id' => 1,
                                    'student_id' => 1,
                                    'billing_month' => '2026-12',
                                    'payment_method' => 'cash',
                                    'notes' => 'Paid at counter',
                                ]
                            ),
                            $this->endpoint(
                                'admin-class-fees-student',
                                'Student Payment History (12-Month)',
                                'GET',
                                '/api/v1/admin/class-fees/student/{student}',
                                'Retrieve a student\'s complete 12-month payment grid across all enrolled classes plus individual receipt records.',
                                'Admin / Assistant',
                                [
                                    $this->param('student', 'integer', 'required', 'Student ID.', 'path'),
                                    $this->param('year', 'integer', 'optional', 'Calendar year (defaults to current year).', 'query'),
                                ],
                                200,
                                '200 OK',
                                [
                                    'success' => true,
                                    'message' => 'OK',
                                    'data' => [
                                        'year' => 2026,
                                        'summary' => ['total_payments_count' => 8, 'total_amount_paid' => '24000.00'],
                                        'class_schedules' => [],
                                        'payments' => [],
                                    ],
                                ],
                                null,
                                'application/json',
                                ['year' => 2026],
                                ['student' => 1]
                            ),
                            $this->endpoint(
                                'admin-class-fees-delete',
                                'Revert Fee Payment',
                                'DELETE',
                                '/api/v1/admin/class-fees/{classFeePayment}',
                                'Undo / delete a mistakenly recorded monthly fee payment.',
                                'Admin / Assistant',
                                [$this->param('classFeePayment', 'integer', 'required', 'Class fee payment ID.', 'path')],
                                200,
                                '200 OK',
                                ['success' => true, 'message' => 'Fee payment reverted successfully.', 'data' => null],
                                null,
                                'application/json',
                                null,
                                ['classFeePayment' => 45]
                            ),
                        ],
                    ],
                ],
            ],

            // =====================================================================
            // 5. TEACHER API
            // =====================================================================
            [
                'id' => 'teacher-api',
                'label' => 'TEACHER API',
                'categories' => [
                    [
                        'id' => 'teacher-portal',
                        'title' => 'Teacher Portal',
                        'subtitle' => 'Scoped exclusively to the authenticated teacher\'s delivered classes, enrolled students, and personal monthly income reports.',
                        'icon' => 'users',
                        'endpoints' => [
                            $this->endpoint(
                                'teacher-dashboard',
                                'Teacher Dashboard Summary',
                                'GET',
                                '/api/v1/teacher/dashboard',
                                'Overview of delivered classes, total unique students, card-wise student breakdown, and current vs previous month fee collection.',
                                'Teacher',
                                [$this->param('billing_month', 'string', 'optional', 'Target billing month in YYYY-MM format.', 'query')],
                                200,
                                '200 OK',
                                [
                                    'success' => true,
                                    'message' => 'OK',
                                    'data' => [
                                        'billing_month' => '2026-12',
                                        'stats' => [
                                            'total_classes' => 3,
                                            'total_students' => 54,
                                            'monthly_paid_count' => 42,
                                            'monthly_unpaid_count' => 12,
                                            'monthly_collected' => '114000.00',
                                        ],
                                    ],
                                ],
                                null,
                                'application/json',
                                ['billing_month' => '2026-12']
                            ),
                            $this->endpoint(
                                'teacher-reports-income',
                                'Teacher Full & Class-Wise Income Report',
                                'GET',
                                '/api/v1/teacher/reports/income',
                                'Monthly and annual income analytics for the teacher\'s overall earnings and per-class revenue breakdown (powers CSV download & A4 print).',
                                'Teacher',
                                [
                                    $this->param('billing_month', 'string', 'optional', 'Selected month in YYYY-MM format.', 'query'),
                                    $this->param('year', 'integer', 'optional', 'Calendar year for 12-month history.', 'query'),
                                ],
                                200,
                                '200 OK',
                                [
                                    'success' => true,
                                    'message' => 'OK',
                                    'data' => [
                                        'summary' => [
                                            'class_count' => 3,
                                            'student_count' => 54,
                                            'selected_month_income' => '114000.00',
                                            'previous_month_income' => '108000.00',
                                            'all_time_income' => '780000.00',
                                        ],
                                        'class_wise' => [],
                                        'monthly_breakdown' => [],
                                    ],
                                ],
                                null,
                                'application/json',
                                ['billing_month' => '2026-12', 'year' => 2026]
                            ),
                            $this->endpoint(
                                'teacher-classes',
                                'My Delivered Classes',
                                'GET',
                                '/api/v1/teacher/classes',
                                'List all classes taught by the authenticated teacher with student counts and monthly collection metrics.',
                                'Teacher',
                                [$this->param('billing_month', 'string', 'optional', 'Billing month (YYYY-MM).', 'query')],
                                200,
                                '200 OK',
                                ['success' => true, 'message' => 'OK', 'data' => [['id' => 1, 'name' => 'Grade 11 - Mathematics - Kamal Perera', 'students_count' => 24]]],
                                null,
                                'application/json',
                                ['billing_month' => '2026-12']
                            ),
                            $this->endpoint(
                                'teacher-class-detail',
                                'Class Detail & Student Roster',
                                'GET',
                                '/api/v1/teacher/classes/{schoolClass}',
                                'Inspect a specific class taught by the teacher, including enrolled students and Paid/Unpaid status for the billing month.',
                                'Teacher',
                                [
                                    $this->param('schoolClass', 'integer', 'required', 'Class ID belonging to this teacher.', 'path'),
                                    $this->param('billing_month', 'string', 'optional', 'Billing month (YYYY-MM).', 'query'),
                                    $this->param('status', 'string', 'optional', 'Filter students: all, paid, or unpaid.', 'query'),
                                ],
                                200,
                                '200 OK',
                                [
                                    'success' => true,
                                    'message' => 'OK',
                                    'data' => [
                                        'class' => ['id' => 1, 'name' => 'Grade 11 - Mathematics - Kamal Perera'],
                                        'summary' => ['paid_count' => 18, 'unpaid_count' => 6],
                                        'students' => [],
                                    ],
                                ],
                                null,
                                'application/json',
                                ['billing_month' => '2026-12', 'status' => 'paid'],
                                ['schoolClass' => 1]
                            ),
                            $this->endpoint(
                                'teacher-students',
                                'My Enrolled Students',
                                'GET',
                                '/api/v1/teacher/students',
                                'List all unique students enrolled across any of the teacher\'s classes.',
                                'Teacher',
                                [$this->param('search', 'string', 'optional', 'Search by student name or code.', 'query')],
                                200,
                                '200 OK',
                                ['success' => true, 'message' => 'OK', 'data' => [['id' => 1, 'student_code' => 'STU-0001', 'full_name' => 'Kavindi Fernando']]],
                                null,
                                'application/json',
                                ['search' => 'Kavindi']
                            ),
                            $this->endpoint(
                                'teacher-payments',
                                'Class Fee Payments Overview',
                                'GET',
                                '/api/v1/teacher/payments',
                                'Monthly fee collection breakdown across all classes delivered by the authenticated teacher.',
                                'Teacher',
                                [
                                    $this->param('billing_month', 'string', 'optional', 'Billing month (YYYY-MM).', 'query'),
                                    $this->param('school_class_id', 'integer', 'optional', 'Filter to a single class ID.', 'query'),
                                ],
                                200,
                                '200 OK',
                                [
                                    'success' => true,
                                    'message' => 'OK',
                                    'data' => [
                                        'summary' => ['paid_count' => 42, 'unpaid_count' => 12, 'total_collected' => '114000.00'],
                                        'payments' => [],
                                    ],
                                ],
                                null,
                                'application/json',
                                ['billing_month' => '2026-12', 'school_class_id' => 1]
                            ),
                        ],
                    ],
                ],
            ],

            // =====================================================================
            // 6. STUDENT API
            // =====================================================================
            [
                'id' => 'student-api',
                'label' => 'STUDENT API',
                'categories' => [
                    [
                        'id' => 'student-portal',
                        'title' => 'Student Portal',
                        'subtitle' => 'Read-only personal workspace for enrolled classes, assigned teachers, 12-month payment status, and Digital Student ID Card.',
                        'icon' => 'graduation',
                        'endpoints' => [
                            $this->endpoint(
                                'student-dashboard',
                                'Student Dashboard Overview',
                                'GET',
                                '/api/v1/student/dashboard',
                                'Summary of the student\'s enrolled classes, current month paid/unpaid counts, and quick class status cards.',
                                'Student',
                                [$this->param('billing_month', 'string', 'optional', 'Target billing month in YYYY-MM format.', 'query')],
                                200,
                                '200 OK',
                                [
                                    'success' => true,
                                    'message' => 'OK',
                                    'data' => [
                                        'billing_month' => '2026-12',
                                        'stats' => [
                                            'enrolled_classes_count' => 2,
                                            'paid_this_month' => 1,
                                            'unpaid_this_month' => 1,
                                        ],
                                        'enrolled_classes' => [],
                                    ],
                                ],
                                null,
                                'application/json',
                                ['billing_month' => '2026-12']
                            ),
                            $this->endpoint(
                                'student-classes',
                                'My Enrolled Classes',
                                'GET',
                                '/api/v1/student/classes',
                                'Detailed list of enrolled classes, delivering teacher info, assigned card type (Full/Half/Free), and current month fee status.',
                                'Student',
                                [$this->param('billing_month', 'string', 'optional', 'Billing month (YYYY-MM).', 'query')],
                                200,
                                '200 OK',
                                [
                                    'success' => true,
                                    'message' => 'OK',
                                    'data' => [
                                        'billing_month' => '2026-12',
                                        'classes' => [
                                            ['id' => 1, 'name' => 'Grade 11 - Mathematics - Kamal Perera', 'payment_type' => 'full_card', 'is_paid' => true],
                                        ],
                                    ],
                                ],
                                null,
                                'application/json',
                                ['billing_month' => '2026-12']
                            ),
                            $this->endpoint(
                                'student-payments',
                                'My 12-Month Fee Payments',
                                'GET',
                                '/api/v1/student/payments',
                                'Year-by-year 12-month payment matrix across every enrolled class and individual payment receipts.',
                                'Student',
                                [$this->param('year', 'integer', 'optional', 'Calendar year (defaults to current year).', 'query')],
                                200,
                                '200 OK',
                                [
                                    'success' => true,
                                    'message' => 'OK',
                                    'data' => [
                                        'year' => 2026,
                                        'summary' => ['total_payments_count' => 8, 'total_amount_paid' => '24000.00'],
                                        'class_schedules' => [],
                                        'payments' => [],
                                    ],
                                ],
                                null,
                                'application/json',
                                ['year' => 2026]
                            ),
                            $this->endpoint(
                                'student-profile',
                                'Student Profile & ID Card Data',
                                'GET',
                                '/api/v1/student/profile',
                                'Returns student profile, student_code, avatar_url, and institute branding required to render/print the CR80 Student ID Card.',
                                'Student',
                                [],
                                200,
                                '200 OK',
                                [
                                    'success' => true,
                                    'message' => 'OK',
                                    'data' => [
                                        'id' => 1,
                                        'student_code' => 'STU-0001',
                                        'full_name' => 'Kavindi Fernando',
                                        'email' => 'kavindi@student.lk',
                                        'contact_no' => '+94 71 999 8877',
                                        'avatar_url' => 'http://127.0.0.1:8000/storage/students/avatars/kavindi.png',
                                        'institute' => [
                                            'id' => 1,
                                            'name' => 'Apex Royal Academy',
                                            'logo_url' => 'http://127.0.0.1:8000/storage/institutes/logos/apex.png',
                                        ],
                                    ],
                                ]
                            ),
                        ],
                    ],
                ],
            ],
        ];
    }
}
