<?php
declare(strict_types=1);
namespace Sfera;

function searchUsers(): never
{
    method("GET");
    $viewer = currentUser()["id"];
    $term = field($_GET, "q", 80);
    $escaped = ["!" => "!!", "%" => "!%", "_" => "!_"];
    $name = "%" . strtr($term, $escaped) . "%";
    $login = str_starts_with($term, "@") && $term !== "@" ? substr($term, 1) : $term;
    $username = "%" . strtr($login, $escaped) . "%";
    $pageSize = 30;
    $results = rows(
        "SELECT u.id, u.display_name, u.username
         FROM users u
         WHERE u.id < ? AND u.banned_at IS NULL
           AND NOT EXISTS (SELECT 1 FROM blocks b WHERE b.user_id = ? AND b.blocked_id = u.id)
           AND NOT EXISTS (SELECT 1 FROM blocks b WHERE b.blocked_id = ? AND b.user_id = u.id)
           AND (u.display_name LIKE ? ESCAPE '!' OR u.username LIKE ? ESCAPE '!')
         ORDER BY u.id DESC
         LIMIT " . ($pageSize + 1),
        [cursor(), $viewer, $viewer, $name, $username],
    );
    $hasMore = count($results) > $pageSize;
    if ($hasMore) {
        array_pop($results);
    }
    respond([
        "users" => array_map(withAvatar(...), $results),
        "next_before" => $hasMore ? (string) $results[$pageSize - 1]["id"] : null,
    ]);
}
