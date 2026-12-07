<?php

use App\Models\Article;
use App\Models\Tag;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

it('defines belongsToMany relationships on Article and Tag', function () {
    $article = new Article();
    $tag = new Tag();

    expect($article->tags())->toBeInstanceOf(BelongsToMany::class);
    expect($tag->articles())->toBeInstanceOf(BelongsToMany::class);
});

it('syncs article tags through pivot table', function () {
    $article = Article::create(['title' => 'Pengenalan Laravel', 'body' => 'Konten artikel.']);
    $php = Tag::create(['name' => 'PHP', 'slug' => 'php']);
    $api = Tag::create(['name' => 'REST API', 'slug' => 'rest-api']);
    $sql = Tag::create(['name' => 'SQL', 'slug' => 'sql']);

    $first = $this->postJson("/api/articles/{$article->id}/tags", [
        'tag_ids' => [$php->id, $api->id],
    ]);

    $first->assertStatus(200);
    expect(collect($first->json('data.article.tags'))->pluck('slug')->all())->toBe(['php', 'rest-api']);

    // Sync kedua harus mengganti daftar tag lama, bukan menumpuk
    $second = $this->postJson("/api/articles/{$article->id}/tags", [
        'tag_ids' => [$sql->id],
    ]);

    $second->assertStatus(200);
    expect($article->fresh()->tags->pluck('slug')->all())->toBe(['sql']);
});

it('validates tag_ids and returns 422 or 404 appropriately', function () {
    $article = Article::create(['title' => 'Validasi Pivot', 'body' => 'Isi.']);

    $this->postJson('/api/articles/9999/tags', ['tag_ids' => []])
        ->assertStatus(404);

    $this->postJson("/api/articles/{$article->id}/tags", [
        'tag_ids' => [9999],
    ])->assertStatus(422);
});

it('lists articles filtered by tag slug using whereHas', function () {
    $a1 = Article::create(['title' => 'Belajar Eloquent', 'body' => 'A']);
    $a2 = Article::create(['title' => 'Belajar React', 'body' => 'B']);
    $laravel = Tag::create(['name' => 'Laravel', 'slug' => 'laravel']);
    $react = Tag::create(['name' => 'React', 'slug' => 'react']);

    $a1->tags()->attach($laravel->id);
    $a2->tags()->attach($react->id);

    $res = $this->getJson('/api/articles?tag=laravel');

    $res->assertStatus(200);
    $articles = $res->json('data.articles');
    expect($articles)->toHaveCount(1);
    expect($articles[0]['title'])->toBe('Belajar Eloquent');
    expect($articles[0]['tags'][0]['slug'])->toBe('laravel');
});
