<?php

use App\Models\Product;
use App\Models\User;
use Illuminate\Support\Facades\Hash;

it('authenticates user and issues sanctum token', function () {
    User::create([
        'name' => 'Siswa',
        'email' => 'siswa@sekolah.id',
        'password' => Hash::make('rahasia123'),
    ]);

    $bad = $this->postJson('/api/login', [
        'email' => 'siswa@sekolah.id',
        'password' => 'salah',
    ]);
    $bad->assertStatus(401);

    $ok = $this->postJson('/api/login', [
        'email' => 'siswa@sekolah.id',
        'password' => 'rahasia123',
    ]);
    $ok->assertStatus(200)
        ->assertJsonStructure(['status', 'data' => ['token']]);
});

it('rejects unauthenticated purchase with 401', function () {
    $product = Product::create(['name' => 'Buku Catatan', 'price' => 15000, 'stock' => 5]);

    $this->postJson('/api/purchases', [
        'product_id' => $product->id,
        'quantity' => 1,
    ])->assertStatus(401);
});

it('creates purchase atomically and deducts stock', function () {
    $user = User::create([
        'name' => 'Siswa',
        'email' => 'beli@sekolah.id',
        'password' => Hash::make('rahasia123'),
    ]);
    $product = Product::create(['name' => 'Kamus Web', 'price' => 40000, 'stock' => 10]);

    $token = $user->createToken('api')->plainTextToken;

    $response = $this->withHeader('Authorization', 'Bearer ' . $token)
        ->postJson('/api/purchases', [
            'product_id' => $product->id,
            'quantity' => 3,
        ]);

    $response->assertStatus(201)
        ->assertJson([
            'status' => 'success',
            'data' => [
                'purchase' => [
                    'product_id' => $product->id,
                    'quantity' => 3,
                    'total_amount' => 120000,
                ],
            ],
        ]);

    expect($product->fresh()->stock)->toBe(7);
});

it('returns 409 conflict when requested quantity exceeds stock', function () {
    $user = User::create([
        'name' => 'Siswa',
        'email' => 'stok@sekolah.id',
        'password' => Hash::make('rahasia123'),
    ]);
    $product = Product::create(['name' => 'Pulpen', 'price' => 5000, 'stock' => 2]);
    $token = $user->createToken('api')->plainTextToken;

    $response = $this->withHeader('Authorization', 'Bearer ' . $token)
        ->postJson('/api/purchases', [
            'product_id' => $product->id,
            'quantity' => 5,
        ]);

    $response->assertStatus(409)
        ->assertJson([
            'status' => 'error',
            'message' => 'Not enough stock',
        ]);

    expect($product->fresh()->stock)->toBe(2);
});
