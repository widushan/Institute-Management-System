<?php

namespace App\Filament\Resources\Users\Schemas;

use Filament\Forms\Components\DateTimePicker;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\TextInput;
use Filament\Forms\Components\Toggle;
use Filament\Schemas\Schema;

class UserForm
{
    public static function configure(Schema $schema): Schema
    {
        return $schema
            ->components([
                TextInput::make('name')
                    ->required(),
                TextInput::make('title')
                    ->default(null),
                TextInput::make('email')
                    ->label('Email address')
                    ->email()
                    ->required(),
                TextInput::make('nic_no')
                    ->default(null),
                TextInput::make('contact_no')
                    ->default(null),
                Toggle::make('is_active')
                    ->required(),
                TextInput::make('created_by')
                    ->numeric()
                    ->default(null),
                DateTimePicker::make('last_login_at'),
                DateTimePicker::make('email_verified_at'),
                TextInput::make('password')
                    ->password()
                    ->required(),
                Select::make('role')
                    ->options([
            'super_admin' => 'Super admin',
            'admin' => 'Admin',
            'admin_assistant' => 'Admin assistant',
            'teacher' => 'Teacher',
            'student' => 'Student',
        ])
                    ->default('student')
                    ->required(),
                Select::make('institute_id')
                    ->relationship('institute', 'name')
                    ->default(null),
            ]);
    }
}
