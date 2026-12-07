<?php

use App\Models\Book;
use App\Models\Loan;
use App\Models\Member;

it('creates a loan and decrements book stock', function () {
    $member = Member::create(['name' => 'Andi']);
    $book = Book::create(['title' => 'Clean Code', 'stock' => 3]);

    $response = $this->postJson('/api/loans', [
        'member_id' => $member->id,
        'book_id' => $book->id,
    ]);

    $response->assertStatus(201)
        ->assertJson([
            'status' => 'success',
            'data' => [
                'loan' => [
                    'member_id' => $member->id,
                    'book_id' => $book->id,
                    'status' => 'borrowed',
                    'fine_amount' => 0,
                ],
            ],
        ]);

    expect($book->fresh()->stock)->toBe(2);
});

it('rejects borrowing when book stock is zero with 409', function () {
    $member = Member::create(['name' => 'Budi']);
    $book = Book::create(['title' => 'Buku Langka', 'stock' => 0]);

    $this->postJson('/api/loans', [
        'member_id' => $member->id,
        'book_id' => $book->id,
    ])->assertStatus(409)
        ->assertJson([
            'status' => 'error',
            'message' => 'Book out of stock',
        ]);
});

it('enforces max 2 active borrowed loans per member with 409', function () {
    $member = Member::create(['name' => 'Citra']);
    $b1 = Book::create(['title' => 'Buku 1', 'stock' => 5]);
    $b2 = Book::create(['title' => 'Buku 2', 'stock' => 5]);
    $b3 = Book::create(['title' => 'Buku 3', 'stock' => 5]);

    $this->postJson('/api/loans', ['member_id' => $member->id, 'book_id' => $b1->id])->assertStatus(201);
    $this->postJson('/api/loans', ['member_id' => $member->id, 'book_id' => $b2->id])->assertStatus(201);

    $this->postJson('/api/loans', ['member_id' => $member->id, 'book_id' => $b3->id])
        ->assertStatus(409)
        ->assertJson([
            'status' => 'error',
            'message' => 'Borrow limit reached',
        ]);

    expect($b3->fresh()->stock)->toBe(5);
});

it('calculates late fine and restores stock on return', function () {
    $member = Member::create(['name' => 'Dedi']);
    $book = Book::create(['title' => 'Algoritma', 'stock' => 1]);
    $loan = Loan::create([
        'member_id' => $member->id,
        'book_id' => $book->id,
        'status' => 'borrowed',
        'due_date' => '2026-03-01',
        'fine_amount' => 0,
    ]);

    $response = $this->postJson("/api/loans/{$loan->id}/return", [
        'return_date' => '2026-03-04',
    ]);

    $response->assertStatus(200)
        ->assertJson([
            'status' => 'success',
            'data' => [
                'loan' => [
                    'id' => $loan->id,
                    'status' => 'returned',
                    'returned_at' => '2026-03-04',
                    'fine_amount' => 6000,
                ],
            ],
        ]);

    expect($book->fresh()->stock)->toBe(2);
});

it('rejects returning an already returned loan with 409', function () {
    $member = Member::create(['name' => 'Eka']);
    $book = Book::create(['title' => 'Struktur Data', 'stock' => 2]);
    $loan = Loan::create([
        'member_id' => $member->id,
        'book_id' => $book->id,
        'status' => 'returned',
        'due_date' => '2026-03-01',
        'returned_at' => '2026-03-01',
        'fine_amount' => 0,
    ]);

    $this->postJson("/api/loans/{$loan->id}/return")
        ->assertStatus(409)
        ->assertJson([
            'status' => 'error',
            'message' => 'Loan already returned',
        ]);
});
