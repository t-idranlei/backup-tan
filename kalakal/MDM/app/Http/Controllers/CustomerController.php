<?php

namespace App\Http\Controllers;

use App\Http\Resources\CustomerResource;
use App\Models\Customer;
use Illuminate\Http\Request;

class CustomerController extends Controller
{
    public function index(Request $request)
    {
        $query = Customer::query();

        if($request->has('search') && !empty($request->search)) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('name', 'LIKE', "%{$search}%")
                ->orWhere('email', 'LIKE', "%{$search}%");
            });
        }

        if ($request->has('city') && !empty($request->city)){
            $query->where('address', 'LIKE', "%{$request->city}%");
        }
        $perPage = $request->has('per_page') ? (int)$request->per_page : 10;
        $customers = $query->paginate($perPage);
        $customers->load('location');
        
        return CustomerResource::collection($customers);
    }

    public function store(Request $request)
    {
        $messages = [
            'name.required' => 'Name Required',
            
            'email.required' => 'Email Required',
            'email.email' => 'Email incorrect format!',
            'email.unique' => 'Email already exists!',
            
            'phone.string' => 'Invalid phone number format',
            'phone.max' => 'Phone number should be a maximum of 11 digits.',

            'address.string' => 'Address must be string',

        ];    
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|unique:customers,email',
            'phone' => 'nullable|string|max:11',
            'address' => 'nullable|string',
        ]);

        $customer = Customer::create($validated);
        return response()->json($customer, 201);
    }

    public function show($id)
    {
        $customer = Customer::with('location')->find($id);
        if (!$customer) {
            return response()->json(['message' => 'Customer not found'], 404);
        }
        return new CustomerResource($customer);
    }

    public function update(Request $request, $id)
    {
        $customer = Customer::find($id);
        if (!$customer) {
            return response()->json(['message' => 'Customer not found'], 404);
        }

        $messages = [
            'name.required' => 'Name Required',
            
            'email.required' => 'Email Required',
            'email.email' => 'Email incorrect format!',
            'email.unique' => 'Email already exists!',
            
            'phone.string' => 'Invalid phone number format',
            'phone.max' => 'Phone number should be a maximum of 11 digits.',

            'address.string' => 'Address must be string',

        ];

        $validated = $request->validate([
            'name' => 'sometimes|string|max:255',
            'email' => 'sometimes|email|unique:customers,email,' . $id,
            'phone' => 'nullable|string|max:11',
            'address' => 'nullable|string',
            'location_id' => 'nullable|integer',
        ]);

        $customer->update($validated);
        return response()->json($customer);
    }

    public function destroy($id)
    {
        $customer = Customer::find($id);
        if (!$customer) {
            return response()->json(['message' => 'Customer not found'], 404);
        }

        $customer->delete();
        return response()->json(['message' => 'Customer deleted']);
    }
}