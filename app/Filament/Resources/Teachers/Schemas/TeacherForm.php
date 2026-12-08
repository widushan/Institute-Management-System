<?php

namespace App\Filament\Resources\Teachers\Schemas;

use Filament\Forms\Components\Select;
use Filament\Forms\Components\TextInput;
use Filament\Forms\Components\Toggle;
use Filament\Schemas\Schema;

class TeacherForm
{
    public static function configure(Schema $schema): Schema
    {
        return $schema
            ->components([
                Select::make('institute_id')
                    ->relationship('institute', 'name')
                    ->required(),
                Select::make('user_id')
                    ->relationship('user', 'name')
                    ->required(),
                Select::make('title')
                    ->options(['Mr' => 'Mr', 'Mrs' => 'Mrs', 'Miss' => 'Miss'])
                    ->default('Mr')
                    ->required(),
                TextInput::make('full_name')
                    ->required(),
                TextInput::make('nic_no')
                    ->required(),
                TextInput::make('contact_no')
                    ->required(),
                TextInput::make('email')
                    ->label('Email address')
                    ->email()
                    ->required(),
                Select::make('grade_id')
                    ->relationship('grade', 'name')
                    ->default(null),
                Select::make('subject_id')
                    ->relationship('subject', 'name')
                    ->default(null),
                Toggle::make('is_active')
                    ->required(),
                TextInput::make('created_by')
                    ->numeric()
                    ->default(null),
            ]);
    }
}
