<?php

namespace App\Console\Commands;

use App\Models\Employee;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class ImportEmployees extends Command
{
    protected $signature = 'import:employees {file}';
    protected $description = 'Import employees from Google Sheets CSV';

    public function handle()
    {
        $file = $this->argument('file');

        if (!file_exists($file)) {
            $this->error("File not found: {$file}");
            return 1;
        }

        $this->info("Importing from: {$file}");

        $rows = array_map('str_getcsv', file($file));
        $headers = array_shift($rows);

        DB::beginTransaction();

        try {
            $count = 0;
            foreach ($rows as $row) {
                $data = array_combine($headers, $row);
                $cleanedData = $this->cleanData($data);

                Employee::updateOrCreate(
                    ['eid' => (int) $cleanedData['EID']],
                    [
                        'name' => $cleanedData['Name'] ?? null,
                        'status' => $cleanedData['Status'] ?? null,
                        'business_unit' => $cleanedData['Business Unit'] ?? null,
                        'services' => $cleanedData['Services'] ?? null,
                        'campaigns' => $cleanedData['Campaigns'] ?? null,
                        'hired_date' => $this->parseDate($cleanedData['Hired Date']),
                        'hire_month' => $cleanedData['Hire Month'] ?? null,
                        'employee_status' => $cleanedData['Employee Status'] ?? null,
                        'termination_date' => $this->parseDate($cleanedData['Termination Date']),
                        'termination_month' => $cleanedData['Termination Month'] ?? null,
                        'reason_for_leaving' => $cleanedData['Reason for Leaving'] ?? null,
                        'location' => $cleanedData['Location'] ?? null,
                        'gender' => $cleanedData['Gender'] ?? null,
                        'rank' => $cleanedData['Rank'] ?? null,
                        'appraisal_cycle' => $cleanedData['Appraisal Cycle'] ?? null,
                        't_rel' => $cleanedData['T_REL'] ?? null,
                        't_grp' => $cleanedData['T_GRP'] ?? null,
                        'position_title' => $cleanedData['Position Title'] ?? null,
                        'year_hire' => $cleanedData['Year Hire'] ?? null,
                        'profile' => $cleanedData['Profile'] ?? null,
                    ]
                );
                $count++;
            }

            DB::commit();
            $this->info('Import completed successfully!');
            $this->info('Total records imported: ' . $count);

        } catch (\Exception $e) {
            DB::rollBack();
            $this->error('Import failed: ' . $e->getMessage());
            return 1;
        }

        return 0;
    }

    private function cleanData($data)
    {
        $cleaned = [];

        foreach ($data as $key => $value) {
            if (is_string($value)) {
                $value = trim($value);

                if ($key === 'Rank' || $key === 'rank') {
                    $value = preg_replace('/[^A-Za-z0-9\/\s&-]/', '', $value);
                    if (strlen($value) > 50) {
                        $value = substr($value, 0, 50);
                    }
                }

                if ($key === 'Name' || $key === 'name') {
                    $value = preg_replace('/[^A-Za-z0-9\s,.-]/', '', $value);
                    if (strlen($value) > 100) {
                        $value = substr($value, 0, 100);
                    }
                }

                if ($key === 'Profile' || $key === 'profile') {
                    if (strlen($value) > 500) {
                        $value = substr($value, 0, 500);
                    }
                }

                if (strlen($value) > 255 && !in_array($key, ['Profile', 'profile'])) {
                    $value = substr($value, 0, 255);
                }
            }

            $cleaned[$key] = $value;
        }

        return $cleaned;
    }

    private function parseDate($date)
    {
        if (empty($date)) {
            return null;
        }

        try {
            return \Carbon\Carbon::parse($date)->format('Y-m-d');
        } catch (\Exception $e) {
            return null;
        }
    }
}