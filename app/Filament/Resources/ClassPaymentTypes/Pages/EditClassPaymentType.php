<?php

namespace App\Filament\Resources\ClassPaymentTypes\Pages;

use App\Filament\Resources\ClassPaymentTypes\ClassPaymentTypeResource;
use Filament\Actions\DeleteAction;
use Filament\Resources\Pages\EditRecord;

class EditClassPaymentType extends EditRecord
{
    protected static string $resource = ClassPaymentTypeResource::class;

    protected function getHeaderActions(): array
    {
        return [
            DeleteAction::make(),
        ];
    }
}
