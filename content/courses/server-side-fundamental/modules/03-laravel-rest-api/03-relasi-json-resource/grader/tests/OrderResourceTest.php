<?php

use App\Models\Book;
use App\Models\Member;
use App\Models\Order;

it('returns nested order json using OrderResource', function () {
    $member = Member::create(['name' => 'Andi', 'email' => 'andi@sekolah.id']);
    $book = Book::create(['title' => 'Dasar Laravel', 'price' => 50000]);
    $order = Order::create([
        'order_code' => 'ORD-001',
        'member_id' => $member->id,
        'book_id' => $book->id,
        'quantity' => 2,
        'total_price' => 100000,
    ]);

    $response = $this->getJson('/api/orders');

    $response->assertStatus(200)
        ->assertJson([
            'status' => 'success',
            'data' => [
                'orders' => [
                    [
                        'id' => $order->id,
                        'order_code' => 'ORD-001',
                        'quantity' => 2,
                        'total_price' => 100000,
                        'member' => [
                            'id' => $member->id,
                            'name' => 'Andi',
                        ],
                        'book' => [
                            'id' => $book->id,
                            'title' => 'Dasar Laravel',
                        ],
                    ],
                ],
            ],
        ]);
});

it('omits sensitive or unrelated extra fields like member email', function () {
    $member = Member::create(['name' => 'Bela', 'email' => 'rahasia@sekolah.id']);
    $book = Book::create(['title' => 'Dasar React', 'price' => 60000]);
    Order::create([
        'order_code' => 'ORD-002',
        'member_id' => $member->id,
        'book_id' => $book->id,
        'quantity' => 1,
        'total_price' => 60000,
    ]);

    $response = $this->getJson('/api/orders');
    $response->assertStatus(200)
        ->assertJsonMissing(['email' => 'rahasia@sekolah.id']);
});
