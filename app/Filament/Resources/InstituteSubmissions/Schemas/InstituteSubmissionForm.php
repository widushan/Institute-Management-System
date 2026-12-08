<?php

namespace App\Filament\Resources\InstituteSubmissions\Schemas;

use Filament\Forms\Components\DateTimePicker;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\TextInput;
use Filament\Forms\Components\Textarea;
use Filament\Schemas\Schema;

class InstituteSubmissionForm
{
    public static function configure(Schema $schema): Schema
    {
        return $schema
            ->components([
                TextInput::make('institute_name')
                    ->required(),
                TextInput::make('category')
                    ->required()
                    ->default('Tuition Institute'),
                TextInput::make('district')
                    ->default(null),
                TextInput::make('logo_path')
                    ->default(null),
                Textarea::make('institute_description')
                    ->default(null)
                    ->columnSpanFull(),
                TextInput::make('owner_name')
                    ->required(),
                TextInput::make('owner_nic')
                    ->required(),
                TextInput::make('owner_email')
                    ->email()
                    ->required(),
                TextInput::make('owner_phone')
                    ->tel()
                    ->required(),
                TextInput::make('estimated_classes')
                    ->numeric()
                    ->default(null),
                TextInput::make('student_count')
                    ->default(null),
                Select::make('status')
                    ->options(['pending' => 'Pending', 'registered' => 'Registered', 'rejected' => 'Rejected'])
                    ->default('pending')
                    ->required(),
                TextInput::make('reviewed_by')
                    ->numeric()
                    ->default(null),
                DateTimePicker::make('reviewed_at'),
                Textarea::make('review_notes')
                    ->default(null)
                    ->columnSpanFull(),
                Select::make('registered_institute_id')
                    ->relationship('registeredInstitute', 'name')
                    ->default(null),
            ]);
    }
}
