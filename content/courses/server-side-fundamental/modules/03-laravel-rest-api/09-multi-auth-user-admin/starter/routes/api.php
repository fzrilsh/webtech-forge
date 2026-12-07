<?php

use App\Http\Controllers\MultiAuthController;
use Illuminate\Support\Facades\Route;

// Daftarkan /user/login, /admin/login, GET /user/me (middleware auth:user), dan GET /admin/dashboard (middleware auth:admin)
