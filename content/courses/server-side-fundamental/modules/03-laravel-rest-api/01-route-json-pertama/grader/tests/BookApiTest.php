<?php

use App\Models\Book;

it('returns books list with success envelope', function () {
    Book::create(['title' => 'Dasar SQL', 'author' => 'Andi', 'stock' => 5]);
    Book::create(['title' => 'Laravel API', 'author' => 'Budi', 'stock' => 3]);

    $response = $this->getJson('/api/books');

    $response->assertStatus(200)
        ->assertJson([
            'status' => 'success',
        ])
        ->assertJsonCount(2, 'data.books')
        ->assertJsonPath('data.books.0.title', 'Dasar SQL')
        ->assertJsonPath('data.books.1.title', 'Laravel API');
});

it('returns single book detail when found', function () {
    $book = Book::create(['title' => 'React Modern', 'author' => 'Citra', 'stock' => 7]);

    $response = $this->getJson('/api/books/' . $book->id);

    $response->assertStatus(200)
        ->assertJson([
            'status' => 'success',
            'data' => [
                'book' => [
                    'id' => $book->id,
                    'title' => 'React Modern',
                    'author' => 'Citra',
                    'stock' => 7,
                ],
            ],
        ]);
});

it('returns 404 json when book is missing', function () {
    $response = $this->getJson('/api/books/9999');

    $response->assertStatus(404)
        ->assertJson([
            'status' => 'error',
            'message' => 'Book not found',
        ]);
});
