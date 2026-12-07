<?php

namespace App\Http\Controllers;

use App\Models\Book;
use Illuminate\Http\JsonResponse;

class BookController extends Controller
{
    public function index(): JsonResponse
    {
        // Ambil semua buku urut id ascending lalu kembalikan JSON status 200
        return response()->json([]);
    }

    public function show(int $id): JsonResponse
    {
        // Cari buku berdasarkan $id; kembalikan 404 JSON jika tidak ada
        return response()->json([]);
    }
}
