<?php

namespace App\Filament\Resources\ClassPaymentTypes\Schemas;

use Filament\Forms\Components\Select;
use Filament\Forms\Components\TextInput;
use Filament\Schemas\Schema;

class ClassPaymentTypeForm
{
    public static function configure(Schema $schema): Schema
    {
        return $schema
            ->components([
                Select::make('institute_id')
                    ->relationship('institute', 'name')
                    ->required(),
                Select::make('school_class_id')
                    ->relationship('schoolClass', 'name')
                    ->required(),
                TextInput::make('full_card_amount')
                    ->required()
                    ->numeric(),
                TextInput::make('half_card_amount')
                    ->required()
                    ->numeric(),
                TextInput::make('free_card_amount')
                    ->required()
                    ->numeric()
                    ->default(0.0),
                TextInput::make('currency')
                    ->required()
                    ->default('LKR'),
                TextInput::make('created_by')
                    ->numeric()
                    ->default(null),
            ]);
    }
}
