<?php

namespace App\Http\Controllers;

use App\Http\Resources\LocationResource;
use App\Models\Location;
use Illuminate\Http\Request;


class LocationController extends Controller
{
    public function index(Request $request)
    {
        $query = Location::query();

        if($request->has('search') && !empty($request->search)) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('name', 'LIKE', "%{$search}%")
                ->orWhere('address', 'LIKE', "%{$search}%")
                ->orWhere('city', 'LIKE', "%{$search}%");
            });
        }

        if ($request->has('city') && !empty($request->city)){
            $query->where('city', 'LIKE', "%{$request->city}%");
        }

        if ($request->has('country') && !empty($request->country)){
            $query->where('country', 'LIKE', "%{$request->country}%");
        }
            
        $perPage = $request->has('per_page') ? (int)$request->per_page : 10;
        $location = $query->paginate($perPage);

        $location->load('customers');

        return LocationResource::collection($location);
    }

    public function store(Request $request)
    {
        $messages = [
            'name.required' => 'Location name required.',
            
            'address.required' => 'Address required.',
            'address.string' => 'Address must be text',
            'address.max' => 'Address must not exceed 100 characters.',

            'city.required' => 'City name required.',
            'city.string' => 'City name must be text',
            'city.max' => 'City name must not exceed 100 characters',

            'country.required' => 'Country name required.',
            'country.string' => 'Country name must be text.',
            'country.max' => 'Country name cannot exceed 100 characters.',

            'postal_code.string' => 'Postal code must be text',
            'postal_code.max' => 'Postal code cannot exceed by 20 characters'

        ];

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'address' => 'required|string',
            'city' => 'required|string|max:100',
            'country' => 'required|string|max:100',
            'postal_code' => 'nullable|string|max:20',
        ]);

        $location = Location::create($validated);
        return response()->json($location, 201);
    }

    public function show($id)
    {
        $location = Location::with('customers')->find($id);
        if (!$location) {
            return response()->json(['message' => 'Location not found'], 404);
        }
        return new LocationResource($location);
    }

    public function update(Request $request, $id)
    {
        $location = Location::find($id);
        if (!$location) {
            return response()->json(['message' => 'Location not found'], 404);
        }

        $messages = [
            'name.required' => 'Location name required.',
            
            'address.required' => 'Address required.',
            'address.string' => 'Address must be text',

            'city.required' => 'City name required.',
            'city.string' => 'City name must be text',
            'city.max' => 'City name must not exceed 100 characters',

            'country.required' => 'Country name required.',
            'country.string' => 'Country name must be text.',
            'country.max' => 'Country name cannot exceed 100 characters.',

            'postal_code.required' => 'Postal code required',
            'postal_code.max' => 'Postal code cannot exceed by 20 characters'

        ];

        $validated = $request->validate([
            'name' => 'sometimes|string|max:255',
            'address' => 'sometimes|string',
            'city' => 'sometimes|string|max:100',
            'country' => 'sometimes|string|max:100',
            'postal_code' => 'nullable|string|max:20',
        ]);

        $location->update($validated);
        return response()->json($location);
    }

    public function destroy($id)
    {
        $location = Location::find($id);
        if (!$location) {
            return response()->json(['message' => 'Location not found'], 404);
        }

        $location->delete();
        return response()->json(['message' => 'Location deleted']);
    }
}