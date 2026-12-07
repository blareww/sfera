<?php
declare(strict_types=1);
namespace Sfera;

function profileController(string $route): never
{
    method(in_array($route, ["profile", "avatar"], true) ? "GET" : "POST");
    $viewer = currentUser();
    $userId = (int) $viewer["id"];

    switch ($route) {
        case "profile":
        case "avatar":
            $target = isset($_GET["user_id"]) ? id($_GET["user_id"]) : $userId;
            $profile = visibleProfile($userId, $target);
            if ($route === "avatar") {
                $image = @fopen(avatarPath($target), "rb");
                if (!$image) {
                    fail(404, "Аватар не найден.");
                }
                header("Content-Type: image/jpeg");
                fpassthru($image);
                fclose($image);
                exit();
            }
            respond(profileResponse($profile, $userId));
        case "profile-save":
            $data = input();
            only($data, ["display_name", "bio"]);
            $name = field($data, "display_name", 80, 1);
            $bio = field($data, "bio", 1000);
            transaction(function () use ($userId, $name, $bio): void {
                query("UPDATE users SET display_name = ? WHERE id = ?", [$name, $userId]);
                query("INSERT INTO profiles(user_id,bio) VALUES(?,?) ON DUPLICATE KEY UPDATE bio = ?", [
                    $userId, $bio, $bio,
                ]);
            });
            respond(profileResponse(visibleProfile($userId, $userId), $userId));
        case "avatar-upload":
            uploadProfileAvatar($userId);
        case "avatar-remove":
            changeAvatarFile($userId);
            respond(["avatar" => false]);
        case "password-change":
            $data = input();
            only($data, ["current_password", "new_password"]);
            rateLimit("password-change", (string) $userId, 5, 3600);
            checkProfilePassword($data["current_password"] ?? null, $viewer);
            $hash = hashPassword(validatePassword($data["new_password"] ?? null));
            $changed = query("UPDATE users SET password_hash = ?, session_version = session_version + 1
                             WHERE id = ? AND password_hash = ?", [$hash, $userId, $viewer["password_hash"]]);
            if (!$changed->rowCount()) {
                fail(409, "Пароль уже изменился. Войдите снова.");
            }
            signIn(userRow($userId));
            respond(["ok" => true, "csrf" => csrfToken()]);
        case "account-delete":
            $data = input();
            only($data, ["password"]);
            rateLimit("account-delete", (string) $userId, 5, 3600);
            transaction(function () use ($userId, $data): void {
                $admins = rows("SELECT id FROM users WHERE role = 'admin' AND banned_at IS NULL ORDER BY id FOR UPDATE");
                $user = one("SELECT password_hash, role FROM users WHERE id = ? FOR UPDATE", [$userId]);
                if (!$user) {
                    fail(401, "Войдите в аккаунт.");
                }
                checkProfilePassword($data["password"] ?? null, $user);
                if ($user["role"] === "admin" && count($admins) < 2) {
                    fail(409, "Нельзя удалить последнего администратора сайта.");
                }
                removeAvatarFile(avatarPath($userId));
                query("DELETE FROM users WHERE id = ?", [$userId]);
            });
            destroySession();
            respond(["ok" => true]);
    }
    fail(404, "Адрес не найден.");
}

function profileResponse(array $profile, int $viewer): array
{
    return withAvatar([
        "id" => $profile["id"],
        "username" => $profile["username"],
        "display_name" => $profile["display_name"],
        "bio" => $profile["bio"] ?? "",
        "friends_count" => canViewProfileFriends($viewer, $profile) ? countFriends($viewer, (int) $profile["id"]) : null,
    ]);
}

function withAvatar(array $account): array
{
    $account["id"] = (int) $account["id"];
    $account["avatar"] = is_file(avatarPath($account["id"]));
    return $account;
}

function checkProfilePassword(mixed $password, array $user): void
{
    if (!is_string($password) || strlen($password) > 1024 || !password_verify($password, $user["password_hash"])) {
        fail(403, "Текущий пароль неверен.");
    }
}

function avatarPath(int $userId): string
{
    return config()["storage"] . "/private/avatar-" . $userId . ".jpg";
}

function removeAvatarFile(string $path): void
{
    if (is_file($path) && !@unlink($path)) {
        fail(500, "Не удалось удалить аватар.");
    }
}

function changeAvatarFile(int $userId, ?string $temporary = null): void
{
    transaction(function () use ($userId, $temporary): void {
        if (!one("SELECT id FROM users WHERE id = ? FOR UPDATE", [$userId])) {
            fail(401, "Войдите в аккаунт.");
        }
        $path = avatarPath($userId);
        if ($temporary === null) {
            removeAvatarFile($path);
        } elseif (!@rename($temporary, $path)) {
            fail(500, "Не удалось сохранить аватар.");
        }
    });
}

function uploadProfileAvatar(int $userId): never
{
    rateLimit("profile-avatar", (string) $userId, 30, 3600);
    $file = $_FILES["avatar"] ?? [];
    if (($file["error"] ?? null) === UPLOAD_ERR_INI_SIZE || ($file["size"] ?? 0) > 5 * 1024 * 1024) {
        fail(413, "Аватар должен занимать не больше 5 МБ.");
    }
    $path = $file["tmp_name"] ?? null;
    if (($file["error"] ?? null) !== UPLOAD_ERR_OK || !is_string($path) || !is_uploaded_file($path)) {
        fail(422, "Выберите файл изображения.");
    }
    $size = @getimagesize($path);
    if (!$size || !in_array($size[2], [IMAGETYPE_JPEG, IMAGETYPE_PNG, IMAGETYPE_WEBP], true)
        || $size[0] * $size[1] > 8000000) {
        fail(422, "Выберите JPEG, PNG или WebP с разрешением до 8 мегапикселей.");
    }
    $data = file_get_contents($path);
    $image = $data === false ? false : @imagecreatefromstring($data);
    if (!$image) {
        fail(422, "Не удалось прочитать изображение.");
    }
    $ratio = min(1, 512 / max($size[0], $size[1]));
    $width = max(1, (int) round($size[0] * $ratio));
    $height = max(1, (int) round($size[1] * $ratio));
    $output = imagecreatetruecolor($width, $height);
    imagefill($output, 0, 0, imagecolorallocate($output, 255, 255, 255));
    imagecopyresampled($output, $image, 0, 0, 0, 0, $width, $height, $size[0], $size[1]);
    $temporary = tempnam(dirname(avatarPath($userId)), "avatar-");
    if ($temporary === false) {
        fail(500, "Не удалось подготовить аватар.");
    }
    try {
        if (!imagejpeg($output, $temporary, 85)) {
            fail(500, "Не удалось обработать аватар.");
        }
        changeAvatarFile($userId, $temporary);
    } finally {
        if (is_file($temporary)) {
            unlink($temporary);
        }
    }
    respond(["avatar" => true]);
}
