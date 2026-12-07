<?php

namespace App\Http\Controllers;

use App\Models\Poster;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;

class PosterController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        // TODO: validasi title & cover (image, mimes jpg/jpeg/png/webp, between 10..2048 KB), simpan ke disk 'public', kembalikan 201 + cover_url
        return response()->json(['status' => 'error', 'message' => 'Not implemented'], 501);
    }

    public function destroy(int $id): JsonResponse
    {
        // TODO: cek 404, hapus file di Storage::disk('public'), hapus record Poster, kembalikan 200
        return response()->json(['status' => 'error', 'message' => 'Not implemented'], 501);
    }
}
