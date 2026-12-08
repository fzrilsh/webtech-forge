<?php

use App\Models\PageSection;

it('lists webpage sections ordered by sort_order ascending', function () {
    PageSection::create(['title' => 'Footer', 'type' => 'footer', 'sort_order' => 4]);
    PageSection::create(['title' => 'Hero Banner', 'type' => 'hero', 'sort_order' => 1]);
    PageSection::create(['title' => 'Harga Paket', 'type' => 'pricing', 'sort_order' => 3]);
    PageSection::create(['title' => 'Fitur Utama', 'type' => 'features', 'sort_order' => 2]);

    $response = $this->getJson('/api/sections');

    $response->assertStatus(200);
    $titles = collect($response->json('data.sections'))->pluck('title')->all();
    expect($titles)->toBe(['Hero Banner', 'Fitur Utama', 'Harga Paket', 'Footer']);
});

it('reorders all sections atomically and updates sort_order in database', function () {
    $s1 = PageSection::create(['title' => 'Hero', 'type' => 'hero', 'sort_order' => 1]);
    $s2 = PageSection::create(['title' => 'Fitur', 'type' => 'features', 'sort_order' => 2]);
    $s3 = PageSection::create(['title' => 'Testimoni', 'type' => 'testimonial', 'sort_order' => 3]);
    $s4 = PageSection::create(['title' => 'Footer', 'type' => 'footer', 'sort_order' => 4]);

    $response = $this->putJson('/api/sections/reorder', [
        'section_ids' => [$s4->id, $s1->id, $s3->id, $s2->id],
    ]);

    $response->assertStatus(200);
    $sections = $response->json('data.sections');
    expect(collect($sections)->pluck('id')->all())->toBe([$s4->id, $s1->id, $s3->id, $s2->id]);
    expect(collect($sections)->pluck('sort_order')->all())->toBe([1, 2, 3, 4]);

    expect($s4->fresh()->sort_order)->toBe(1);
    expect($s1->fresh()->sort_order)->toBe(2);
    expect($s3->fresh()->sort_order)->toBe(3);
    expect($s2->fresh()->sort_order)->toBe(4);
});

it('rejects duplicate, incomplete, or nonexistent section_ids with 422', function () {
    $s1 = PageSection::create(['title' => 'Hero', 'type' => 'hero', 'sort_order' => 1]);
    $s2 = PageSection::create(['title' => 'Fitur', 'type' => 'features', 'sort_order' => 2]);
    $s3 = PageSection::create(['title' => 'Footer', 'type' => 'footer', 'sort_order' => 3]);

    // Duplikat ID
    $this->putJson('/api/sections/reorder', [
        'section_ids' => [$s1->id, $s1->id, $s3->id],
    ])->assertStatus(422);

    // Kurang lengkap (hanya 2 dari 3)
    $this->putJson('/api/sections/reorder', [
        'section_ids' => [$s2->id, $s1->id],
    ])->assertStatus(422)
        ->assertJson([
            'status' => 'error',
            'message' => 'All section IDs must be included',
        ]);

    // ID tidak ada
    $this->putJson('/api/sections/reorder', [
        'section_ids' => [$s1->id, $s2->id, 9999],
    ])->assertStatus(422);

    // Pastikan urutan lama di database tetap utuh
    expect($s1->fresh()->sort_order)->toBe(1);
    expect($s2->fresh()->sort_order)->toBe(2);
    expect($s3->fresh()->sort_order)->toBe(3);
});

it('moves a section up or down by swapping sort_order and respects boundaries', function () {
    $s1 = PageSection::create(['title' => 'Hero', 'type' => 'hero', 'sort_order' => 1]);
    $s2 = PageSection::create(['title' => 'Fitur', 'type' => 'features', 'sort_order' => 2]);
    $s3 = PageSection::create(['title' => 'Footer', 'type' => 'footer', 'sort_order' => 3]);

    $this->postJson('/api/sections/9999/move', ['direction' => 'up'])->assertStatus(404);
    $this->postJson("/api/sections/{$s2->id}/move", ['direction' => 'left'])->assertStatus(422);

    // Geser s2 (order 2) ke atas -> bertukar dengan s1 (order 1)
    $up = $this->postJson("/api/sections/{$s2->id}/move", ['direction' => 'up']);
    $up->assertStatus(200);
    expect($s2->fresh()->sort_order)->toBe(1);
    expect($s1->fresh()->sort_order)->toBe(2);

    // Geser s2 (sekarang di paling atas / order 1) ke atas lagi -> tetap aman di posisi 1
    $top = $this->postJson("/api/sections/{$s2->id}/move", ['direction' => 'up']);
    $top->assertStatus(200);
    expect($s2->fresh()->sort_order)->toBe(1);

    // Geser s1 (order 2) ke bawah -> bertukar dengan s3 (order 3)
    $down = $this->postJson("/api/sections/{$s1->id}/move", ['direction' => 'down']);
    $down->assertStatus(200);
    expect(collect($down->json('data.sections'))->pluck('id')->all())->toBe([$s2->id, $s3->id, $s1->id]);
});
