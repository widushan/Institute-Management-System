<?php

namespace App\Filament\Resources\ClassPaymentTypes;

use App\Filament\Resources\ClassPaymentTypes\Pages\CreateClassPaymentType;
use App\Filament\Resources\ClassPaymentTypes\Pages\EditClassPaymentType;
use App\Filament\Resources\ClassPaymentTypes\Pages\ListClassPaymentTypes;
use App\Filament\Resources\ClassPaymentTypes\Schemas\ClassPaymentTypeForm;
use App\Filament\Resources\ClassPaymentTypes\Tables\ClassPaymentTypesTable;
use App\Models\ClassPaymentType;
use BackedEnum;
use Filament\Resources\Resource;
use Filament\Schemas\Schema;
use Filament\Support\Icons\Heroicon;
use Filament\Tables\Table;

class ClassPaymentTypeResource extends Resource
{
    protected static ?string $model = ClassPaymentType::class;

    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedRectangleStack;

    public static function form(Schema $schema): Schema
    {
        return ClassPaymentTypeForm::configure($schema);
    }

    public static function table(Table $table): Table
    {
        return ClassPaymentTypesTable::configure($table);
    }

    public static function getRelations(): array
    {
        return [
            //
        ];
    }

    public static function getPages(): array
    {
        return [
            'index' => ListClassPaymentTypes::route('/'),
            'create' => CreateClassPaymentType::route('/create'),
            'edit' => EditClassPaymentType::route('/{record}/edit'),
        ];
    }
}
