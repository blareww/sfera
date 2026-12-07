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
    $owner = isset($_GET["user_id"]) ? id($_GET["user_id"]) : null;
    $posts = visiblePosts((int) $viewer["id"], 1, cursor() - 1, $pageSize + 1, $owner);
    $next = count($posts) > $pageSize ? (string) $posts[$pageSize - 1]["id"] : null;
    respond(["posts" => array_map(postResponse(...), array_slice($posts, 0, $pageSize)), "next_before" => $next]);
}

function visiblePosts(int $viewerId, int $firstId, int $lastId, int $limit, ?int $owner = null): array
{
    $params = [$viewerId, $viewerId, $firstId, $lastId, $viewerId, $viewerId, $viewerId, $viewerId];
    if ($owner !== null) {
        $params[] = $owner;
    }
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
         " . ($owner !== null ? "AND p.user_id = ? " : "") . "ORDER BY p.id DESC LIMIT " . $limit,
        $params,
    );
}

function deleteOwnContent(string $route): never
{
    method("POST");
    $viewerId = (int) currentUser()["id"];
    $data = input();
    only($data, ["id"]);
    $table = $route === "post-delete" ? "posts" : "comments";
    $contentId = id($data["id"] ?? null);
    $changed = query("UPDATE $table SET deleted_at = UTC_TIMESTAMP() WHERE id = ? AND user_id = ? AND deleted_at IS NULL", [
        $contentId, $viewerId,
    ]);
    if (!$changed->rowCount() && !one("SELECT id FROM $table WHERE id = ? AND user_id = ?", [$contentId, $viewerId])) {
        fail(404, "Запись не найдена.");
    }
    respond(["ok" => true]);
}

function editOwnContent(string $route): never
{
    method("POST");
    $viewerId = (int) currentUser()["id"];
    $data = input();
    only($data, ["id", "body"]);
    $contentId = id($data["id"] ?? null);
    $comment = $route === "comment-edit";
    $body = contentBody($data, $comment);
    $table = $comment ? "comments" : "posts";
    $fields = $comment ? "id, post_id" : "id";
    transaction(function () use ($comment, $fields, $table, $contentId, $viewerId, $body): void {
        $entry = one("SELECT $fields FROM $table WHERE id = ? AND user_id = ? AND deleted_at IS NULL FOR UPDATE", [
            $contentId, $viewerId,
        ]);
        if (!$entry) {
            fail(404, "Запись не найдена.");
        }
        if ($comment) {
            $postId = (int) $entry["post_id"];
            if (!visiblePosts($viewerId, $postId, $postId, 1)) {
                fail(404, "Публикация не найдена.");
            }
        }
        query("UPDATE $table SET body = ? WHERE id = ? AND user_id = ?", [$body, $contentId, $viewerId]);
    });
    respond(["body" => $body]);
}

function contentBody(array $data, bool $comment): string
{
    $body = field($data, "body", $comment ? 1000 : 2000, 1);
    if (preg_match('/^\s*$/uD', $body)) {
        fail(422, $comment ? "Введите текст комментария." : "Введите текст публикации.");
    }
    return $body;
}

function createPost(array $author): never
{
    $data = input();
    only($data, ["body", "visibility"]);
    $body = contentBody($data, false);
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
        "author" => withAvatar([
            "id" => (int) $post["user_id"],
            "username" => $post["username"],
            "display_name" => $post["display_name"],
        ]),
    ];
}
