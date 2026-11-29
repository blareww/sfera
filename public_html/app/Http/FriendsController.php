<?php
declare(strict_types=1);
namespace Sfera;

function friendsController(string $route): never
{
    $read = $route === "friend-status" || $route === "friend-incoming";
    method($read ? "GET" : "POST");
    $viewer = (int) currentUser()["id"];
    if ($route === "friend-incoming") {
        incomingFriendRequests($viewer);
    }
    $data = $read ? $_GET : input();
    only($data, $read ? ["r", "user_id"] : ["user_id"]);
    $target = id($data["user_id"] ?? null);
    if ($viewer === $target) {
        if (!$read) {
            fail(422, "Укажите другого пользователя.");
        }
        respond(["status" => "self"]);
    }

    $recipient = one(
        "SELECT p.requests_from
         FROM users u LEFT JOIN profiles p ON p.user_id = u.id
         WHERE u.id = ? AND u.banned_at IS NULL
           AND NOT EXISTS (SELECT 1 FROM blocks b WHERE b.user_id = ? AND b.blocked_id = u.id)
           AND NOT EXISTS (SELECT 1 FROM blocks b WHERE b.blocked_id = ? AND b.user_id = u.id)",
        [$target, $viewer, $viewer],
    );
    if (!$recipient) {
        fail(404, "Пользователь не найден.");
    }
    $pair = [min($viewer, $target), max($viewer, $target)];
    $state = friendStatus($pair, $viewer);
    $canRequest = $recipient["requests_from"] !== "me";
    if ($route === "friend-request" && $state === "none") {
        if (!$canRequest) {
            fail(403, "Пользователь отключил заявки в друзья.");
        }
        query(
            "INSERT INTO friendships(user_low,user_high,requester_id) VALUES(?,?,?)
             ON DUPLICATE KEY UPDATE requester_id = requester_id",
            [...$pair, $viewer],
        );
        $state = friendStatus($pair, $viewer);
    }
    if ($route === "friend-accept") {
        query(
            "UPDATE friendships SET status = 'accepted'
             WHERE user_low = ? AND user_high = ? AND requester_id = ? AND status = 'pending'",
            [...$pair, $target],
        );
        $state = friendStatus($pair, $viewer);
        if ($state !== "accepted") {
            fail(409, "От этого пользователя нет входящей заявки.");
        }
    }
    respond(["status" => $state === "none" && !$canRequest ? "closed" : $state]);
}

function friendStatus(array $pair, int $viewer): string
{
    $friend = one(
        "SELECT requester_id, status FROM friendships WHERE user_low = ? AND user_high = ?",
        $pair,
    );
    if (!$friend) {
        return "none";
    }
    if ($friend["status"] === "accepted") {
        return "accepted";
    }
    return (int) $friend["requester_id"] === $viewer ? "outgoing" : "incoming";
}

function incomingFriendRequests(int $viewer): never
{
    $pageSize = 30;
    $users = rows(
        "SELECT u.id, u.display_name, u.username
         FROM friendships f JOIN users u ON u.id = f.requester_id
         WHERE f.status = 'pending' AND (f.user_low = ? OR f.user_high = ?)
           AND u.id <> ? AND u.id < ? AND u.banned_at IS NULL
           AND NOT EXISTS (SELECT 1 FROM blocks b WHERE b.user_id = ? AND b.blocked_id = u.id)
           AND NOT EXISTS (SELECT 1 FROM blocks b WHERE b.blocked_id = ? AND b.user_id = u.id)
         ORDER BY u.id DESC LIMIT " . ($pageSize + 1),
        [$viewer, $viewer, $viewer, cursor(), $viewer, $viewer],
    );
    $next = count($users) > $pageSize ? (string) $users[$pageSize - 1]["id"] : null;
    respond(["users" => array_slice($users, 0, $pageSize), "next_before" => $next]);
}
