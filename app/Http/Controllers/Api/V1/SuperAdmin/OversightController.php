<?php

namespace App\Http\Controllers\Api\V1\SuperAdmin;

use App\Http\Controllers\Api\V1\ApiResponse;
use App\Http\Controllers\Controller;
use App\Models\ClassPaymentType;
use App\Models\SchoolClass;
use App\Models\Student;
use App\Models\Teacher;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class OversightController extends Controller
{
    use ApiResponse;

    public function teachers(Request $request): JsonResponse
    {
        $query = Teacher::with(['institute:id,name', 'grade:id,name', 'subject:id,name'])
            ->withCount('schoolClasses')
            ->latest();

        if ($request->filled('institute_id')) {
            $query->where('institute_id', $request->institute_id);
        }

        if ($request->filled('search')) {
            $search = trim($request->search);
            $query->where(function ($q) use ($search) {
                $q->where('full_name', 'like', "%{$search}%")
                    ->orWhere('nic_no', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%");
            });
        }

        $items = $query->paginate((int) $request->input('per_page', 15));

        return $this->success($items->items(), 'Teachers retrieved.', 200, [
            'current_page' => $items->currentPage(),
            'last_page' => $items->lastPage(),
            'per_page' => $items->perPage(),
            'total' => $items->total(),
        ]);
    }

    public function classes(Request $request): JsonResponse
    {
        $query = SchoolClass::with(['institute:id,name', 'teacher:id,title,full_name', 'grade:id,name', 'subject:id,name', 'paymentType'])
            ->withCount('enrollments')
            ->latest();

        if ($request->filled('institute_id')) {
            $query->where('institute_id', $request->institute_id);
        }

        if ($request->filled('search')) {
            $search = trim($request->search);
            $query->where('name', 'like', "%{$search}%");
        }

        $items = $query->paginate((int) $request->input('per_page', 15));

        return $this->success($items->items(), 'Classes retrieved.', 200, [
            'current_page' => $items->currentPage(),
            'last_page' => $items->lastPage(),
            'per_page' => $items->perPage(),
            'total' => $items->total(),
        ]);
    }

    public function students(Request $request): JsonResponse
    {
        $query = Student::with(['institute:id,name', 'enrollments.schoolClass:id,name'])
            ->latest();

        if ($request->filled('institute_id')) {
            $query->where('institute_id', $request->institute_id);
        }

        if ($request->filled('search')) {
            $search = trim($request->search);
            $query->where(function ($q) use ($search) {
                $q->where('full_name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('nic_no', 'like', "%{$search}%")
                    ->orWhere('student_code', 'like', "%{$search}%");
            });
        }

        $items = $query->paginate((int) $request->input('per_page', 15));

        return $this->success($items->items(), 'Students retrieved.', 200, [
            'current_page' => $items->currentPage(),
            'last_page' => $items->lastPage(),
            'per_page' => $items->perPage(),
            'total' => $items->total(),
        ]);
    }

    public function paymentTypes(Request $request): JsonResponse
    {
        $query = ClassPaymentType::with([
            'institute:id,name',
            'schoolClass:id,name,grade_id,subject_id,teacher_id',
            'schoolClass.grade:id,name',
            'schoolClass.subject:id,name',
            'schoolClass.teacher:id,title,full_name',
        ])->latest();

        if ($request->filled('institute_id')) {
            $query->where('institute_id', $request->institute_id);
        }

        if ($request->filled('search')) {
            $search = trim($request->search);
            $query->whereHas('schoolClass', fn ($q) => $q->where('name', 'like', "%{$search}%"));
        }

        $items = $query->paginate((int) $request->input('per_page', 15));

        return $this->success($items->items(), 'Class payment types retrieved.', 200, [
            'current_page' => $items->currentPage(),
            'last_page' => $items->lastPage(),
            'per_page' => $items->perPage(),
            'total' => $items->total(),
        ]);
    }

    public function users(Request $request): JsonResponse
    {
        $query = User::with('institute:id,name')->latest();

        if ($request->filled('institute_id')) {
            $query->where('institute_id', $request->institute_id);
        }

        if ($request->filled('role') && in_array($request->role, User::ROLES, true)) {
            $query->where('role', $request->role);
        }

        if ($request->filled('search')) {
            $search = trim($request->search);
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('nic_no', 'like', "%{$search}%")
                    ->orWhere('contact_no', 'like', "%{$search}%");
            });
        }

        $items = $query->paginate((int) $request->input('per_page', 20));

        return $this->success($items->items(), 'Users retrieved.', 200, [
            'current_page' => $items->currentPage(),
            'last_page' => $items->lastPage(),
            'per_page' => $items->perPage(),
            'total' => $items->total(),
        ]);
    }

    public function toggleUserActive(Request $request, User $user): JsonResponse
    {
        if ($user->id === $request->user()->id) {
            return $this->error('You cannot deactivate your own Super Admin account.', 422);
        }

        $user->update(['is_active' => ! $user->is_active]);

        if (! $user->is_active) {
            $user->tokens()->delete();
        }

        return $this->success(
            $user->fresh()->load('institute:id,name'),
            $user->is_active ? 'User account activated.' : 'User account deactivated.'
        );
    }
}
