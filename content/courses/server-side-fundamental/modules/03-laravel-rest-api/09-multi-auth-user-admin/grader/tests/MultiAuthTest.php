<?php

use App\Models\Admin;
use App\Models\User;
use Illuminate\Support\Facades\Hash;

it('configures separate user and admin sanctum guards in auth.php', function () {
    expect(config('auth.providers.admins.driver'))->toBe('eloquent');
    expect(config('auth.providers.admins.model'))->toBe(Admin::class);

    expect(config('auth.guards.user'))->toBe([
        'driver' => 'sanctum',
        'provider' => 'users',
    ]);
    expect(config('auth.guards.admin'))->toBe([
        'driver' => 'sanctum',
        'provider' => 'admins',
    ]);
});

it('authenticates user and accesses /api/user/me via auth:user', function () {
    $user = User::create([
        'name' => 'Siswa Biasa',
        'email' => 'user@sekolah.id',
        'password' => Hash::make('rahasia123'),
    ]);

    $this->postJson('/api/user/login', [
        'email' => 'user@sekolah.id',
        'password' => 'salah',
    ])->assertStatus(401);

    $login = $this->postJson('/api/user/login', [
        'email' => 'user@sekolah.id',
        'password' => 'rahasia123',
    ]);
    $login->assertStatus(200)
        ->assertJsonStructure(['status', 'data' => ['token', 'user' => ['id', 'email']]]);

    $token = $login->json('data.token');

    $this->withHeader('Authorization', 'Bearer ' . $token)
        ->getJson('/api/user/me')
        ->assertStatus(200)
        ->assertJson([
            'status' => 'success',
            'data' => [
                'actor_type' => 'user',
                'user' => [
                    'id' => $user->id,
                    'email' => 'user@sekolah.id',
                ],
            ],
        ]);
});

it('authenticates admin and accesses /api/admin/dashboard via auth:admin', function () {
    User::create([
        'name' => 'Siswa 1',
        'email' => 's1@sekolah.id',
        'password' => Hash::make('rahasia123'),
    ]);

    $admin = Admin::create([
        'name' => 'Super Admin',
        'email' => 'admin@sekolah.id',
        'password' => Hash::make('admin12345'),
    ]);

    $this->postJson('/api/admin/login', [
        'email' => 'admin@sekolah.id',
        'password' => 'salah',
    ])->assertStatus(401);

    $login = $this->postJson('/api/admin/login', [
        'email' => 'admin@sekolah.id',
        'password' => 'admin12345',
    ]);
    $login->assertStatus(200)
        ->assertJsonStructure(['status', 'data' => ['token', 'admin' => ['id', 'email']]]);

    $token = $login->json('data.token');

    $this->withHeader('Authorization', 'Bearer ' . $token)
        ->getJson('/api/admin/dashboard')
        ->assertStatus(200)
        ->assertJson([
            'status' => 'success',
            'data' => [
                'actor_type' => 'admin',
                'admin' => [
                    'id' => $admin->id,
                    'email' => 'admin@sekolah.id',
                ],
                'total_users' => 1,
            ],
        ]);
});

it('blocks cross-guard token access between user and admin', function () {
    $user = User::create([
        'name' => 'Siswa Cross',
        'email' => 'crossuser@sekolah.id',
        'password' => Hash::make('rahasia123'),
    ]);
    $admin = Admin::create([
        'name' => 'Admin Cross',
        'email' => 'crossadmin@sekolah.id',
        'password' => Hash::make('admin12345'),
    ]);

    $userToken = $user->createToken('user-api')->plainTextToken;
    $adminToken = $admin->createToken('admin-api')->plainTextToken;

    // Token User dilarang mengakses endpoint auth:admin
    $this->withHeader('Authorization', 'Bearer ' . $userToken)
        ->getJson('/api/admin/dashboard')
        ->assertStatus(401);

    app('auth')->forgetGuards();

    // Token Admin dilarang mengakses endpoint auth:user
    $this->withHeader('Authorization', 'Bearer ' . $adminToken)
        ->getJson('/api/user/me')
        ->assertStatus(401);
});
