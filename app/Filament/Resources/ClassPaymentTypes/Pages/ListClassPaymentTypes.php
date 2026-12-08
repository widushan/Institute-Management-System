<?php

namespace App\Filament\Resources\ClassPaymentTypes\Pages;

use App\Filament\Resources\ClassPaymentTypes\ClassPaymentTypeResource;
use Filament\Actions\CreateAction;
use Filament\Resources\Pages\ListRecords;

class ListClassPaymentTypes extends ListRecords
{
    protected static string $resource = ClassPaymentTypeResource::class;

    protected function getHeaderActions(): array
    {
        return [
            CreateAction::make(),
        ];
    }
}
