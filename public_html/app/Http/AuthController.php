<?php
declare(strict_types=1);
namespace Sfera;
function authController(string $route): never
{
    if ($route === "bootstrap") {
        method("GET");
        $u = currentUser(false);
        $settings = siteSettings();
        $registrationEnabled = $settings["registration"] === "1";
        respond([
            "csrf" => csrfToken(),
            "user" => $u ? publicUser($u) : null,
            "registration_open" => $registrationEnabled && $settings["maintenance"] !== "1",
            "registration_enabled" => $registrationEnabled,
            "can_manage_registration" => $u && permission($u, "site.manage"),
        ]);
    }
    method("POST");
    $d = input();
    if ($route === "logout") {
        destroySession();
        respond(["ok" => true]);
    }
    if ($route === "register") {
        registerAccount($d);
    }
    if ($route === "registration") {
        $admin = currentUser();
        requirePermission($admin, "site.manage");
        only($d, ["enabled"]);
        $enabled = boolValue($d["enabled"] ?? null) === 1;
        query("UPDATE site_settings SET setting_value=? WHERE setting_key='registration'", [
            $enabled ? "1" : "0",
        ]);
        respond(["registration_enabled" => $enabled]);
    }
    if ($route === "login") {
        only($d, ["login", "password"]);
        $login = strtolower(field($d, "login", 254, 1));
        $password = $d["password"] ?? "";
        if (!is_string($password) || strlen($password) > 1024) {
            fail(422, "Проверьте пароль.");
        }
        rateLimit("login-ip", ipHash(), 30, 900);
        rateLimit("login-account", hash("sha256", $login), 10, 900);
        $u = one("SELECT * FROM users WHERE username=? OR email=?", [
            $login,
            $login,
        ]);
        // A real fixed bcrypt hash equalizes unknown-account verification work.
        $valid = password_verify(
            $password,
            $u["password_hash"] ??
                '$2y$12$O8EvTrYi.LbtSyRcxeKK6OAisMd47DHNCuiy5Tm51OmuXD.nNu5WW',
        );
        $ok = $u && $valid && !$u["banned_at"];
        query(
            "INSERT INTO login_attempts(account_hash,ip_hash,success) VALUES(?,?,?)",
            [
                hash_hmac("sha256", $login, config()["app_key"]),
                ipHash(),
                (int) $ok,
            ],
        );
        if (!$ok) {
            if ($u && in_array($u["role"], ["admin", "moderator"], true)) {
                audit("admin.login_failed", "user", (int) $u["id"], null);
            }
            usleep(random_int(120000, 250000));
            fail(401, "Неверные данные входа.");
        }
        if (
            siteSettings()["maintenance"] === "1" &&
            !permission($u, "admin.access")
        ) {
            fail(503, "Ведутся технические работы.");
        }
        if (
            password_needs_rehash(
                $u["password_hash"],
                defined("PASSWORD_ARGON2ID")
                    ? PASSWORD_ARGON2ID
                    : PASSWORD_BCRYPT,
                defined("PASSWORD_ARGON2ID")
                    ? ["memory_cost" => 65536, "time_cost" => 3, "threads" => 1]
                    : ["cost" => 12],
            )
        ) {
            query("UPDATE users SET password_hash=? WHERE id=?", [
                hashPassword($password),
                $u["id"],
            ]);
        }
        signIn($u);
        if (permission($u, "admin.access")) {
            audit("admin.login", "user", (int) $u["id"]);
        }
        respond([
            "user" => publicUser($u),
            "csrf" => csrfToken(),
        ]);
    }
    fail(404, "Адрес не найден.");
}

function registerAccount(array $data): never
{
    if (currentUser(false)) {
        fail(409, "Для регистрации выйдите из текущего аккаунта.");
    }
    $settings = siteSettings();
    if ($settings["registration"] !== "1" || $settings["maintenance"] === "1") {
        fail(503, "Регистрация закрыта.");
    }
    only($data, ["username", "email", "display_name", "password"]);
    rateLimit("registration", ipHash(), 10, 3600);
    $username = strtolower(field($data, "username", 32, 3));
    if (!preg_match('/^[a-z][a-z0-9_]{2,31}$/D', $username)) {
        fail(422, "Логин должен начинаться с латинской буквы. Используйте 3–32 буквы, цифры или подчёркивания.");
    }
    $email = strtolower(field($data, "email", 254, 3));
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        fail(422, "Проверьте адрес электронной почты.");
    }
    $name = field($data, "display_name", 80, 1);
    $hash = hashPassword(validatePassword($data["password"] ?? null));
    try {
        transaction(function () use ($username, $email, $name, $hash): void {
            query("INSERT INTO users(username,email,display_name,password_hash) VALUES(?,?,?,?)", [
                $username, $email, $name, $hash,
            ]);
            query("INSERT INTO profiles(user_id) VALUES(?)", [(int) db()->lastInsertId()]);
        });
    } catch (\PDOException $error) {
        if ((int) ($error->errorInfo[1] ?? 0) === 1062) {
            fail(409, "Логин или адрес уже используется.");
        }
        throw $error;
    }
    respond(["ok" => true], 201);
}
