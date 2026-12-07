<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Models\Purchase;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

class PurchaseController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        // Validasi product_id & quantity, cek stok di DB::transaction, kurangi stok, simpan Purchase
        return response()->json([]);
    }
}
