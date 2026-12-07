<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Profile extends Model
{
    protected $fillable = ['student_id', 'phone', 'address'];

    // TODO: definisikan relasi student(): BelongsTo ke Student::class
}
