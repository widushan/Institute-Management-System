<?php

namespace App\Filament\Resources\InstituteSubmissions\Pages;

use App\Filament\Resources\InstituteSubmissions\InstituteSubmissionResource;
use Filament\Actions\CreateAction;
use Filament\Resources\Pages\ListRecords;

class ListInstituteSubmissions extends ListRecords
{
    protected static string $resource = InstituteSubmissionResource::class;

    protected function getHeaderActions(): array
    {
        return [
            CreateAction::make(),
        ];
    }
}
