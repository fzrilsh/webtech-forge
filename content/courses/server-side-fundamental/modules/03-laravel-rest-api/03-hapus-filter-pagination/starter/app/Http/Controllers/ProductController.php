<?php

namespace App\Http\Controllers;

use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProductController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        // TODO: filter ?search=, ?category=, ?sort=price_asc|price_desc, lalu ->paginate($perPage)
        return response()->json([
            'status' => 'success',
            'data' => ['items' => []],
            'meta' => [
                'current_page' => 1,
                'per_page' => 5,
                'total' => 0,
                'last_page' => 1,
            ],
        ]);
    }

    public function destroy(int $id): JsonResponse
    {
        // TODO: cek 404, cek orderItems()->exists() untuk 409, lalu hapus (200)
        return response()->json(['status' => 'error', 'message' => 'Not implemented'], 501);
    }
}
