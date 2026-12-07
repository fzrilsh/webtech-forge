<?php

namespace App\Http\Controllers;

use App\Models\Book;
use App\Models\Loan;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

class LoanController extends Controller
{
    public function borrow(Request $request): JsonResponse
    {
        // TODO: validasi input (422), cek stok buku & kuota pinjam maks 2 (409), buat Loan (201)
        return response()->json(['status' => 'error', 'message' => 'Not implemented'], 501);
    }

    public function returnBook(Request $request, int $id): JsonResponse
    {
        // TODO: cek 404, cek sudah dikembalikan (409), hitung denda 2000/hari jika lewat due_date, kembalikan stok & status 200
        return response()->json(['status' => 'error', 'message' => 'Not implemented'], 501);
    }
}
