<?php

namespace App\Models;

use Illuminate\Foundation\Auth\User as Authenticatable;
use Laravel\Sanctum\HasApiTokens;

// TODO: lengkapi trait HasApiTokens, $fillable, dan $hidden untuk model Admin
class Admin extends Authenticatable
{
}
