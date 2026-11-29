<?php
declare(strict_types=1);

if (!is_file(__DIR__ . '/config/local.php')) {
    http_response_code(503);
    header('Cache-Control: no-store');
    exit;
}
require __DIR__ . '/app/bootstrap.php';
require __DIR__ . '/app/Http/AuthController.php';
require __DIR__ . '/app/Http/SearchController.php';
require __DIR__ . '/app/Http/FriendsController.php';
require __DIR__ . '/app/Http/PostsController.php';
require __DIR__ . '/app/Http/CommentsController.php';

$route = $_GET['r'] ?? '';
$friendRoutes = ['friend-status', 'friend-incoming', 'friend-request', 'friend-accept'];
if (!in_array($route, ['bootstrap', 'login', 'logout', 'register', 'registration', 'search', 'posts', 'comments', ...$friendRoutes], true)) {
    Sfera\fail(404, 'Адрес не найден.');
}
if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    Sfera\csrfCheck();
}
Sfera\rateLimit('request-ip', Sfera\ipHash(), 12000, 60);
if ($route === 'search') {
    Sfera\searchUsers();
}
if (in_array($route, $friendRoutes, true)) {
    Sfera\friendsController($route);
}
if ($route === 'posts') {
    Sfera\postsController();
}
if ($route === 'comments') {
    Sfera\commentsController();
}
Sfera\authController($route);
