const status = document.querySelector('#status');
const login = document.querySelector('#login');
const home = document.querySelector('#home');
const logout = document.querySelector('#logout');
const registration = document.querySelector('#registration');
const register = document.querySelector('#register');
const registrationSettings = document.querySelector('#registration-settings');
const emptyFeed = document.querySelector('#empty-feed');
const openComposer = document.querySelector('#open-composer');
const closeComposer = document.querySelector('#close-composer');
const composer = document.querySelector('#composer');
const postText = document.querySelector('#post-text');
const previewButton = document.querySelector('#preview-button');
const postPreview = document.querySelector('#post-preview');
const previewText = document.querySelector('#preview-text');
const publishButton = document.querySelector('#publish-post');
const composerError = document.querySelector('#composer-error');
const feedStatus = document.querySelector('#feed-status');
const feedPosts = document.querySelector('#feed-posts');
const feedMore = document.querySelector('#feed-more');
const postCommentsTemplate = document.querySelector('#post-comments-template');
const postDateFormat = new Intl.DateTimeFormat('ru', { dateStyle: 'medium', timeStyle: 'short' });
const feed = document.querySelector('#feed');
const feedButton = document.querySelector('#show-feed');
const searchButton = document.querySelector('#show-search');
const searchSection = document.querySelector('#user-search');
const searchDirectory = document.querySelector('#search-directory');
const searchForm = document.querySelector('#search-form');
const searchStatus = document.querySelector('#search-status');
const searchResults = document.querySelector('#search-results');
const searchMore = document.querySelector('#search-more');
const profile = document.querySelector('#search-profile');
const profileName = document.querySelector('#profile-name');
const profileUsername = document.querySelector('#profile-username');
const friendStatus = document.querySelector('#friend-status');
const friendAction = document.querySelector('#friend-action');
const requestsButton = document.querySelector('#show-requests');
const requestsSection = document.querySelector('#friend-requests');
const requestsStatus = document.querySelector('#requests-status');
const requestsResults = document.querySelector('#requests-results');
const requestsMore = document.querySelector('#requests-more');
let csrf;
let searchVersion = 0;
let activeQuery = '';
let nextBefore = null;
let selectedResult = null;
let profileUser = null;
let profileVersion = 0;
let requestsVersion = 0;
let requestsBefore = null;
let feedVersion = 0;
let feedBefore = null;
let publishVersion = 0;

async function request(route, payload, parameters = {}) {
    const headers = { Accept: 'application/json' };
    const options = { headers };
    if (payload !== undefined) {
        headers['Content-Type'] = 'application/json';
        headers['X-CSRF-Token'] = csrf;
        options.method = 'POST';
        options.body = JSON.stringify(payload);
    }
    const query = new URLSearchParams({ r: route, ...parameters });
    const response = await fetch('/api.php?' + query, options);
    const result = await response.json();
    if (!response.ok) {
        throw new Error(result.error?.message ?? 'Запрос не выполнен.');
    }
    csrf = result.data.csrf ?? csrf;
    return result.data;
}

function show(user) {
    document.querySelector('#greeting').textContent = user ? 'Вы вошли как ' + user.display_name + '.' : '';
    login.hidden = Boolean(user);
    home.hidden = !user;
    registration.hidden = true;
    registration.open = false;
    registrationSettings.hidden = true;
    if (!user) {
        ++publishVersion;
        ++feedVersion;
        postText.readOnly = false;
        closeComposer.disabled = false;
        composer.reset();
        updateComposer();
        feedPosts.replaceChildren();
        feedStatus.textContent = '';
        feedBefore = null;
        feedMore.hidden = true;
        showComposer(false);
        emptyFeed.hidden = true;
        setHomeSection('feed');
        searchVersion++;
        activeQuery = '';
        nextBefore = null;
        selectedResult = null;
        searchForm.reset();
        searchResults.replaceChildren();
        searchStatus.textContent = '';
        searchMore.hidden = true;
        searchDirectory.hidden = false;
        profile.hidden = true;
        profileName.textContent = '';
        profileUsername.textContent = '';
        profileUser = null;
        profileVersion++;
        requestsVersion++;
        requestsBefore = null;
        requestsResults.replaceChildren();
        requestsStatus.textContent = '';
        requestsMore.hidden = true;
    }
    status.textContent = '';
}

function showError(error) {
    status.textContent = error.message;
}

login.addEventListener('submit', async event => {
    event.preventDefault();
    const submit = login.querySelector('button');
    submit.disabled = true;
    try {
        await request('login', Object.fromEntries(new FormData(login)));
        login.reset();
        register.reset();
        await refresh();
    } catch (error) {
        showError(error);
    } finally {
        submit.disabled = false;
    }
});

register.addEventListener('submit', async event => {
    event.preventDefault();
    const submit = register.querySelector('button');
    submit.disabled = true;
    try {
        const fields = Object.fromEntries(new FormData(register));
        await request('register', fields);
        register.reset();
        registration.open = false;
        login.elements.login.value = fields.username.toLowerCase();
        login.elements.password.focus();
        status.textContent = 'Аккаунт создан. Войдите с новым паролем.';
    } catch (error) {
        showError(error);
    } finally {
        submit.disabled = false;
    }
});

registrationSettings.addEventListener('submit', async event => {
    event.preventDefault();
    const submit = registrationSettings.querySelector('button');
    const checkbox = registrationSettings.elements.enabled;
    submit.disabled = true;
    checkbox.disabled = true;
    try {
        const result = await request('registration', { enabled: checkbox.checked });
        checkbox.checked = result.registration_enabled;
        status.textContent = checkbox.checked ? 'Регистрация открыта.' : 'Регистрация закрыта.';
    } catch (error) {
        showError(error);
    } finally {
        checkbox.disabled = false;
        submit.disabled = false;
    }
});

logout.addEventListener('click', async () => {
    logout.disabled = true;
    try {
        await request('logout', {});
        show(null);
        await refresh();
    } catch (error) {
        showError(error);
    } finally {
        logout.disabled = false;
    }
});

function showComposer(open) {
    openComposer.hidden = open;
    composer.hidden = !open;
}

function updateComposer() {
    const unavailable = postText.readOnly || !postText.value.trim();
    previewButton.disabled = unavailable;
    publishButton.disabled = unavailable;
    postPreview.hidden = true;
    previewText.textContent = '';
    composerError.hidden = true;
    composerError.textContent = '';
}

function renderPost(post) {
    const item = document.createElement('li');
    item.className = 'feed-post';
    const author = document.createElement('h3');
    author.textContent = post.author.display_name;
    const time = document.createElement('time');
    time.dateTime = post.created_at;
    time.textContent = postDateFormat.format(new Date(post.created_at));
    const body = document.createElement('p');
    body.textContent = post.body;
    item.append(author, time, body, renderPostComments(post.id));
    return item;
}

function renderComment(comment) {
    const item = document.createElement('li');
    const author = document.createElement('strong');
    author.textContent = comment.author.display_name;
    const body = document.createElement('p');
    body.textContent = comment.body;
    item.append(author, body);
    return item;
}

function renderPostComments(postId) {
    const panel = postCommentsTemplate.content.firstElementChild.cloneNode(true);
    const status = panel.querySelector('.comments-status');
    const list = panel.querySelector('.comments-list');
    const more = panel.querySelector('.comments-more');
    const form = panel.querySelector('form');
    const input = form.elements.body;
    const submit = form.querySelector('button');
    let cursor = null;
    let busy = false;

    function updateButtons() {
        submit.disabled = busy || !input.value.trim();
        more.disabled = busy;
    }

    async function load(before = null) {
        if (busy) {
            return;
        }
        busy = true;
        updateButtons();
        status.textContent = 'Загрузка комментариев…';
        try {
            const parameters = { post_id: postId };
            if (before) {
                parameters.before = before;
            }
            const result = await request('comments', undefined, parameters);
            const items = result.comments.map(renderComment);
            if (before) {
                list.append(...items);
            } else {
                list.replaceChildren(...items);
            }
            cursor = result.next_before;
            more.textContent = 'Показать ещё комментарии';
            more.hidden = !cursor;
            form.hidden = false;
            status.textContent = list.childElementCount ? '' : 'Комментариев пока нет.';
        } catch (error) {
            status.textContent = error.message;
            more.textContent = 'Повторить загрузку';
            more.hidden = false;
            if (!before) {
                cursor = null;
                list.replaceChildren();
                form.hidden = true;
            }
        } finally {
            busy = false;
            updateButtons();
        }
    }

    panel.addEventListener('toggle', () => {
        if (panel.open) {
            load();
        }
    });
    more.addEventListener('click', () => load(cursor));
    input.addEventListener('input', updateButtons);
    form.addEventListener('submit', async event => {
        event.preventDefault();
        const body = input.value.trim();
        if (busy || !body) {
            return;
        }
        busy = true;
        input.readOnly = true;
        updateButtons();
        status.textContent = 'Сохраняем комментарий…';
        try {
            const result = await request('comments', { post_id: postId, body });
            list.prepend(renderComment(result.comment));
            form.reset();
            status.textContent = 'Комментарий добавлен.';
        } catch (error) {
            status.textContent = error.message;
        } finally {
            busy = false;
            input.readOnly = false;
            updateButtons();
        }
    });
    return panel;
}

async function loadFeed(before = null) {
    const version = ++feedVersion;
    feedMore.disabled = true;
    feedStatus.textContent = 'Загрузка ленты…';
    try {
        const result = await request('posts', undefined, before ? { before } : {});
        if (version !== feedVersion) {
            return;
        }
        const items = result.posts.map(renderPost);
        if (before) {
            feedPosts.append(...items);
        } else {
            feedPosts.replaceChildren(...items);
        }
        feedBefore = result.next_before;
        emptyFeed.hidden = feedPosts.childElementCount > 0;
        feedStatus.textContent = '';
    } catch (error) {
        if (version === feedVersion) {
            emptyFeed.hidden = true;
            feedStatus.textContent = error.message;
        }
    } finally {
        if (version === feedVersion) {
            feedMore.disabled = false;
            feedMore.hidden = !feedBefore;
        }
    }
}

openComposer.addEventListener('click', () => {
    showComposer(true);
    postText.focus();
});

closeComposer.addEventListener('click', () => {
    showComposer(false);
    openComposer.focus();
});

postText.addEventListener('input', updateComposer);

previewButton.addEventListener('click', () => {
    const text = postText.value.trim();
    if (text) {
        postPreview.hidden = false;
        previewText.textContent = text;
    }
});

composer.addEventListener('submit', async event => {
    event.preventDefault();
    const body = postText.value.trim();
    if (postText.readOnly || !body) {
        return;
    }
    const version = ++publishVersion;
    postText.readOnly = true;
    closeComposer.disabled = true;
    updateComposer();
    try {
        await request('posts', { body, visibility: 'friends' });
        if (version === publishVersion) {
            composer.reset();
            showComposer(false);
            if (!feed.hidden) {
                openComposer.focus();
            }
            status.textContent = 'Публикация сохранена.';
            loadFeed();
        }
    } catch (error) {
        if (version === publishVersion) {
            composerError.textContent = error.message;
            composerError.hidden = false;
        }
    } finally {
        if (version === publishVersion) {
            postText.readOnly = false;
            closeComposer.disabled = false;
            previewButton.disabled = !postText.value.trim();
            publishButton.disabled = previewButton.disabled;
        }
    }
});

function setHomeSection(section) {
    for (const [name, panel, button] of [
        ['feed', feed, feedButton],
        ['search', searchSection, searchButton],
        ['requests', requestsSection, requestsButton],
    ]) {
        const active = name === section;
        panel.hidden = !active;
        button.setAttribute('aria-pressed', String(active));
    }
}

function showFriendStatus(state) {
    const messages = {
        outgoing: 'Заявка отправлена.',
        incoming: 'Этот пользователь отправил вам заявку.',
        accepted: 'В друзьях',
        closed: 'Пользователь отключил заявки в друзья.',
    };
    friendStatus.textContent = messages[state] ?? '';
    friendAction.hidden = state !== 'none' && state !== 'incoming';
    friendAction.dataset.route = state === 'incoming' ? 'friend-accept' : 'friend-request';
    friendAction.textContent = state === 'incoming' ? 'Принять заявку' : 'Добавить в друзья';
}

async function loadFriendStatus(user) {
    const version = ++profileVersion;
    friendAction.hidden = true;
    friendStatus.textContent = 'Загрузка…';
    try {
        const result = await request('friend-status', undefined, { user_id: user.id });
        if (version === profileVersion) {
            showFriendStatus(result.status);
        }
    } catch (error) {
        if (version === profileVersion) {
            friendStatus.textContent = error.message;
        }
    }
}

friendAction.addEventListener('click', async () => {
    const version = profileVersion;
    const user = profileUser;
    friendAction.disabled = true;
    try {
        const result = await request(friendAction.dataset.route, { user_id: user.id });
        if (version === profileVersion) {
            showFriendStatus(result.status);
        }
    } catch (error) {
        if (version === profileVersion) {
            friendStatus.textContent = error.message;
        }
    } finally {
        friendAction.disabled = false;
    }
});

async function loadUsers(query, before = null) {
    const version = ++searchVersion;
    activeQuery = query;
    searchMore.hidden = true;
    searchStatus.textContent = 'Загрузка…';
    if (!before) {
        nextBefore = null;
        searchResults.replaceChildren();
    }
    try {
        const parameters = { q: query };
        if (before) {
            parameters.before = before;
        }
        const result = await request('search', undefined, parameters);
        if (version !== searchVersion) {
            return;
        }
        for (const user of result.users) {
            const item = document.createElement('li');
            const button = document.createElement('button');
            button.type = 'button';
            button.textContent = user.display_name + ' (@' + user.username + ')';
            button.addEventListener('click', () => {
                selectedResult = button;
                profileUser = user;
                profileName.textContent = user.display_name;
                profileUsername.textContent = '@' + user.username;
                searchDirectory.hidden = true;
                profile.hidden = false;
                profileName.focus();
                loadFriendStatus(user);
            });
            item.append(button);
            searchResults.append(item);
        }
        nextBefore = result.next_before;
        searchStatus.textContent = searchResults.childElementCount ? '' : 'Пользователи не найдены.';
    } catch (error) {
        if (version === searchVersion) {
            searchStatus.textContent = error.message;
        }
    } finally {
        if (version === searchVersion) {
            searchMore.hidden = !nextBefore;
        }
    }
}

feedButton.addEventListener('click', () => {
    setHomeSection('feed');
    loadFeed();
});
feedMore.addEventListener('click', () => loadFeed(feedBefore));
searchButton.addEventListener('click', () => {
    const opening = searchSection.hidden;
    setHomeSection('search');
    if (opening && searchDirectory.hidden === false) {
        searchForm.elements.q.focus();
        if (!searchResults.childElementCount) {
            loadUsers(searchForm.elements.q.value.trim());
        }
    }
    if (opening && profileUser) {
        loadFriendStatus(profileUser);
    }
});
searchForm.addEventListener('submit', event => {
    event.preventDefault();
    loadUsers(searchForm.elements.q.value.trim());
});
searchMore.addEventListener('click', () => loadUsers(activeQuery, nextBefore));
document.querySelector('#back-to-search').addEventListener('click', () => {
    profileUser = null;
    profileVersion++;
    profile.hidden = true;
    searchDirectory.hidden = false;
    selectedResult?.focus();
});

async function loadIncomingRequests(before = null) {
    const version = ++requestsVersion;
    requestsMore.hidden = true;
    requestsStatus.textContent = 'Загрузка…';
    if (!before) {
        requestsBefore = null;
        requestsResults.replaceChildren();
    }
    try {
        const result = await request('friend-incoming', undefined, before ? { before } : {});
        if (version !== requestsVersion) {
            return;
        }
        for (const user of result.users) {
            const item = document.createElement('li');
            const name = document.createElement('span');
            name.textContent = user.display_name + ' (@' + user.username + ')';
            const accept = document.createElement('button');
            accept.type = 'button';
            accept.textContent = 'Принять';
            accept.setAttribute('aria-label', 'Принять заявку от ' + user.username);
            accept.addEventListener('click', async () => {
                accept.disabled = true;
                try {
                    await request('friend-accept', { user_id: user.id });
                    if (item.isConnected) {
                        name.textContent += ' — в друзьях';
                        accept.remove();
                    }
                } catch (error) {
                    if (item.isConnected) {
                        requestsStatus.textContent = error.message;
                        accept.disabled = false;
                    }
                }
            });
            item.append(name, accept);
            requestsResults.append(item);
        }
        requestsBefore = result.next_before;
        requestsStatus.textContent = requestsResults.childElementCount ? '' : 'Входящих заявок пока нет.';
    } catch (error) {
        if (version === requestsVersion) {
            requestsStatus.textContent = error.message;
        }
    } finally {
        if (version === requestsVersion) {
            requestsMore.hidden = !requestsBefore;
        }
    }
}

requestsButton.addEventListener('click', () => {
    setHomeSection('requests');
    loadIncomingRequests();
});
requestsMore.addEventListener('click', () => loadIncomingRequests(requestsBefore));

async function refresh() {
    const { user, registration_open, registration_enabled, can_manage_registration } = await request('bootstrap');
    show(user);
    registration.hidden = Boolean(user) || !registration_open;
    registrationSettings.hidden = !can_manage_registration;
    registrationSettings.elements.enabled.checked = registration_enabled;
    if (user) {
        loadFeed();
    }
}

refresh().catch(showError);
