<?php

use App\Models\User;
use Illuminate\Support\Facades\Hash;

it('registers a user with validation and issues token', function () {
    $bad = $this->postJson('/api/auth/register', [
        'name' => 'Rina',
        'email' => 'rina@sekolah.id',
        'password' => 'rahasia123',
        'password_confirmation' => 'tidak-sama',
    ]);
    $bad->assertStatus(422);

    $ok = $this->postJson('/api/auth/register', [
        'name' => 'Rina',
        'email' => 'rina@sekolah.id',
        'password' => 'rahasia123',
        'password_confirmation' => 'rahasia123',
    ]);

    $ok->assertStatus(201)
        ->assertJsonStructure(['status', 'data' => ['user' => ['id', 'name', 'email'], 'token']])
        ->assertJsonMissingPath('data.user.password');

    // Email duplikat harus gagal 422
    $this->postJson('/api/auth/register', [
        'name' => 'Rina 2',
        'email' => 'rina@sekolah.id',
        'password' => 'rahasia123',
        'password_confirmation' => 'rahasia123',
    ])->assertStatus(422);
});

it('logs in valid user and rejects wrong credentials with 401', function () {
    User::create([
        'name' => 'Andi',
        'email' => 'andi@sekolah.id',
        'password' => Hash::make('rahasia123'),
    ]);

    $this->postJson('/api/auth/login', [
        'email' => 'andi@sekolah.id',
        'password' => 'salah123',
    ])->assertStatus(401)
        ->assertJson([
            'status' => 'error',
            'message' => 'Invalid credentials',
        ]);

    $ok = $this->postJson('/api/auth/login', [
        'email' => 'andi@sekolah.id',
        'password' => 'rahasia123',
    ]);
    $ok->assertStatus(200)
        ->assertJsonStructure(['status', 'data' => ['user' => ['id', 'email'], 'token']]);
});

it('returns authenticated profile on /api/auth/me and rejects guest', function () {
    $this->getJson('/api/auth/me')->assertStatus(401);

    $user = User::create([
        'name' => 'Budi',
        'email' => 'budi@sekolah.id',
        'password' => Hash::make('rahasia123'),
    ]);
    $token = $user->createToken('api')->plainTextToken;

    $this->withHeader('Authorization', 'Bearer ' . $token)
        ->getJson('/api/auth/me')
        ->assertStatus(200)
        ->assertJson([
            'status' => 'success',
            'data' => [
                'user' => [
                    'id' => $user->id,
                    'email' => 'budi@sekolah.id',
                ],
            ],
        ]);
});

it('revokes current access token on logout', function () {
    $user = User::create([
        'name' => 'Citra',
        'email' => 'citra@sekolah.id',
        'password' => Hash::make('rahasia123'),
    ]);
    $token = $user->createToken('api')->plainTextToken;

    $this->withHeader('Authorization', 'Bearer ' . $token)
        ->postJson('/api/auth/logout')
        ->assertStatus(200)
        ->assertJson([
            'status' => 'success',
            'message' => 'Logged out',
        ]);

    expect($user->tokens()->count())->toBe(0);

    app('auth')->forgetGuards();

    $this->withHeader('Authorization', 'Bearer ' . $token)
        ->getJson('/api/auth/me')
        ->assertStatus(401);
});
