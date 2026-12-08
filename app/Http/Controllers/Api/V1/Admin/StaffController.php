<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Api\V1\ApiResponse;
use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class StaffController extends Controller
{
    use ApiResponse;

    public function admins(Request $request): JsonResponse
    {
        $currentUser = $request->user();

        $admins = User::where('institute_id', $currentUser->institute_id)
            ->where('role', User::ROLE_ADMIN)
            ->latest()
            ->get()
            ->map(fn (User $u) => [
                'id' => $u->id,
                'name' => $u->name,
                'email' => $u->email,
                'nic_no' => $u->nic_no,
                'contact_no' => $u->contact_no,
                'role' => $u->role,
                'is_active' => $u->is_active,
                'last_login_at' => $u->last_login_at?->toISOString(),
                'created_at' => $u->created_at?->toISOString(),
                'is_current_user' => $u->id === $currentUser->id,
            ]);

        return $this->success($admins, 'Institute admins retrieved.');
    }

    public function adminAssistants(Request $request): JsonResponse
    {
        $currentUser = $request->user();

        $assistants = User::where('institute_id', $currentUser->institute_id)
            ->where('role', User::ROLE_ADMIN_ASSISTANT)
            ->latest()
            ->get()
            ->map(fn (User $u) => [
                'id' => $u->id,
                'name' => $u->name,
                'email' => $u->email,
                'nic_no' => $u->nic_no,
                'contact_no' => $u->contact_no,
                'role' => $u->role,
                'is_active' => $u->is_active,
                'last_login_at' => $u->last_login_at?->toISOString(),
                'created_at' => $u->created_at?->toISOString(),
                'is_current_user' => $u->id === $currentUser->id,
            ]);

        return $this->success($assistants, 'Institute admin assistants retrieved.');
    }
}
