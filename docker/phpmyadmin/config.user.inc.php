<?php
declare(strict_types=1);

$cfg['Servers'][1]['auth_type'] = 'signon';
$cfg['Servers'][1]['SignonSession'] = 'WebTechForgePMA';
$cfg['Servers'][1]['SignonCookieParams'] = [
    'lifetime' => 3600,
    'path' => '/pma/',
    'httponly' => true,
    'samesite' => 'Lax',
];
$cfg['Servers'][1]['SignonURL'] = '/pma/signon.php';
$cfg['Servers'][1]['LogoutURL'] = '/';
$cfg['Servers'][1]['AllowNoPassword'] = false;

$cfg['ShowCreateDb'] = false;
$cfg['ShowServerInfo'] = false;
$cfg['ShowPhpInfo'] = false;
$cfg['ShowChgPassword'] = false;
$cfg['VersionCheck'] = false;
$cfg['NavigationDisplayServers'] = false;
$cfg['LoginCookieValidity'] = 3600;
