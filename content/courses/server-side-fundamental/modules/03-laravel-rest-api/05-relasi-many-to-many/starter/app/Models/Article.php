<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Article extends Model
{
    protected $fillable = ['title', 'body'];

    // TODO: definisikan relasi tags(): BelongsToMany ke Tag::class lewat pivot 'article_tag'
}
