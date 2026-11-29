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
    <section id="home" hidden>
        <h2>Главная</h2>
        <p id="greeting"></p>
        <button id="logout" type="button">Выйти</button>
        <form id="registration-settings" hidden>
            <label><input name="enabled" type="checkbox"> Открыть регистрацию</label>
            <button>Сохранить настройку</button>
        </form>
        <nav class="home-nav" aria-label="Разделы сайта">
            <button id="show-feed" type="button" aria-pressed="true">Лента</button>
            <button id="show-search" type="button" aria-pressed="false">Поиск</button>
            <button id="show-requests" type="button" aria-pressed="false">Заявки</button>
        </nav>
        <section id="feed" class="feed" aria-labelledby="feed-title">
            <h2 id="feed-title">Лента</h2>
            <button id="open-composer" class="primary-button" type="button">Создать публикацию</button>
            <div id="empty-feed" class="empty-feed" hidden>
                <p class="empty-feed-title">Публикаций пока нет</p>
            </div>
            <form id="composer" class="composer" aria-labelledby="composer-title" hidden>
                <h3 id="composer-title">Новая публикация</h3>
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
                    <h4>Предпросмотр публикации</h4>
                    <p id="preview-text"></p>
                </div>
            </form>
            <p id="feed-status" role="status"></p>
            <ul id="feed-posts" class="feed-posts" aria-label="Публикации"></ul>
            <button id="feed-more" type="button" hidden>Показать ещё</button>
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
                <p id="friend-status" role="status"></p>
                <button id="friend-action" class="primary-button" type="button" hidden></button>
            </section>
        </section>
        <section id="friend-requests" class="user-search" aria-labelledby="requests-title" hidden>
            <h2 id="requests-title">Входящие заявки</h2>
            <p id="requests-status" role="status"></p>
            <ul id="requests-results" class="request-results"></ul>
            <button id="requests-more" type="button" hidden>Показать ещё</button>
        </section>
    </section>
    <noscript>Для входа включите JavaScript.</noscript>
</main>
</body>
</html>
