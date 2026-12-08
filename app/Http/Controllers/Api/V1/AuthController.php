<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;

class AuthController extends Controller
{
    use ApiResponse;

    public function login(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
            'device_name' => ['nullable', 'string', 'max:100'],
        ]);

        $user = User::with('institute')->where('email', strtolower(trim($validated['email'])))->first();

        if (! $user || ! Hash::check($validated['password'], $user->password)) {
            return $this->error('Invalid email or password.', 401);
        }

        if (! $user->is_active) {
            return $this->error('Your account has been deactivated. Contact your administrator.', 403);
        }

        if (! $user->isSuperAdmin()) {
            if (! $user->institute || $user->institute->status !== 'active') {
                return $this->error('Your institute workspace is currently inactive or suspended.', 403);
            }
        }

        $user->forceFill(['last_login_at' => now()])->save();

        $deviceName = $validated['device_name'] ?? ($request->userAgent() ? substr($request->userAgent(), 0, 80) : 'web-client');
        $token = $user->createToken($deviceName)->plainTextToken;

        return $this->success([
            'token' => $token,
            'token_type' => 'Bearer',
            'user' => $this->formatUser($user),
        ], 'Authenticated successfully.');
    }

    public function me(Request $request): JsonResponse
    {
        $user = $request->user()->load('institute');

        return $this->success([
            'user' => $this->formatUser($user),
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()?->delete();

        return $this->success(null, 'Logged out successfully.');
    }

    public function logoutAll(Request $request): JsonResponse
    {
        $request->user()->tokens()->delete();

        return $this->success(null, 'All active sessions revoked.');
    }

    public function changePassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'current_password' => ['required', 'string'],
            'password' => ['required', 'confirmed', Password::min(8)],
        ]);

        $user = $request->user();

        if (! Hash::check($validated['current_password'], $user->password)) {
            return $this->error('Current password is incorrect.', 422, [
                'current_password' => ['Current password is incorrect.'],
            ]);
        }

        $user->update([
            'password' => Hash::make($validated['password']),
        ]);

        return $this->success(null, 'Password updated successfully.');
    }

    private function formatUser(User $user): array
    {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'title' => $user->title,
            'email' => $user->email,
            'role' => $user->role,
            'nic_no' => $user->nic_no,
            'contact_no' => $user->contact_no,
            'is_active' => $user->is_active,
            'institute_id' => $user->institute_id,
            'last_login_at' => $user->last_login_at?->toISOString(),
            'institute' => $user->institute ? [
                'id' => $user->institute->id,
                'name' => $user->institute->name,
                'slug' => $user->institute->slug,
                'category' => $user->institute->category,
                'district' => $user->institute->district,
                'logo_url' => $user->institute->logo_url,
                'status' => $user->institute->status,
            ] : null,
            'permissions' => [
                'is_super_admin' => $user->isSuperAdmin(),
                'can_manage_institute' => $user->isInstituteManager(),
            ],
        ];
    }
}
