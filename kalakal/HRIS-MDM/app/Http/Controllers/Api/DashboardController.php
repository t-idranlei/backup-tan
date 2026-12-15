<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Employee;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    
    public function stats(){

        $total = Employee::count();
        $active = Employee::where('status', 'Active')->count();
        $resigned = Employee::where('status', 'Resigned')->count();
        $onboarding = Employee::where('status', 'Onboarding')->count();

        $byBusinessUnit = Employee::select('business_unit')
            ->selectRaw('count(*) as total')
            ->whereNotNull('business_unit')
            ->groupBy('business_unit')
            ->orderBy('total','desc')
            ->get();

        $byStatus = Employee::select('status')
            ->selectRaw('count(*) as total')
            ->whereNotNull('status')
            ->groupBy('status')
            ->orderBy('total','desc')
            ->get();

        $byTenure = Employee::select('t_grp')
            ->selectRaw('count(*) as total')
            ->whereNotNull('t_grp')
            ->groupBy('t_grp')
            ->orderBy('t_grp')
            ->get();

        $byPosition = Employee::select('position_title')
            ->selectRaw('count(*) as total')
            ->whereNotNull('position_title')
            ->groupBy('position_title')
            ->orderBy('total','desc')
            ->get();

        $byGender = Employee::select('gender')
            ->selectRaw('count(*) as total')
            ->whereNotNull('gender')
            ->groupBy('gender')
            ->get();

        $recentHires = Employee::where('hired_date', '>=', now()->subDays(30))
            ->count();

        $resignationsByMonth = Employee::selectRaw(
            "DATE_FORMAT(termination_date, '%Y-%m') as month, count(*) as total")
            ->whereNotNull('termination_date')
            ->where('termination_date', '>=', now()->subMonths(6))
            ->groupBy('month')
            ->orderBy('month')
            ->get();

            return response()->json([
                'success' => true,
                'data' =>[
                    'summary' => [
                        'total_employees' => $total,
                        'active' => $active,
                        'resigned' => $resigned,
                        'onboarding' => $onboarding,
                        'recent_hires' => $recentHires,
                    ],
                    'breakdowns' => [
                        'by_business_unit' => $byBusinessUnit,
                        'by_status' => $byStatus,
                        'by_tenure' => $byTenure,
                        'by_position' => $byPosition,
                        'by_gender' => $byGender
                    ],
                    'trends' => [
                        'resignations_by_month' => $resignationsByMonth,
                    ]
                ]
            ]);

    }

}
