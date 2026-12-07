<?php
declare(strict_types=1);

$token = $_POST['token'] ?? $_GET['token'] ?? '';
if (!is_string($token) || !preg_match('/^[a-f0-9]{32,128}$/i', $token)) {
    http_response_code(400);
    echo 'Token akses database tidak valid atau sudah kedaluwarsa. Silakan buka kembali dari halaman tugas.';
    exit;
}

$internalSecret = getenv('INTERNAL_API_SECRET') ?: '';
$coreApiUrl = getenv('CORE_API_INTERNAL_URL') ?: 'http://core-api:8080';

$payload = json_encode(['token' => $token], JSON_THROW_ON_ERROR);
$ch = curl_init($coreApiUrl . '/internal/pma/exchange');
curl_setopt_array($ch, [
    CURLOPT_POST => true,
    CURLOPT_POSTFIELDS => $payload,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_TIMEOUT => 5,
    CURLOPT_HTTPHEADER => [
        'Content-Type: application/json',
        'X-Internal-Secret: ' . $internalSecret,
    ],
]);

$responseBody = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

if ($responseBody === false || $httpCode !== 200) {
    http_response_code(403);
    echo 'Sesi pengelola database tidak ditemukan atau sudah terpakai. Silakan klik tombol Buka Pengelola Database lagi.';
    exit;
}

$creds = json_decode($responseBody, true);
if (!is_array($creds) || empty($creds['user']) || empty($creds['password']) || empty($creds['database'])) {
    http_response_code(500);
    echo 'Gagal memproses kredensial sandbox.';
    exit;
}

$sessionName = 'WebTechForgePMA';
session_name($sessionName);
@session_set_cookie_params([
    'lifetime' => 3600,
    'path' => '/pma/',
    'httponly' => true,
    'samesite' => 'Lax',
]);
session_start();

$_SESSION['PMA_single_signon_user'] = $creds['user'];
$_SESSION['PMA_single_signon_password'] = $creds['password'];
$_SESSION['PMA_single_signon_host'] = $creds['host'] ?? 'sandbox-mysql';
$_SESSION['PMA_single_signon_port'] = (string)($creds['port'] ?? '3306');
$_SESSION['PMA_single_signon_cfgupdate'] = [
    'only_db' => $creds['database'],
    'ShowCreateDb' => false,
];
$_SESSION['PMA_single_signon_HMAC_secret'] = hash('sha1', $sessionName . '|' . $creds['user']);

session_write_close();

$targetDb = urlencode($creds['database']);
$redirectUrl = '/pma/index.php?db=' . $targetDb;

$isFetch = strtolower($_SERVER['HTTP_X_REQUESTED_WITH'] ?? '') === 'fetch'
    || str_contains($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json');

if ($isFetch) {
    header('Content-Type: application/json');
    echo json_encode(['ok' => true, 'redirectUrl' => $redirectUrl]);
    exit;
}

header('Location: ' . $redirectUrl, true, 302);
exit;
