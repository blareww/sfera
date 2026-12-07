<?php
declare(strict_types=1);
namespace Sfera;

function friendsController(string $route): never
{
    $read = in_array($route, ["friend-status", "friend-incoming", "friend-outgoing", "friend-list", "profile-friends"], true);
    method($read ? "GET" : "POST");
    $viewer = (int) currentUser()["id"];
    if ($route === "friend-incoming" || $route === "friend-outgoing") {
        pendingFriendRequests($viewer, $route === "friend-outgoing");
    }
    if ($route === "friend-list" || $route === "profile-friends") {
        $profileId = $viewer;
        if ($route === "profile-friends") {
            $profileId = id($_GET["user_id"] ?? null);
            if (!canViewProfileFriends($viewer, visibleProfile($viewer, $profileId))) {
                fail(404, "Список друзей недоступен.");
            }
        }
        listFriends($viewer, $profileId);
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

    $pair = [min($viewer, $target), max($viewer, $target)];
    if ($route === "friend-remove") {
        query("DELETE FROM friendships WHERE user_low = ? AND user_high = ? AND status = 'accepted'", $pair);
        respond(["ok" => true]);
    }
    $recipient = visibleProfile($viewer, $target);
    if ($route === "friend-cancel") {
        query(
            "DELETE FROM friendships WHERE user_low = ? AND user_high = ? AND status = 'pending' AND requester_id = ?",
            [...$pair, $viewer],
        );
    }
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

function visibleProfile(int $viewer, int $target): array
{
    $recipient = one(
        "SELECT u.id, u.username, u.display_name, p.bio, p.requests_from, p.friends_visibility
         FROM users u LEFT JOIN profiles p ON p.user_id = u.id
         WHERE u.id = ? AND u.banned_at IS NULL
           AND NOT EXISTS (SELECT 1 FROM blocks b WHERE b.user_id = ? AND b.blocked_id = u.id)
           AND NOT EXISTS (SELECT 1 FROM blocks b WHERE b.blocked_id = ? AND b.user_id = u.id)",
        [$target, $viewer, $viewer],
    );
    if (!$recipient) {
        fail(404, "Пользователь не найден.");
    }
    return $recipient;
}

function canViewProfileFriends(int $viewer, array $profile): bool
{
    $owner = (int) $profile["id"];
    $visibility = $profile["friends_visibility"] ?? "friends";
    return $viewer === $owner || $visibility === "all" || (
        $visibility === "friends" &&
        friendStatus([min($viewer, $owner), max($viewer, $owner)], $viewer) === "accepted"
    );
}

function acceptedFriendsQuery(): string
{
    return "
        FROM friendships f
        JOIN users u ON u.id = CASE WHEN f.user_low = ? THEN f.user_high ELSE f.user_low END
        WHERE f.status = 'accepted' AND (f.user_low = ? OR f.user_high = ?)
          AND u.banned_at IS NULL
          AND NOT EXISTS (SELECT 1 FROM blocks b WHERE b.user_id = ? AND b.blocked_id = u.id)
          AND NOT EXISTS (SELECT 1 FROM blocks b WHERE b.blocked_id = ? AND b.user_id = u.id)";
}

function countFriends(int $viewer, int $owner): int
{
    $result = one("SELECT COUNT(*) AS count" . acceptedFriendsQuery(), [$owner, $owner, $owner, $viewer, $viewer]);
    return (int) $result["count"];
}

function listFriends(int $viewer, int $owner): never
{
    $users = rows(
        "SELECT u.id, u.display_name, u.username" . acceptedFriendsQuery() . " AND u.id < ? ORDER BY u.id DESC LIMIT 31",
        [$owner, $owner, $owner, $viewer, $viewer, cursor()],
    );
    $next = count($users) > 30 ? (string) $users[29]["id"] : null;
    respond(["users" => array_map(withAvatar(...), array_slice($users, 0, 30)), "next_before" => $next]);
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

function pendingFriendRequests(int $viewer, bool $outgoing): never
{
    $pageSize = 30;
    $requester = $outgoing ? "f.requester_id = ?" : "f.requester_id <> ?";
    $users = rows(
        "SELECT u.id, u.display_name, u.username
         FROM friendships f
         JOIN users u ON u.id = CASE WHEN f.user_low = ? THEN f.user_high ELSE f.user_low END
         WHERE f.status = 'pending' AND (f.user_low = ? OR f.user_high = ?)
           AND $requester AND u.id < ? AND u.banned_at IS NULL
           AND NOT EXISTS (SELECT 1 FROM blocks b WHERE b.user_id = ? AND b.blocked_id = u.id)
           AND NOT EXISTS (SELECT 1 FROM blocks b WHERE b.blocked_id = ? AND b.user_id = u.id)
         ORDER BY u.id DESC LIMIT " . ($pageSize + 1),
        [$viewer, $viewer, $viewer, $viewer, cursor(), $viewer, $viewer],
    );
    $next = count($users) > $pageSize ? (string) $users[$pageSize - 1]["id"] : null;
    respond(["users" => array_map(withAvatar(...), array_slice($users, 0, $pageSize)), "next_before" => $next]);
}
