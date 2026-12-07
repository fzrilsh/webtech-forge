<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Score extends Model
{
    protected $fillable = ['student_id', 'subject', 'value'];

    // TODO: definisikan relasi student(): BelongsTo ke Student::class
}
