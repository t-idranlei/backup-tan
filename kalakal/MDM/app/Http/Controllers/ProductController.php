<?php

namespace App\Http\Controllers;

use App\Http\Resources\ProductResource;
use App\Models\Product;
use Illuminate\Http\Request;


class ProductController extends Controller
{
    public function index(Request $request)
    {   

        $query = Product::query();

        if($request->has('search') && !empty($request->search)) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('name', 'LIKE', "%{$search}%")
                ->orWhere('description', 'LIKE', "%{$search}%");
            });
        }

        if ($request->has('min_price') && !empty($request->min_price)){
            $query->where('price', '>=', $request->min_price);
        }

        if ($request->has('max_price') && !empty($request->max_price)){
            $query->where('price', '<=', $request->max_price);
        }

        if ($request->has('in_stock') && !empty($request->in_stock)){
            $query->where('stock', '>', 0);
        }

        $perPage = $request->has('per_page') ? (int)$request->per_page : 10;
        $products = $query->paginate($perPage);
        $products->load('category');
        
        return ProductResource::collection($products);
    }

    public function store(Request $request)
    {
        $messages = [
            'name.required' => 'Product name required.',
            
            'description.string' => 'Description must be string.',
            'description.max' => 'Description must not exceed 1000 characters.',

            'price.required' => 'Price Required',
            'price.numeric' => 'Price must be valid',
            'price.min' => 'Invalid price. Price cannot be negative',

            'stock.required' => 'Stock quantity required',
            'stock.integer' => 'Must be a whole number',
            'stock.min' => 'Stock cannot be negative',
        ];

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'nullable|string|max:1000',
            'price' => 'required|numeric|min:0',
            'stock' => 'required|integer|min:0|max:999999',
            'category_id' => 'nullable|integer',
        ]);

        $product = Product::create($validated);
        return response()->json($product, 201);
    }

    public function show($id)
    {
        $product = Product::with('category')->find($id);
        if (!$product) {
            return response()->json(['message' => 'Product not found'], 404);
        }
        return new ProductResource($product);
    }

    public function update(Request $request, $id)
    {
        $product = Product::with('category')->find($id);
        if (!$product) {
            return response()->json(['message' => 'Product not found'], 404);
        }

        $messages = [
            'name.required' => 'Product name required.',
            
            'description.string' => 'Description must be string.',
            'description.max' => 'Description must not exceed 1000 characters.',

            'price.required' => 'Price Required',
            'price.numeric' => 'Price must be valid',
            'price.min' => 'Invalid price. Price cannot be negative',

            'stock.required' => 'Stock quantity required',
            'stock.integer' => 'Must be a whole number',
            'stock.min' => 'Stock cannot be negative',
        ];

        $validated = $request->validate([
            'name' => 'sometimes|string|max:255',
            'description' => 'nullable|string|max:1000',
            'price' => 'sometimes|numeric|min:0',
            'stock' => 'sometimes|integer|min:0|max:999999',
            'category_id' => 'nullable|integer',
        ]);

        $product->update($validated);
        return new ProductResource($product);
    }

    public function destroy($id)
    {
        $product = Product::find($id);
        if (!$product) {
            return response()->json(['message' => 'Product not found'], 404);
        }

        $product->delete();
        return response()->json(['message' => 'Product deleted']);
    }
}