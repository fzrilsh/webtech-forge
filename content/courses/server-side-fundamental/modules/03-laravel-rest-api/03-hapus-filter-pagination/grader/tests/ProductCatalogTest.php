<?php

use App\Models\OrderItem;
use App\Models\Product;

it('paginates products with meta envelope', function () {
    for ($i = 1; $i <= 7; $i++) {
        Product::create([
            'name' => "Buku Laravel Jilid $i",
            'category' => 'Buku',
            'price' => 20000 + $i * 5000,
            'stock' => 10,
        ]);
    }

    $response = $this->getJson('/api/products?per_page=3&page=2');

    $response->assertStatus(200)
        ->assertJson([
            'status' => 'success',
            'meta' => [
                'current_page' => 2,
                'per_page' => 3,
                'total' => 7,
                'last_page' => 3,
            ],
        ]);

    expect($response->json('data.items'))->toHaveCount(3);
    expect($response->json('data.items.0.name'))->toBe('Buku Laravel Jilid 4');
});

it('filters by search and category and sorts by price', function () {
    Product::create(['name' => 'Buku PHP Dasar', 'category' => 'Buku', 'price' => 45000, 'stock' => 5]);
    Product::create(['name' => 'Buku Laravel Lanjut', 'category' => 'Buku', 'price' => 85000, 'stock' => 3]);
    Product::create(['name' => 'Buku Catatan Saku', 'category' => 'Alat Tulis', 'price' => 12000, 'stock' => 20]);
    Product::create(['name' => 'Pulpen Gel', 'category' => 'Alat Tulis', 'price' => 8000, 'stock' => 50]);

    $response = $this->getJson('/api/products?search=Buku&category=Buku&sort=price_desc');

    $response->assertStatus(200);
    $items = $response->json('data.items');
    expect($items)->toHaveCount(2);
    expect($items[0]['name'])->toBe('Buku Laravel Lanjut');
    expect($items[1]['name'])->toBe('Buku PHP Dasar');
});

it('prevents deleting a product referenced by order items with 409', function () {
    $product = Product::create(['name' => 'Kamus API', 'category' => 'Buku', 'price' => 55000, 'stock' => 4]);
    OrderItem::create(['product_id' => $product->id, 'quantity' => 2]);

    $response = $this->deleteJson("/api/products/{$product->id}");

    $response->assertStatus(409)
        ->assertJson([
            'status' => 'error',
            'message' => 'Product is still referenced by orders',
        ]);

    expect(Product::find($product->id))->not->toBeNull();
});

it('deletes unreferenced product with 200 and returns 404 when missing', function () {
    $product = Product::create(['name' => 'Stiker LKS', 'category' => 'Merchandise', 'price' => 10000, 'stock' => 30]);

    $this->deleteJson("/api/products/{$product->id}")
        ->assertStatus(200)
        ->assertJson([
            'status' => 'success',
            'message' => 'Product deleted',
        ]);

    expect(Product::find($product->id))->toBeNull();

    $this->deleteJson('/api/products/9999')
        ->assertStatus(404)
        ->assertJson([
            'status' => 'error',
            'message' => 'Product not found',
        ]);
});
