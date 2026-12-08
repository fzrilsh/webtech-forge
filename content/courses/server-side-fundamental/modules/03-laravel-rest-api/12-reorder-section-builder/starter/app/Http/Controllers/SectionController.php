<?php

namespace App\Http\Controllers;

use App\Models\PageSection;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

class SectionController extends Controller
{
    public function index(): JsonResponse
    {
        // TODO: kembalikan daftar PageSection urut sort_order ascending
        return response()->json(['status' => 'success', 'data' => ['sections' => []]]);
    }

    public function reorder(Request $request): JsonResponse
    {
        // TODO: validasi section_ids (distinct, exists, lengkap semua section) lalu update sort_order 1..N di DB::transaction
        return response()->json(['status' => 'error', 'message' => 'Not implemented'], 501);
    }

    public function move(Request $request, int $id): JsonResponse
    {
        // TODO: validasi direction (up|down), cari tetangga terdekat, tukar sort_order di DB::transaction
        return response()->json(['status' => 'error', 'message' => 'Not implemented'], 501);
    }
}
