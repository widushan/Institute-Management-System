<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class UserSeeder extends Seeder
{
    public function run(): void
    {
        User::updateOrCreate(
            ['email' => 'instivra2027@gmail.com'],
            [
                'name' => 'Instivra Super Admin',
                'password' => Hash::make('Instivra@#2027'),
                'role' => User::ROLE_SUPER_ADMIN,
                'institute_id' => null,
                'is_active' => true,
                'email_verified_at' => now(),
            ]
        );
    }
}
