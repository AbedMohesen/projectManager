<?php

use App\Services\ReportService;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote')->hourly();

Artisan::command('reports:refresh', function (ReportService $reportService) {
    $this->info('Refreshing analytical Materialized Views...');
    $reportService->refreshViews();
    $this->info('Materialized Views refreshed successfully.');
})->purpose('Refresh all analytical Materialized Views for reports (FR-30ج)');
