<?php

namespace App\Http\Controllers\Api\V1\SuperAdmin;

use App\Http\Controllers\Api\V1\ApiResponse;
use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;

class InstituteStaffController extends Controller
{
    use ApiResponse;

    public function index(Request $request): JsonResponse
    {
        $query = User::with('institute:id,name,district,status')
            ->whereIn('role', [User::ROLE_ADMIN, User::ROLE_ADMIN_ASSISTANT])
            ->latest();

        if ($request->filled('institute_id')) {
            $query->where('institute_id', $request->institute_id);
        }

        if ($request->filled('role') && in_array($request->role, [User::ROLE_ADMIN, User::ROLE_ADMIN_ASSISTANT], true)) {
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

        $staff = $query->paginate((int) $request->input('per_page', 15));

        return $this->success($staff->items(), 'Institute staff retrieved.', 200, [
            'current_page' => $staff->currentPage(),
            'last_page' => $staff->lastPage(),
            'per_page' => $staff->perPage(),
            'total' => $staff->total(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'institute_id' => ['required', 'exists:institutes,id'],
            'role' => ['required', Rule::in([User::ROLE_ADMIN, User::ROLE_ADMIN_ASSISTANT])],
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', Rule::unique('users', 'email')],
            'password' => ['required', 'string', 'min:8'],
            'nic_no' => ['nullable', 'string', 'max:50'],
            'contact_no' => ['nullable', 'string', 'max:40'],
            'is_active' => ['nullable', 'boolean'],
        ]);

        $user = User::create([
            'institute_id' => $validated['institute_id'],
            'role' => $validated['role'],
            'name' => $validated['name'],
            'email' => strtolower(trim($validated['email'])),
            'password' => Hash::make($validated['password']),
            'nic_no' => $validated['nic_no'] ?? null,
            'contact_no' => $validated['contact_no'] ?? null,
            'is_active' => $validated['is_active'] ?? true,
            'created_by' => $request->user()->id,
            'email_verified_at' => now(),
        ]);

        return $this->created($user->load('institute:id,name,district,status'), 'Institute staff account created successfully.');
    }

    public function update(Request $request, User $user): JsonResponse
    {
        if (! in_array($user->role, [User::ROLE_ADMIN, User::ROLE_ADMIN_ASSISTANT], true)) {
            return $this->error('Only institute admin or admin-assistant accounts can be modified here.', 422);
        }

        $validated = $request->validate([
            'institute_id' => ['sometimes', 'required', 'exists:institutes,id'],
            'role' => ['sometimes', 'required', Rule::in([User::ROLE_ADMIN, User::ROLE_ADMIN_ASSISTANT])],
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'email' => ['sometimes', 'required', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user->id)],
            'password' => ['nullable', 'string', 'min:8'],
            'nic_no' => ['nullable', 'string', 'max:50'],
            'contact_no' => ['nullable', 'string', 'max:40'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        if (! empty($validated['password'])) {
            $validated['password'] = Hash::make($validated['password']);
        } else {
            unset($validated['password']);
        }

        if (isset($validated['email'])) {
            $validated['email'] = strtolower(trim($validated['email']));
        }

        $user->update($validated);

        return $this->success($user->fresh()->load('institute:id,name,district,status'), 'Staff account updated successfully.');
    }

    public function destroy(User $user): JsonResponse
    {
        if (! in_array($user->role, [User::ROLE_ADMIN, User::ROLE_ADMIN_ASSISTANT], true)) {
            return $this->error('Only institute admin or admin-assistant accounts can be deleted here.', 422);
        }

        $user->tokens()->delete();
        $user->delete();

        return $this->success(null, 'Staff account deleted.');
    }
}
