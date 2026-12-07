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
require __DIR__ . '/app/Http/ProfileController.php';

$route = $_GET['r'] ?? '';
$friendRoutes = ['friend-status', 'friend-incoming', 'friend-outgoing', 'friend-request', 'friend-accept', 'friend-cancel', 'friend-list', 'profile-friends', 'friend-remove'];
$profileRoutes = ['profile', 'profile-save', 'avatar', 'avatar-upload', 'avatar-remove', 'password-change', 'account-delete'];
$contentRoutes = ['posts', 'comments', 'post-delete', 'comment-delete', 'post-edit', 'comment-edit'];
if (!in_array($route, ['bootstrap', 'login', 'logout', 'register', 'registration', 'search', ...$contentRoutes, ...$profileRoutes, ...$friendRoutes], true)) {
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
if ($route === 'post-delete' || $route === 'comment-delete') {
    Sfera\deleteOwnContent($route);
}
if ($route === 'post-edit' || $route === 'comment-edit') {
    Sfera\editOwnContent($route);
}
if (in_array($route, $profileRoutes, true)) {
    Sfera\profileController($route);
}
Sfera\authController($route);
