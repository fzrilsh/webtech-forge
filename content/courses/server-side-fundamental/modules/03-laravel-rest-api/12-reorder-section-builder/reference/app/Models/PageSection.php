<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PageSection extends Model
{
    protected $fillable = ['title', 'type', 'sort_order'];

    protected $casts = [
        'sort_order' => 'integer',
    ];
}
