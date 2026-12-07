<?php

namespace App\Http\Controllers;

use App\Models\Book;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class BookController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        // Validasi input, kembalikan 422 jika gagal, atau 201 setelah Book::create()
        return response()->json([]);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        // Cari buku, validasi input, update data, kembalikan 200
        return response()->json([]);
    }
}
