@extends ('layouts.admin')

@section('title', 'Dashboard')

@section('content')
    <div class="d-flex justify-content-between align-items-center mb-4">
        <h1>
            Dashboard
        </h1>
        <span class="text-muted">
            {{ now()->format('F d, Y') }}
        </span>
    </div>

    <div class="row">
        <div class="col-md-3">
            <div class="stat-card" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);">
                <h5>
                    Total Employees
                </h5>
                <h2>
                    {{ $total }}
                </h2>
            </div>
        </div>
        <div class="col-md-3">
            <div class="stat-card" style="background: linear-gradient(135deg, #00b09b 0%, #764ba2 100%);">
                <h5>
                    Active
                </h5>
                <h2>
                    {{ $active }}
                </h2>
            </div>
        </div>
        <div class="col-md-3">
            <div class="stat-card" style="background: linear-gradient(135deg, #f093fb 0%, #764ba2 100%);">
                <h5>
                    Resigned
                </h5>
                <h2>
                    {{ $resigned }}
                </h2>
            </div>
        </div>
        <div class="col-md-3">
            <div class="stat-card" style="background: linear-gradient(135deg, #4facfe 0%, #764ba2 100%);">
                <h5>
                    Onboarding
                </h5>
                <h2>
                    {{ $onboarding }}
                </h2>
            </div>
        </div>
    </div>

    <div class="mt-5">
        <h3>
            Recent Employees
        </h3>
        <table class="table table-striped table-hover">
            <thead>
                <tr>
                    <th>EID</th>
                    <th>Name</th>
                    <th>Status</th>
                    <th>Business Unit</th>
                    <th>Position</th>
                    <th>Hired Date</th>
                </tr>
            </thead>
            <tbody>
                @forelse($recentEmployees as $emp)
                <tr>
                    <td>{{$emp->eid}}</td>
                    <td>{{$emp->name}}</td>
                    <td>
                        <span class="badge bg-{{$emp->status === 'Active' ? 'success' : ($emp->status === 'Resigned' ? 'danger' : 'warning')}}">
                            {{$emp ->status}}
                        </span>
                    </td>
                    <td>{{ $emp->business_unit ?? '-' }}</td>
                    <td>{{ $emp->position_title ?? '-' }}</td>
                    <td>{{ $emp->hired_date ? $emp->hired_date->format('Y-m-d') : '-'}}</td>
                </tr>
                @empty
                <tr>
                    <td colspan="6" class="text-center">
                        No employees found
                    </td>
                </tr>
                @endforelse
            </tbody>
        </table>
    </div>
    @endsection