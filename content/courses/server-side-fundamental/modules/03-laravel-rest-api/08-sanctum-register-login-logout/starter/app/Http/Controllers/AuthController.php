<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;

class AuthController extends Controller
{
    public function register(Request $request): JsonResponse
    {
        // TODO: validasi name, email unique, password confirmed -> 201 {user, token}
        return response()->json(['status' => 'error', 'message' => 'Not implemented'], 501);
    }

    public function login(Request $request): JsonResponse
    {
        // TODO: validasi email & password, cek Hash::check (401 jika salah), kembalikan 200 {user, token}
        return response()->json(['status' => 'error', 'message' => 'Not implemented'], 501);
    }

    public function me(Request $request): JsonResponse
    {
        // TODO: kembalikan $request->user()
        return response()->json(['status' => 'error', 'message' => 'Not implemented'], 501);
    }

    public function logout(Request $request): JsonResponse
    {
        // TODO: hapus currentAccessToken() dan kembalikan 200
        return response()->json(['status' => 'error', 'message' => 'Not implemented'], 501);
    }
}
