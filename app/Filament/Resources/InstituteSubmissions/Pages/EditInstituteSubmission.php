<?php

namespace App\Filament\Resources\InstituteSubmissions\Pages;

use App\Filament\Resources\InstituteSubmissions\InstituteSubmissionResource;
use Filament\Actions\DeleteAction;
use Filament\Resources\Pages\EditRecord;

class EditInstituteSubmission extends EditRecord
{
    protected static string $resource = InstituteSubmissionResource::class;

    protected function getHeaderActions(): array
    {
        return [
            DeleteAction::make(),
        ];
    }
}
