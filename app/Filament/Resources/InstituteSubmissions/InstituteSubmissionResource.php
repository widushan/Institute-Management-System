<?php

namespace App\Filament\Resources\InstituteSubmissions;

use App\Filament\Resources\InstituteSubmissions\Pages\CreateInstituteSubmission;
use App\Filament\Resources\InstituteSubmissions\Pages\EditInstituteSubmission;
use App\Filament\Resources\InstituteSubmissions\Pages\ListInstituteSubmissions;
use App\Filament\Resources\InstituteSubmissions\Schemas\InstituteSubmissionForm;
use App\Filament\Resources\InstituteSubmissions\Tables\InstituteSubmissionsTable;
use App\Models\InstituteSubmission;
use BackedEnum;
use Filament\Resources\Resource;
use Filament\Schemas\Schema;
use Filament\Support\Icons\Heroicon;
use Filament\Tables\Table;

class InstituteSubmissionResource extends Resource
{
    protected static ?string $model = InstituteSubmission::class;

    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedRectangleStack;

    public static function form(Schema $schema): Schema
    {
        return InstituteSubmissionForm::configure($schema);
    }

    public static function table(Table $table): Table
    {
        return InstituteSubmissionsTable::configure($table);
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
            'index' => ListInstituteSubmissions::route('/'),
            'create' => CreateInstituteSubmission::route('/create'),
            'edit' => EditInstituteSubmission::route('/{record}/edit'),
        ];
    }
}
