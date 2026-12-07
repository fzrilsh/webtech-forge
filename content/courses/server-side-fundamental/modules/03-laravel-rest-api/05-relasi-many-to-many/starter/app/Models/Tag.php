<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Tag extends Model
{
    protected $fillable = ['name', 'slug'];

    // TODO: definisikan relasi articles(): BelongsToMany ke Article::class lewat pivot 'article_tag'
}
