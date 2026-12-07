<?php
declare(strict_types=1);

if (!is_file(__DIR__ . '/config/local.php')) {
    header('Location: /install.php', true, 302);
    exit;
}
require __DIR__ . '/app/bootstrap.php';
?>
<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Sfera</title>
<link rel="stylesheet" href="/assets/css/starter.css">
<script type="module" src="/assets/js/starter.js"></script>
</head>
<body>
<main>
    <h1>Sfera</h1>
    <p id="status" role="status">Загрузка…</p>
    <form id="login" hidden>
        <label>Логин или email <input name="login" autocomplete="username" required></label>
        <label>Пароль <input name="password" type="password" autocomplete="current-password" required></label>
        <button>Войти</button>
    </form>
    <details id="registration" hidden>
        <summary>Зарегистрироваться</summary>
        <form id="register">
            <label>Имя в профиле <input name="display_name" maxlength="80" required></label>
            <label>Логин <input name="username" autocomplete="username" pattern="[A-Za-z][A-Za-z0-9_]{2,31}" required></label>
            <label>Email <input name="email" type="email" autocomplete="email" maxlength="254" required></label>
            <label>Пароль <input name="password" type="password" autocomplete="new-password" minlength="12" maxlength="72" required></label>
            <button>Создать аккаунт</button>
        </form>
    </details>
    <section id="home" aria-label="Sfera" hidden>
        <template id="list-avatar-template">
            <span class="avatar-badge avatar-small" aria-hidden="true">
                <span class="avatar-initial"></span><img alt="" width="36" height="36" hidden>
            </span>
        </template>
        <nav class="home-nav" aria-label="Разделы сайта">
            <button id="show-feed" type="button" aria-pressed="true">Лента</button>
            <button id="show-search" type="button" aria-pressed="false">Поиск</button>
            <button id="open-composer" class="primary-button" type="button" aria-controls="post-create" aria-pressed="false">Создать</button>
            <button id="show-requests" type="button" aria-pressed="false">Друзья</button>
            <button id="show-more" type="button" aria-pressed="false">Ещё</button>
        </nav>
        <section id="feed" class="feed" aria-labelledby="feed-title">
            <h2 id="feed-title" tabindex="-1">Лента</h2>
            <div id="empty-feed" class="empty-feed" hidden>
                <p class="empty-feed-title">Публикаций пока нет</p>
            </div>
            <p id="feed-status" role="status"></p>
            <ul id="feed-posts" class="feed-posts" aria-label="Публикации"></ul>
            <button id="feed-more" type="button" hidden>Показать ещё</button>
            <template id="content-actions-template">
                <details class="content-actions">
                    <summary>⋯</summary>
                    <div class="content-menu">
                        <button class="content-edit" type="button">Редактировать</button>
                        <button class="content-delete" type="button">Удалить</button>
                    </div>
                </details>
                <form class="content-editor" hidden>
                    <label><span></span><textarea name="body" rows="3" required></textarea></label>
                    <div class="composer-actions">
                        <button class="primary-button" type="submit">Сохранить</button>
                        <button class="content-cancel" type="button">Отмена</button>
                    </div>
                </form>
                <p class="content-feedback" role="status"></p>
            </template>
            <template id="post-comments-template">
                <details class="post-comments">
                    <summary>Комментарии</summary>
                    <p class="comments-status" role="status"></p>
                    <ul class="comments-list" aria-label="Комментарии к публикации"></ul>
                    <button class="comments-more" type="button" hidden>Показать ещё комментарии</button>
                    <form class="comment-form" hidden>
                        <label>Текст комментария
                            <textarea name="body" rows="3" maxlength="1000" required></textarea>
                        </label>
                        <button class="primary-button" type="submit" disabled>Отправить комментарий</button>
                    </form>
                </details>
            </template>
        </section>
        <section id="post-create" class="post-create" aria-labelledby="composer-title" hidden>
            <h2 id="composer-title">Новая публикация</h2>
            <form id="composer" class="composer" aria-labelledby="composer-title">
                <label for="post-text">Текст публикации</label>
                <textarea id="post-text" rows="5" maxlength="2000" aria-describedby="composer-hint" required></textarea>
                <p id="composer-hint">Запись будет видна вам и вашим друзьям.</p>
                <div class="composer-actions">
                    <button id="publish-post" class="primary-button" type="submit" disabled>Опубликовать</button>
                    <button id="preview-button" type="button" disabled>Предпросмотр</button>
                    <button id="close-composer" type="button">Назад к ленте</button>
                </div>
                <p id="composer-error" role="alert" hidden></p>
                <div id="post-preview" class="post-preview" role="status" hidden>
                    <h3>Предпросмотр публикации</h3>
                    <p id="preview-text"></p>
                </div>
            </form>
        </section>
        <section id="user-search" class="user-search" aria-label="Поиск" hidden>
            <div id="search-directory">
                <h2 id="search-title">Поиск пользователей</h2>
                <form id="search-form" role="search">
                    <label for="search-query">Имя или логин</label>
                    <input id="search-query" name="q" type="search" maxlength="80">
                    <button class="primary-button" type="submit">Найти</button>
                </form>
                <p id="search-status" role="status"></p>
                <ul id="search-results" class="search-results"></ul>
                <button id="search-more" type="button" hidden>Показать ещё</button>
            </div>
            <section id="search-profile" aria-labelledby="profile-name" hidden>
                <button id="back-to-search" type="button">Назад к результатам</button>
                <h2 id="profile-name" tabindex="-1"></h2>
                <p id="profile-username"></p>
                <span class="avatar-badge avatar-large" aria-hidden="true" hidden>
                    <span class="avatar-initial"></span><img id="profile-avatar" alt="" width="96" height="96" hidden>
                </span>
                <p id="profile-bio" class="profile-bio"></p>
                <p id="profile-status" role="status"></p>
                <button id="profile-edit" type="button" hidden>Редактировать</button>
                <p id="friend-status" role="status"></p>
                <button id="friend-action" class="primary-button" type="button" hidden></button>
                <details id="profile-friends" class="profile-friends" hidden>
                    <summary id="profile-friends-summary">Друзья</summary>
                    <p id="profile-friends-status" role="status"></p>
                    <ul id="profile-friends-list" class="search-results" aria-label="Друзья пользователя"></ul>
                    <button id="profile-friends-more" type="button" hidden>Показать ещё друзей</button>
                </details>
                <h3>Публикации</h3>
                <ul id="profile-posts" class="feed-posts" aria-label="Публикации профиля"></ul>
                <button id="profile-more" type="button" hidden>Показать ещё публикации</button>
            </section>
        </section>
        <section id="friend-requests" class="user-search" aria-labelledby="requests-title" hidden>
            <h2 id="requests-title">Друзья</h2>
            <div class="home-nav">
                <button id="show-friends-list" type="button" aria-pressed="true">Мои друзья</button>
                <button id="show-incoming-list" type="button" aria-pressed="false">Заявки</button>
                <button id="show-outgoing-list" type="button" aria-pressed="false">Отправленные заявки</button>
            </div>
            <p id="requests-status" role="status"></p>
            <ul id="requests-results" class="request-results"></ul>
            <button id="requests-more" type="button" hidden>Показать ещё</button>
        </section>
        <section id="profile-editor" class="user-search" aria-labelledby="profile-editor-title" hidden>
            <button id="settings-back" type="button">Назад в профиль</button>
            <h2 id="profile-editor-title" tabindex="-1">Редактирование профиля</h2>
            <p id="profile-editor-status" role="status"></p>
            <form id="edit-profile">
                <label>Имя <input name="display_name" maxlength="80" required></label>
                <label>Описание <textarea name="bio" maxlength="1000" rows="4"></textarea></label>
                <button class="primary-button">Сохранить профиль</button>
            </form>
            <form id="edit-avatar">
                <h3>Аватар</h3>
                <span class="avatar-badge avatar-large" aria-hidden="true" hidden>
                    <span class="avatar-initial"></span><img id="settings-avatar" alt="" width="96" height="96" hidden>
                </span>
                <label>Файл аватара <input name="avatar" type="file" accept="image/jpeg,image/png,image/webp" required></label>
                <button>Загрузить аватар</button>
                <button id="remove-avatar" type="button" hidden>Убрать аватар</button>
            </form>
        </section>
        <section id="account-settings" class="user-search" aria-labelledby="account-settings-title" hidden>
            <h2 id="account-settings-title" tabindex="-1">Настройки аккаунта</h2>
            <p id="account-settings-status" role="status"></p>
            <div class="theme-settings">
                <label for="color-scheme">Цветовая схема</label>
                <select id="color-scheme">
                    <option value="system">Как в системе</option>
                    <option value="light">Светлая</option>
                    <option value="dark">Тёмная</option>
                </select>
            </div>
            <form id="change-password">
                <h3>Смена пароля</h3>
                <label>Текущий пароль <input name="current_password" type="password" autocomplete="current-password" required></label>
                <label>Новый пароль <input name="new_password" type="password" autocomplete="new-password" minlength="12" maxlength="72" required></label>
                <button>Сменить пароль</button>
            </form>
            <form id="delete-account">
                <h3>Удаление аккаунта</h3>
                <label>Пароль для удаления <input name="password" type="password" autocomplete="current-password" required></label>
                <button>Удалить аккаунт</button>
            </form>
        </section>
        <section id="admin-panel" class="user-search" aria-labelledby="admin-title" hidden>
            <h2 id="admin-title" tabindex="-1">Админка</h2>
            <p id="admin-status" role="status"></p>
            <form id="registration-settings">
                <label><input name="enabled" type="checkbox"> Открыть регистрацию</label>
                <button>Сохранить настройку</button>
            </form>
        </section>
        <section id="more-panel" class="user-search" aria-labelledby="more-title" hidden>
            <h2 id="more-title" tabindex="-1">Ещё</h2>
            <div class="account-card">
                <span class="avatar-badge avatar-medium" aria-hidden="true" hidden>
                    <span class="avatar-initial"></span><img id="more-avatar" alt="" width="72" height="72" hidden>
                </span>
                <div>
                    <h3 id="more-profile-name"></h3>
                    <p id="more-profile-id"></p>
                    <button id="show-own-profile" type="button">Перейти в профиль</button>
                </div>
            </div>
            <nav class="more-nav" aria-label="Все разделы сайта">
                <button type="button" data-open-section="feed">Лента</button>
                <button type="button" data-open-section="search">Поиск</button>
                <button type="button" data-open-section="friends">Друзья</button>
                <button id="show-account-settings" type="button">Настройки</button>
                <button id="show-admin" type="button" hidden>Админка</button>
                <button id="logout" type="button">Выйти</button>
            </nav>
        </section>
    </section>
    <noscript>Для входа включите JavaScript.</noscript>
</main>
</body>
</html>
