<?php

namespace App\Http\Controllers;

use App\Models\Student;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class StudentController extends Controller
{
    public function show(int $id): JsonResponse
    {
        // TODO: eager load profile & scores, kembalikan 404 jika tidak ada, atau 200 beserta average_score
        return response()->json(['status' => 'error', 'message' => 'Not implemented'], 501);
    }

    public function storeScore(Request $request, int $id): JsonResponse
    {
        // TODO: validasi subject & value (422), simpan lewat $student->scores()->create(...), kembalikan 201
        return response()->json(['status' => 'error', 'message' => 'Not implemented'], 501);
    }
}
