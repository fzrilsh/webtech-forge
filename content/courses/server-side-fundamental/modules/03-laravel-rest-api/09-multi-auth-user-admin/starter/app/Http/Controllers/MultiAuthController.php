<?php

namespace App\Http\Controllers;

use App\Models\Admin;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;

class MultiAuthController extends Controller
{
    public function userLogin(Request $request): JsonResponse
    {
        // TODO: validasi email & password (422), cek User + Hash::check (401), terbitkan token (200)
        return response()->json(['status' => 'error', 'message' => 'Not implemented'], 501);
    }

    public function adminLogin(Request $request): JsonResponse
    {
        // TODO: validasi email & password (422), cek Admin + Hash::check (401), terbitkan token (200)
        return response()->json(['status' => 'error', 'message' => 'Not implemented'], 501);
    }

    public function userMe(Request $request): JsonResponse
    {
        // TODO: kembalikan actor_type 'user' dan $request->user('user')
        return response()->json(['status' => 'error', 'message' => 'Not implemented'], 501);
    }

    public function adminDashboard(Request $request): JsonResponse
    {
        // TODO: kembalikan actor_type 'admin', $request->user('admin'), dan total_users
        return response()->json(['status' => 'error', 'message' => 'Not implemented'], 501);
    }
}
