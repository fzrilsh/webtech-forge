<?php

use App\Models\Poster;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

function makeSizedPng(string $name, int $totalBytes): UploadedFile
{
    // Real 1x1 PNG binary padded to exact target byte size (no GD extension needed)
    $pngHeader = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==');
    $padLen = max(0, $totalBytes - strlen($pngHeader));
    return UploadedFile::fake()->createWithContent($name, $pngHeader . str_repeat("\0", $padLen));
}

it('uploads valid image to public disk and returns cover_url', function () {
    Storage::fake('public');

    $file = makeSizedPng('poster.png', 50 * 1024);

    $response = $this->post('/api/posters', [
        'title' => 'Poster Lomba LKS',
        'cover' => $file,
    ], ['Accept' => 'application/json']);

    $response->assertStatus(201)
        ->assertJson([
            'status' => 'success',
            'data' => [
                'poster' => [
                    'title' => 'Poster Lomba LKS',
                ],
            ],
        ]);

    $coverPath = $response->json('data.poster.cover_path');
    $coverUrl = $response->json('data.poster.cover_url');

    expect($coverPath)->toStartWith('covers/');
    expect($coverUrl)->toContain('/storage/covers/');
    Storage::disk('public')->assertExists($coverPath);
});

it('rejects non-image files with 422', function () {
    Storage::fake('public');

    $txt = UploadedFile::fake()->createWithContent('catatan.txt', str_repeat('hello ', 4000));

    $this->post('/api/posters', [
        'title' => 'Bukan Gambar',
        'cover' => $txt,
    ], ['Accept' => 'application/json'])
        ->assertStatus(422)
        ->assertJsonValidationErrors(['cover']);
});

it('rejects images smaller than 10KB or larger than 2048KB with 422', function () {
    Storage::fake('public');

    $tooSmall = makeSizedPng('kecil.png', 5 * 1024);
    $this->post('/api/posters', [
        'title' => 'Terlalu Kecil',
        'cover' => $tooSmall,
    ], ['Accept' => 'application/json'])
        ->assertStatus(422)
        ->assertJsonValidationErrors(['cover']);

    $tooLarge = makeSizedPng('besar.png', 2200 * 1024);
    $this->post('/api/posters', [
        'title' => 'Terlalu Besar',
        'cover' => $tooLarge,
    ], ['Accept' => 'application/json'])
        ->assertStatus(422)
        ->assertJsonValidationErrors(['cover']);
});

it('deletes poster record and physical file from public storage', function () {
    Storage::fake('public');

    $file = makeSizedPng('hapus.png', 40 * 1024);
    $path = $file->store('covers', 'public');
    $poster = Poster::create(['title' => 'Poster Sementara', 'cover_path' => $path]);

    Storage::disk('public')->assertExists($path);

    $this->deleteJson("/api/posters/{$poster->id}")
        ->assertStatus(200)
        ->assertJson([
            'status' => 'success',
            'message' => 'Poster deleted',
        ]);

    Storage::disk('public')->assertMissing($path);
    expect(Poster::find($poster->id))->toBeNull();

    $this->deleteJson('/api/posters/9999')->assertStatus(404);
});
