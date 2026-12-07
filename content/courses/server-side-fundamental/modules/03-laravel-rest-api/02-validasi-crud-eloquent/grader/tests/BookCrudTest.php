<?php

use App\Models\Book;

it('creates a new book with valid payload and returns 201', function () {
    $response = $this->postJson('/api/books', [
        'title' => 'Belajar HTTP',
        'author' => 'Dewi',
        'stock' => 10,
    ]);

    $response->assertStatus(201)
        ->assertJson([
            'status' => 'success',
            'data' => [
                'book' => [
                    'title' => 'Belajar HTTP',
                    'author' => 'Dewi',
                    'stock' => 10,
                ],
            ],
        ]);

    expect(Book::where('title', 'Belajar HTTP')->exists())->toBeTrue();
});

it('returns standardized 422 validation envelope when payload invalid', function () {
    $response = $this->postJson('/api/books', [
        'title' => '',
        'stock' => -3,
    ]);

    $response->assertStatus(422)
        ->assertJson([
            'status' => 'error',
            'message' => 'Invalid request data',
        ])
        ->assertJsonStructure([
            'status',
            'message',
            'errors' => ['title', 'author', 'stock'],
        ]);
});

it('updates an existing book via PUT', function () {
    $book = Book::create(['title' => 'Judul Lama', 'author' => 'Eko', 'stock' => 4]);

    $response = $this->putJson('/api/books/' . $book->id, [
        'title' => 'Judul Baru',
        'author' => 'Eko Prasetyo',
        'stock' => 12,
    ]);

    $response->assertStatus(200)
        ->assertJson([
            'status' => 'success',
            'data' => [
                'book' => [
                    'id' => $book->id,
                    'title' => 'Judul Baru',
                    'author' => 'Eko Prasetyo',
                    'stock' => 12,
                ],
            ],
        ]);
});
