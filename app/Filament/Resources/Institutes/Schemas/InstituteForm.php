<?php

namespace App\Filament\Resources\Institutes\Schemas;

use Filament\Forms\Components\Select;
use Filament\Forms\Components\TextInput;
use Filament\Forms\Components\Textarea;
use Filament\Schemas\Schema;

class InstituteForm
{
    public static function configure(Schema $schema): Schema
    {
        return $schema
            ->components([
                TextInput::make('name')
                    ->required(),
                TextInput::make('slug')
                    ->required(),
                TextInput::make('category')
                    ->required()
                    ->default('Tuition Institute'),
                TextInput::make('district')
                    ->default(null),
                TextInput::make('logo_path')
                    ->default(null),
                Textarea::make('description')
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
                TextInput::make('student_count_range')
                    ->default(null),
                Select::make('status')
                    ->options(['active' => 'Active', 'inactive' => 'Inactive', 'suspended' => 'Suspended'])
                    ->default('active')
                    ->required(),
                Select::make('submission_id')
                    ->relationship('submission', 'id')
                    ->default(null),
                TextInput::make('created_by')
                    ->numeric()
                    ->default(null),
            ]);
    }
}
