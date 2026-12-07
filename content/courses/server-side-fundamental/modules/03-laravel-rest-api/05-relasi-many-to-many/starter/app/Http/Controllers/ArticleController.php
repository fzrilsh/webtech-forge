<?php

namespace App\Http\Controllers;

use App\Models\Article;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class ArticleController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        // TODO: muat with('tags'), filter ?tag=<slug> dengan whereHas, kembalikan status 200
        return response()->json([
            'status' => 'success',
            'data' => ['articles' => []],
        ]);
    }

    public function syncTags(Request $request, int $id): JsonResponse
    {
        // TODO: cek 404, validasi tag_ids (422), jalankan sync(), kembalikan 200 dengan tags termuat
        return response()->json(['status' => 'error', 'message' => 'Not implemented'], 501);
    }
}
