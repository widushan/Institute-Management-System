<?php

use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Web Routes — React + TypeScript SPA Entrypoint
|--------------------------------------------------------------------------
| All web routes (except /filament/*, /api/*, /up, /storage/*) render the
| React + TypeScript application served via Vite.
*/
Route::view('/{any?}', 'app')
    ->where('any', '^(?!(?:filament|api|up|storage|livewire)(?:/|$)).*$')
    ->name('spa');
