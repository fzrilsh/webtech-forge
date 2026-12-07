<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\PurchaseController;
use Illuminate\Support\Facades\Route;

// Daftarkan POST /login dan route terproteksi POST /purchases dengan middleware auth:sanctum
