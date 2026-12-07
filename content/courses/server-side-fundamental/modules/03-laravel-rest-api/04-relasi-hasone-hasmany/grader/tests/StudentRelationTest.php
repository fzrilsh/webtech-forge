<?php

use App\Models\Profile;
use App\Models\Score;
use App\Models\Student;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

it('defines hasOne, hasMany, and belongsTo Eloquent relationships', function () {
    $student = new Student();
    $profile = new Profile();
    $score = new Score();

    expect($student->profile())->toBeInstanceOf(HasOne::class);
    expect($student->scores())->toBeInstanceOf(HasMany::class);
    expect($profile->student())->toBeInstanceOf(BelongsTo::class);
    expect($score->student())->toBeInstanceOf(BelongsTo::class);
});

it('shows student with eager loaded profile, scores, and average score', function () {
    $student = Student::create(['nis' => '2026001', 'name' => 'Budi Santoso']);
    $student->profile()->create(['phone' => '08123456789', 'address' => 'Bandung']);
    $student->scores()->createMany([
        ['subject' => 'PHP Dasar', 'value' => 85],
        ['subject' => 'Basis Data', 'value' => 95],
    ]);

    $response = $this->getJson("/api/students/{$student->id}");

    $response->assertStatus(200)
        ->assertJson([
            'status' => 'success',
            'data' => [
                'student' => [
                    'id' => $student->id,
                    'nis' => '2026001',
                    'name' => 'Budi Santoso',
                    'profile' => [
                        'phone' => '08123456789',
                        'address' => 'Bandung',
                    ],
                ],
                'average_score' => 90,
            ],
        ]);

    expect($response->json('data.student.scores'))->toHaveCount(2);
});

it('returns 404 when student is not found', function () {
    $this->getJson('/api/students/9999')
        ->assertStatus(404)
        ->assertJson([
            'status' => 'error',
            'message' => 'Student not found',
        ]);
});

it('creates a score via hasMany relation and validates score range', function () {
    $student = Student::create(['nis' => '2026002', 'name' => 'Siti Aminah']);

    $this->postJson("/api/students/{$student->id}/scores", [
        'subject' => 'Laravel',
        'value' => 150,
    ])->assertStatus(422);

    $ok = $this->postJson("/api/students/{$student->id}/scores", [
        'subject' => 'Laravel',
        'value' => 92,
    ]);

    $ok->assertStatus(201)
        ->assertJson([
            'status' => 'success',
            'data' => [
                'score' => [
                    'student_id' => $student->id,
                    'subject' => 'Laravel',
                    'value' => 92,
                ],
            ],
        ]);

    expect($student->fresh()->scores)->toHaveCount(1);
});
