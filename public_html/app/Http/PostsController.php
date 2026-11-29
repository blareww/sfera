<?php
declare(strict_types=1);
namespace Sfera;

function postsController(): never
{
    method("GET", "POST");
    $viewer = currentUser();
    if ($_SERVER["REQUEST_METHOD"] === "POST") {
        createPost($viewer);
    }

    $pageSize = 30;
    $posts = visiblePosts((int) $viewer["id"], 1, cursor() - 1, $pageSize + 1);
    $next = count($posts) > $pageSize ? (string) $posts[$pageSize - 1]["id"] : null;
    respond(["posts" => array_map(postResponse(...), array_slice($posts, 0, $pageSize)), "next_before" => $next]);
}

function visiblePosts(int $viewerId, int $firstId, int $lastId, int $limit): array
{
    return rows(
        "SELECT p.id, p.user_id, p.body, p.visibility, p.created_at, u.username, u.display_name
         FROM posts p
         JOIN users u ON u.id = p.user_id
         LEFT JOIN friendships f
             ON f.user_low = LEAST(p.user_id, ?)
            AND f.user_high = GREATEST(p.user_id, ?)
            AND f.status = 'accepted'
         WHERE p.id BETWEEN ? AND ? AND p.deleted_at IS NULL AND u.banned_at IS NULL
           AND (p.user_id = ? OR p.visibility = 'all'
                OR (p.visibility = 'friends' AND f.user_low IS NOT NULL))
           AND NOT EXISTS (SELECT 1 FROM blocks b WHERE b.user_id = ? AND b.blocked_id = p.user_id)
           AND NOT EXISTS (SELECT 1 FROM blocks b WHERE b.blocked_id = ? AND b.user_id = p.user_id)
           AND NOT EXISTS (SELECT 1 FROM hidden_posts h WHERE h.user_id = ? AND h.post_id = p.id)
         ORDER BY p.id DESC LIMIT " . $limit,
        [$viewerId, $viewerId, $firstId, $lastId, $viewerId, $viewerId, $viewerId, $viewerId],
    );
}

function createPost(array $author): never
{
    $data = input();
    only($data, ["body", "visibility"]);
    $body = field($data, "body", 2000, 1);
    if (preg_match('/^\s*$/uD', $body)) {
        fail(422, "Введите текст публикации.");
    }
    $data += ["visibility" => "friends"];
    $visibility = choice($data["visibility"], ["all", "friends", "me"]);

    $post = transaction(function () use ($author, $body, $visibility): array {
        query("INSERT INTO posts(user_id,body,visibility) VALUES(?,?,?)", [$author["id"], $body, $visibility]);
        $id = db()->lastInsertId();
        $post = one("SELECT id, user_id, body, visibility, created_at FROM posts WHERE id = ?", [$id]);
        return postResponse($post + $author);
    });
    respond(["post" => $post], 201);
}

function postResponse(array $post): array
{
    return [
        "id" => (int) $post["id"],
        "body" => $post["body"],
        "visibility" => $post["visibility"],
        "created_at" => str_replace(" ", "T", $post["created_at"]) . "Z",
        "author" => [
            "id" => (int) $post["user_id"],
            "username" => $post["username"],
            "display_name" => $post["display_name"],
        ],
    ];
}
