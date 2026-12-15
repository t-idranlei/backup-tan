<?php

namespace App\Http\Controllers;

use App\Http\Resources\CategoryResource;
use App\Models\Category;
use Illuminate\Http\Request;

class CategoryController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $query = Category::query();

        if($request->has('search') && !empty($request->search)) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('name', 'LIKE', "%{$search}%")
                ->orWhere('description', 'LIKE', "%{$search}%");
            });
        }

        $perPage = $request->has('per_page') ? (int)$request->per_page : 10;
        $categories = $query->paginate($perPage);

        return CategoryResource::collection($categories);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $messages = [
            'name.required' => 'Category name required',
            'name.string' => 'Category name must be text',
            'name.max' => 'Category name cannot exceed 100 characters',
            
            'description.string' => 'Description must be text.',
        ];

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'nullable|string',
        ], $messages);

        $category = Category::create($validated);
        return new CategoryResource($category);
    }

    /**
     * Display the specified resource.
     */
    public function show(string $id)
    {
        $category = Category::find($id);
        if (!$category){
            return response()->json(['message' => 'Category not found'],404);
        }
        return new CategoryResource($category);
    }
    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, $id)
    {
        $category = Category::find($id);
        if (!$category){
            return response()->json(['message' => 'Category not found'],404);
        }

        $messages = [
            // 'name.required' => 'Category name required',
            'name.string' => 'Category name must be text',
            'name.max' => 'Category name cannot exceed 100 characters',
            
            'description.string' => 'Description must be text.',
        ];

        $validated = $request->validate([
            'name' => 'sometimes|string|max:255',
            'description' => 'nullable|string',
        ], $messages);

        $category->update($validated);
        return new CategoryResource($category);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(string $id)
    {
        $category = Category::find($id);
        if (!$category){
            return response()->json(['message' => 'Category not found'],404);
        }

        $category->delete();
        return response()->json(['message' => 'Category deleted succesfully']);

    }
}
