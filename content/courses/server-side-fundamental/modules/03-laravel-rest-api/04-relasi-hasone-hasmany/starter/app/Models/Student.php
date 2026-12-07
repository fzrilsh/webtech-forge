<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Student extends Model
{
    protected $fillable = ['nis', 'name'];

    // TODO: definisikan relasi profile(): HasOne ke Profile::class
    // TODO: definisikan relasi scores(): HasMany ke Score::class
}
