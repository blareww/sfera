<?php
declare(strict_types=1);
namespace Sfera;

function commentsController(): never
{
    method("GET", "POST");
    $viewer = currentUser();
    $write = $_SERVER["REQUEST_METHOD"] === "POST";
    $data = $write ? input() : $_GET;
    only($data, $write ? ["post_id", "body"] : ["r", "post_id", "before"]);
    $postId = id($data["post_id"] ?? null);
    $viewerId = (int) $viewer["id"];

    $result = transaction(function () use ($write, $data, $viewer, $viewerId, $postId): array {
        if (!visiblePosts($viewerId, $postId, $postId, 1)) {
            fail(404, "Публикация не найдена.");
        }
        if ($write) {
            $body = field($data, "body", 1000, 1);
            if (preg_match('/^\s*$/uD', $body)) {
                fail(422, "Введите текст комментария.");
            }
            query("INSERT INTO comments(post_id,user_id,body) VALUES(?,?,?)", [$postId, $viewerId, $body]);
            $commentId = db()->lastInsertId();
            $comment = one("SELECT id, user_id, body, created_at FROM comments WHERE id = ?", [$commentId]);
            return ["comment" => commentResponse($comment + $viewer)];
        }
        $pageSize = 30;
        $comments = rows(
            "SELECT c.id, c.user_id, c.body, c.created_at, u.username, u.display_name
             FROM comments c JOIN users u ON u.id = c.user_id
             WHERE c.post_id = ? AND c.id < ? AND c.deleted_at IS NULL AND u.banned_at IS NULL
               AND NOT EXISTS (SELECT 1 FROM blocks b WHERE b.user_id = ? AND b.blocked_id = c.user_id)
               AND NOT EXISTS (SELECT 1 FROM blocks b WHERE b.blocked_id = ? AND b.user_id = c.user_id)
             ORDER BY c.id DESC LIMIT " . ($pageSize + 1),
            [$postId, cursor(), $viewerId, $viewerId],
        );
        $next = count($comments) > $pageSize ? (string) $comments[$pageSize - 1]["id"] : null;
        return [
            "comments" => array_map(commentResponse(...), array_slice($comments, 0, $pageSize)),
            "next_before" => $next,
        ];
    });
    respond($result, $write ? 201 : 200);
}

function commentResponse(array $comment): array
{
    return [
        "id" => (int) $comment["id"],
        "body" => $comment["body"],
        "created_at" => str_replace(" ", "T", $comment["created_at"]) . "Z",
        "author" => [
            "id" => (int) $comment["user_id"],
            "username" => $comment["username"],
            "display_name" => $comment["display_name"],
        ],
    ];
}
