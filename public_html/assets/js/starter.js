const status = document.querySelector('#status');
const login = document.querySelector('#login');
const home = document.querySelector('#home');
const logout = document.querySelector('#logout');
const registration = document.querySelector('#registration');
const register = document.querySelector('#register');
const registrationSettings = document.querySelector('#registration-settings');
const adminButton = document.querySelector('#show-admin');
const adminPanel = document.querySelector('#admin-panel');
const adminStatus = document.querySelector('#admin-status');
const moreButton = document.querySelector('#show-more');
const morePanel = document.querySelector('#more-panel');
const moreAvatar = document.querySelector('#more-avatar');
const listAvatarTemplate = document.querySelector('#list-avatar-template');
const moreName = document.querySelector('#more-profile-name');
const moreId = document.querySelector('#more-profile-id');
const ownProfileButton = document.querySelector('#show-own-profile');
const colorScheme = document.querySelector('#color-scheme');
const systemScheme = window.matchMedia('(prefers-color-scheme: dark)');
const emptyFeed = document.querySelector('#empty-feed');
const postCreate = document.querySelector('#post-create');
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
const contentActionsTemplate = document.querySelector('#content-actions-template');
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
const profilePosts = document.querySelector('#profile-posts');
const profileMore = document.querySelector('#profile-more');
const profileFriends = document.querySelector('#profile-friends');
const profileFriendsSummary = document.querySelector('#profile-friends-summary');
const profileFriendsStatus = document.querySelector('#profile-friends-status');
const profileFriendsList = document.querySelector('#profile-friends-list');
const profileFriendsMore = document.querySelector('#profile-friends-more');
const profileStatus = document.querySelector('#profile-status');
const profileEdit = document.querySelector('#profile-edit');
const profileEditor = document.querySelector('#profile-editor');
const editorStatus = document.querySelector('#profile-editor-status');
const accountSettingsButton = document.querySelector('#show-account-settings');
const accountSettings = document.querySelector('#account-settings');
const accountStatus = document.querySelector('#account-settings-status');
const editProfile = document.querySelector('#edit-profile');
const editAvatar = document.querySelector('#edit-avatar');
const changePassword = document.querySelector('#change-password');
const deleteAccount = document.querySelector('#delete-account');
const removeAvatar = document.querySelector('#remove-avatar');
const friendsListButton = document.querySelector('#show-friends-list');
const incomingListButton = document.querySelector('#show-incoming-list');
const outgoingListButton = document.querySelector('#show-outgoing-list');
let csrf;
let currentAccount = null;
let moreVersion = 0;
let profileDetailsVersion = 0;
let profileBefore = null;
let profileReturn = 'search';
let profileFriendsBefore = null;
let profileFriendsVersion = 0;
let settingsVersion = 0;
let friendListMode = 'friends';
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

function storedTheme() {
    try {
        const theme = localStorage.getItem('sfera-color-scheme');
        return ['system', 'light', 'dark'].includes(theme) ? theme : 'system';
    } catch {
        return 'system';
    }
}

function applyTheme() {
    const preference = colorScheme.value;
    document.documentElement.dataset.theme = preference === 'system'
        ? (systemScheme.matches ? 'dark' : 'light')
        : preference;
}

colorScheme.value = storedTheme();
applyTheme();
colorScheme.addEventListener('change', () => {
    applyTheme();
    try {
        localStorage.setItem('sfera-color-scheme', colorScheme.value);
    } catch {
        // The current page still uses the selected theme without storage.
    }
});
systemScheme.addEventListener('change', applyTheme);

async function request(route, payload, parameters = {}) {
    const headers = { Accept: 'application/json' };
    const options = { headers };
    if (payload !== undefined) {
        headers['X-CSRF-Token'] = csrf;
        options.method = 'POST';
        if (payload instanceof FormData) {
            options.body = payload;
        } else {
            headers['Content-Type'] = 'application/json';
            options.body = JSON.stringify(payload);
        }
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
    currentAccount = user;
    login.hidden = Boolean(user);
    home.hidden = !user;
    registration.hidden = true;
    registration.open = false;
    adminButton.hidden = true;
    if (!user) {
        ++publishVersion;
        ++feedVersion;
        postText.readOnly = false;
        closeComposer.disabled = false;
        composer.reset();
        updateComposer();
        feedPosts.replaceChildren();
        feedPosts.inert = false;
        feedStatus.textContent = '';
        feedBefore = null;
        feedMore.hidden = true;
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
        profileDetailsVersion++;
        resetProfileFriends();
        settingsVersion++;
        moreVersion++;
        moreName.textContent = '';
        moreId.textContent = '';
        renderAvatar(moreAvatar, null);
        editorStatus.textContent = '';
        accountStatus.textContent = '';
        adminStatus.textContent = '';
        profilePosts.replaceChildren();
        profileStatus.textContent = '';
        for (const form of [editProfile, editAvatar, changePassword, deleteAccount]) {
            form.reset();
        }
        renderAvatar(document.querySelector('#settings-avatar'), null);
        renderAvatar(document.querySelector('#profile-avatar'), null);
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
        adminStatus.textContent = checkbox.checked ? 'Регистрация открыта.' : 'Регистрация закрыта.';
    } catch (error) {
        adminStatus.textContent = error.message;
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
    const body = document.createElement('p');
    body.className = 'content-body';
    body.textContent = post.body;
    item.append(renderContentAuthor(post.author, post.created_at, 'post-author'), body);
    if (Number(post.author.id) === Number(currentAccount?.id)) {
        addContentActions(item, 'post', post.id, body, () => {
            if (!feed.hidden) {
                loadFeed();
            } else if (!searchSection.hidden && profileUser) {
                loadProfilePosts();
            }
        });
    }
    item.append(renderPostComments(post.id));
    return item;
}

function renderComment(comment) {
    const item = document.createElement('li');
    const body = document.createElement('p');
    body.className = 'content-body';
    body.textContent = comment.body;
    item.append(renderContentAuthor(comment.author, comment.created_at, 'comment-author'), body);
    if (Number(comment.author.id) === Number(currentAccount?.id)) {
        addContentActions(item, 'comment', comment.id, body);
    }
    return item;
}

function renderContentAuthor(user, createdAt, className) {
    const header = document.createElement('header');
    header.className = 'content-author ' + className;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'content-author-link';
    const details = document.createElement('span');
    const name = document.createElement('strong');
    name.textContent = user.display_name;
    button.setAttribute('aria-label', 'Открыть профиль ' + user.display_name);
    const time = renderPublicationTime(createdAt);
    details.append(name, time);
    button.append(listAvatar(user), details);
    header.append(button);
    button.addEventListener('click', () => {
        if (feed.contains(button)) {
            openProfile(user, button, 'feed');
            return;
        }
        if (Number(user.id) === Number(profileUser?.id)) {
            profileName.focus();
            return;
        }
        openProfile(user, null, {
            user: profileUser, trigger: selectedResult, back: profileReturn, openFriends: profileFriends.open,
        });
    });
    return header;
}

function renderPublicationTime(createdAt) {
    const time = document.createElement('time');
    time.dateTime = createdAt;
    time.textContent = postDateFormat.format(new Date(createdAt));
    return time;
}

function addContentActions(item, kind, id, body, onDelete = () => {}) {
    const comment = kind === 'comment';
    const key = kind + '-' + id;
    item.dataset.entryKey = key;
    const controls = contentActionsTemplate.content.cloneNode(true);
    const menu = controls.querySelector('details');
    const trigger = menu.querySelector('summary');
    const edit = controls.querySelector('.content-edit');
    const remove = controls.querySelector('.content-delete');
    const form = controls.querySelector('form');
    const field = form.elements.body;
    const submit = form.querySelector('button[type="submit"]');
    const cancel = form.querySelector('.content-cancel');
    const feedback = controls.querySelector('.content-feedback');
    const label = comment ? 'Удалить комментарий' : 'Удалить публикацию';
    const matchingEntries = () => document.querySelectorAll('[data-entry-key="' + key + '"]');

    trigger.setAttribute('aria-label', comment ? 'Действия с комментарием' : 'Действия с публикацией');
    remove.setAttribute('aria-label', label);
    form.querySelector('label span').textContent = comment ? 'Новый текст комментария' : 'Новый текст публикации';
    field.maxLength = comment ? 1000 : 2000;

    menu.addEventListener('keydown', event => {
        if (event.key === 'Escape' && menu.open) {
            menu.open = false;
            trigger.focus();
        }
    });
    edit.addEventListener('click', () => {
        menu.open = false;
        menu.hidden = true;
        feedback.textContent = '';
        field.value = body.textContent;
        form.hidden = false;
        field.focus();
    });
    const closeEditor = () => {
        form.hidden = true;
        menu.hidden = false;
        trigger.focus();
    };
    cancel.addEventListener('click', () => {
        feedback.textContent = '';
        closeEditor();
    });
    form.addEventListener('submit', async event => {
        event.preventDefault();
        const text = field.value.trim();
        if (field.readOnly || !text) {
            return;
        }
        field.readOnly = true;
        submit.disabled = true;
        cancel.disabled = true;
        feedback.textContent = '';
        try {
            const result = await request(kind + '-edit', { id, body: text });
            for (const rendered of matchingEntries()) {
                rendered.querySelector(':scope > .content-body').textContent = result.body;
            }
            closeEditor();
            feedback.textContent = 'Изменения сохранены.';
        } catch (error) {
            feedback.textContent = error.message;
        } finally {
            field.readOnly = false;
            submit.disabled = false;
            cancel.disabled = false;
        }
    });
    remove.addEventListener('click', async () => {
        if (!window.confirm(label + '?')) {
            return;
        }
        menu.open = false;
        menu.hidden = true;
        try {
            await request(kind + '-delete', { id });
            for (const rendered of matchingEntries()) {
                rendered.remove();
            }
            onDelete();
        } catch (error) {
            menu.hidden = false;
            trigger.focus();
            feedback.textContent = error.message;
        }
    });
    item.append(controls);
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
    feedPosts.inert = !before;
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
            feedPosts.inert = false;
            feedMore.disabled = false;
            feedMore.hidden = !feedBefore;
        }
    }
}

openComposer.addEventListener('click', () => {
    setHomeSection('create');
    postText.focus();
});

closeComposer.addEventListener('click', () => {
    feedButton.click();
    document.querySelector('#feed-title').focus();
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
            if (!postCreate.hidden) {
                setHomeSection('feed');
                document.querySelector('#feed-title').focus();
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
    status.textContent = '';
    for (const [name, panel, button] of [
        ['feed', feed, feedButton],
        ['create', postCreate, openComposer],
        ['search', searchSection, searchButton],
        ['requests', requestsSection, requestsButton],
        ['more', morePanel, moreButton],
    ]) {
        const active = name === section;
        panel.hidden = !active;
        button.setAttribute('aria-pressed', String(active));
    }
    profileEditor.hidden = section !== 'editor';
    accountSettings.hidden = section !== 'account';
    adminPanel.hidden = section !== 'admin';
    if (section === 'editor' || section === 'account' || section === 'admin') {
        moreButton.setAttribute('aria-pressed', 'true');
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
    const actions = {
        none: ['friend-request', 'Добавить в друзья'],
        outgoing: ['friend-cancel', 'Отменить заявку'],
        incoming: ['friend-accept', 'Принять заявку'],
        accepted: ['friend-remove', 'Удалить из друзей'],
    };
    const action = actions[state];
    friendAction.hidden = !action;
    if (action) {
        [friendAction.dataset.route, friendAction.textContent] = action;
    }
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
    const route = friendAction.dataset.route;
    if (!user || (route === 'friend-remove' && !window.confirm('Удалить из друзей?'))) {
        return;
    }
    friendAction.disabled = true;
    try {
        const result = await request(route, { user_id: user.id });
        if (version === profileVersion) {
            if (route === 'friend-remove') {
                resetProfileFriends();
                loadFriendStatus(user);
            } else {
                showFriendStatus(result.status);
            }
            if (route === 'friend-accept' || route === 'friend-remove') {
                loadProfilePosts();
            }
        }
    } catch (error) {
        if (version === profileVersion) {
            friendStatus.textContent = error.message;
        }
    } finally {
        friendAction.disabled = false;
    }
});

function tintProfileCover(cover, photo) {
    const sample = document.createElement('canvas');
    sample.width = 2;
    sample.height = 1;
    const context = sample.getContext('2d');
    if (!context) return;
    context.drawImage(photo, 0, 0, 2, 1);
    const colors = context.getImageData(0, 0, 2, 1).data;
    cover.style.setProperty('--cover-left', `rgb(${colors[0]} ${colors[1]} ${colors[2]})`);
    cover.style.setProperty('--cover-right', `rgb(${colors[4]} ${colors[5]} ${colors[6]})`);
}

function renderAvatar(image, user) {
    const badge = image.parentElement;
    const placeholder = badge.querySelector('.avatar-initial');
    const name = user?.display_name?.trim() || user?.username || '';
    const characters = Array.from(name);
    placeholder.textContent = (characters.find(character => /\p{L}/u.test(character)) ?? characters[0] ?? '?').toUpperCase();
    const trigger = image.id === 'profile-avatar' ? document.querySelector('#view-avatar') : null;
    const cover = trigger ? document.querySelector('.profile-cover') : null;
    if (cover) {
        cover.style.removeProperty('--cover-left');
        cover.style.removeProperty('--cover-right');
        trigger.hidden = true;
    }
    badge.hidden = !user;
    placeholder.hidden = false;
    image.hidden = true;
    if (user?.avatar) {
        image.onload = () => {
            image.hidden = false;
            if (cover) {
                trigger.hidden = false;
                tintProfileCover(cover, image);
            }
            placeholder.hidden = true;
        };
        image.onerror = () => {
            placeholder.hidden = false;
            image.hidden = true;
        };
        image.src = '/api.php?r=avatar&user_id=' + encodeURIComponent(user.id) + '&v=' + Date.now();
    } else {
        image.onload = null;
        image.onerror = null;
        image.removeAttribute('src');
    }
}

function listAvatar(user) {
    const badge = listAvatarTemplate.content.firstElementChild.cloneNode(true);
    renderAvatar(badge.querySelector('img'), user);
    return badge;
}

function userButton(user, onClick) {
    const button = document.createElement('button');
    const label = document.createElement('span');
    button.type = 'button';
    button.className = 'user-button';
    label.textContent = user.display_name + ' (@' + user.username + ')';
    button.append(listAvatar(user), label);
    button.addEventListener('click', () => onClick(button));
    return button;
}

function showMore() {
    const user = currentAccount;
    if (!user) {
        return;
    }
    const version = ++moreVersion;
    setHomeSection('more');
    moreName.textContent = user.display_name;
    moreId.textContent = 'ID ' + user.id;
    renderAvatar(moreAvatar, user);
    document.querySelector('#more-title').focus();
    request('profile').then(details => {
        if (version === moreVersion) {
            moreName.textContent = details.display_name;
            renderAvatar(moreAvatar, details);
        }
    }).catch(error => {
        if (version === moreVersion) {
            showError(error);
        }
    });
}

moreButton.addEventListener('click', showMore);
const mainSectionButtons = { feed: feedButton, search: searchButton, friends: requestsButton };
for (const button of morePanel.querySelectorAll('[data-open-section]')) {
    button.addEventListener('click', () => mainSectionButtons[button.dataset.openSection].click());
}

function openProfile(user, trigger = null, back = 'search', openFriends = false) {
    resetProfileFriends();
    profileUser = user;
    selectedResult = trigger;
    profileReturn = back;
    setHomeSection('search');
    searchDirectory.hidden = true;
    profile.hidden = false;
    profileName.textContent = user.display_name;
    profileUsername.textContent = '@' + user.username;
    document.querySelector('#profile-bio').textContent = '';
    renderAvatar(document.querySelector('#profile-avatar'), user);
    profileEdit.hidden = Number(user.id) !== Number(currentAccount?.id);
    const backLabels = { requests: 'Назад к друзьям', more: 'Назад в меню', search: 'Назад к поиску', feed: 'Назад к ленте' };
    const backButton = document.querySelector('#back-to-search');
    backButton.title = typeof back === 'string' ? backLabels[back] : 'Назад к профилю';
    backButton.setAttribute('aria-label', backButton.title);
    profileName.focus();
    loadFriendStatus(user);
    loadProfilePosts(null, openFriends);
}

async function loadProfilePosts(before = null, openFriends = false) {
    const version = ++profileDetailsVersion;
    const user = profileUser;
    profileMore.hidden = true;
    profileStatus.textContent = 'Загрузка…';
    if (!before) {
        profilePosts.replaceChildren();
        profileBefore = null;
    }
    try {
        const parameters = { user_id: user.id };
        if (before) {
            parameters.before = before;
        } else {
            const details = await request('profile', undefined, parameters);
            if (version !== profileDetailsVersion) {
                return;
            }
            profileName.textContent = details.display_name;
            document.querySelector('#profile-bio').textContent = details.bio;
            renderAvatar(document.querySelector('#profile-avatar'), details);
            if (details.friends_count === null) {
                resetProfileFriends();
            } else {
                profileFriendsSummary.textContent = 'Друзья (' + details.friends_count + ')';
                profileFriends.hidden = false;
                if (openFriends) {
                    profileFriends.open = true;
                }
            }
        }
        const result = await request('posts', undefined, parameters);
        if (version === profileDetailsVersion) {
            profilePosts.append(...result.posts.map(renderPost));
            profileBefore = result.next_before;
            profileStatus.textContent = profilePosts.childElementCount ? '' : 'Публикаций пока нет.';
        }
    } catch (error) {
        if (version === profileDetailsVersion) {
            profileStatus.textContent = error.message;
        }
    } finally {
        if (version === profileDetailsVersion) {
            profileMore.hidden = !profileBefore;
        }
    }
}

function resetProfileFriends() {
    profileFriendsVersion++;
    profileFriendsBefore = null;
    profileFriends.open = false;
    profileFriends.hidden = true;
    profileFriendsList.replaceChildren();
    profileFriendsStatus.textContent = '';
    profileFriendsMore.hidden = true;
}

async function loadProfileFriends(before = null) {
    const user = profileUser;
    if (!user || profileFriends.hidden || !profileFriends.open) {
        return;
    }
    const version = ++profileFriendsVersion;
    profileFriendsMore.hidden = true;
    if (!before) {
        profileFriendsList.replaceChildren();
        profileFriendsBefore = null;
    }
    profileFriendsStatus.textContent = 'Загрузка…';
    try {
        const parameters = { user_id: user.id };
        if (before) {
            parameters.before = before;
        }
        const result = await request('profile-friends', undefined, parameters);
        if (version !== profileFriendsVersion) {
            return;
        }
        const origin = { user, trigger: selectedResult, back: profileReturn, openFriends: true };
        for (const friend of result.users) {
            const item = document.createElement('li');
            item.append(userButton(friend, () => openProfile(friend, null, origin)));
            profileFriendsList.append(item);
        }
        profileFriendsBefore = result.next_before;
        profileFriendsStatus.textContent = profileFriendsList.childElementCount ? '' : 'Список друзей пока пуст.';
    } catch (error) {
        if (version === profileFriendsVersion) {
            profileFriendsStatus.textContent = error.message;
        }
    } finally {
        if (version === profileFriendsVersion) {
            profileFriendsMore.hidden = !profileFriendsBefore;
        }
    }
}

profileFriends.addEventListener('toggle', () => loadProfileFriends());
profileFriendsMore.addEventListener('click', () => loadProfileFriends(profileFriendsBefore));
profileMore.addEventListener('click', () => loadProfilePosts(profileBefore));
ownProfileButton.addEventListener('click', () => openProfile(currentAccount, ownProfileButton, 'more'));
document.querySelector('#settings-back').addEventListener('click', () => openProfile(currentAccount, ownProfileButton, 'more'));
const settingsList = document.querySelector('#settings-list');
const settingsBack = document.querySelector('#settings-list-back');
function selectSettings(button) {
    document.querySelector('#delete-disclosure').open = false;
    deleteAccount.reset();
    const section = button?.dataset.settings;
    const title = document.querySelector('#account-settings-title');
    title.textContent = button?.textContent || 'Настройки аккаунта';
    accountStatus.textContent = '';
    settingsList.hidden = Boolean(section);
    settingsBack.hidden = !section;
    for (const id of ['appearance', 'security']) {
        document.getElementById(id).hidden = id !== section;
    }
    title.focus();
}
for (const button of settingsList.querySelectorAll('button')) {
    button.addEventListener('click', () => selectSettings(button));
}
settingsBack.addEventListener('click', () => {
    const previous = settingsList.querySelector('[data-settings="' +
        (document.querySelector('#appearance').hidden ? 'security' : 'appearance') + '"]');
    selectSettings(null);
    previous.focus();
});

const avatarDialog = document.querySelector('#avatar-dialog');
const viewAvatar = document.querySelector('#view-avatar');
viewAvatar.addEventListener('click', () => {
    const photo = document.querySelector('#profile-avatar');
    if (photo.hidden) return;
    const largePhoto = avatarDialog.querySelector('img');
    largePhoto.src = photo.currentSrc;
    largePhoto.alt = 'Аватар ' + profileName.textContent;
    avatarDialog.showModal();
});
avatarDialog.addEventListener('click', event => {
    if (event.target === avatarDialog) avatarDialog.close();
});

accountSettingsButton.addEventListener('click', () => {
    setHomeSection('account');
    selectSettings(null);
});
adminButton.addEventListener('click', () => {
    if (!adminButton.hidden) {
        setHomeSection('admin');
        document.querySelector('#admin-title').focus();
    }
});

profileEdit.addEventListener('click', async () => {
    const version = settingsVersion;
    setHomeSection('editor');
    document.querySelector('#profile-editor-title').focus();
    editorStatus.textContent = 'Загрузка профиля…';
    editProfile.hidden = true;
    try {
        const user = await request('profile');
        if (version !== settingsVersion) {
            return;
        }
        editProfile.elements.display_name.value = user.display_name;
        editProfile.elements.bio.value = user.bio;
        editProfile.hidden = false;
        showSettingsAvatar(user.avatar);
        editorStatus.textContent = '';
    } catch (error) {
        if (version === settingsVersion) {
            editorStatus.textContent = error.message;
        }
    }
});

function showSettingsAvatar(avatar) {
    renderAvatar(document.querySelector('#settings-avatar'), { ...currentAccount, avatar });
    removeAvatar.hidden = !avatar;
}

for (const [form, route, feedback, success] of [
    [editProfile, 'profile-save', editorStatus, 'Профиль сохранён.'],
    [editAvatar, 'avatar-upload', editorStatus, 'Аватар сохранён.'],
    [changePassword, 'password-change', accountStatus, 'Пароль изменён.'],
    [deleteAccount, 'account-delete', accountStatus, 'Аккаунт удалён.'],
]) {
    form.addEventListener('submit', async event => {
        event.preventDefault();
        if (form === deleteAccount && !window.confirm('Удалить аккаунт и его данные?')) {
            return;
        }
        const version = settingsVersion;
        const submit = form.querySelector('button');
        const data = new FormData(form);
        submit.disabled = true;
        try {
            const result = await request(route, form === editAvatar ? data : Object.fromEntries(data));
            if (version !== settingsVersion) {
                return;
            }
            if (form === editProfile) {
                currentAccount.display_name = result.display_name;
                showSettingsAvatar(result.avatar);
            } else {
                form.reset();
            }
            if (form === editAvatar) {
                showSettingsAvatar(result.avatar);
            }
            if (form === deleteAccount) {
                show(null);
                await refresh();
                status.textContent = success;
            } else {
                feedback.textContent = success;
            }
        } catch (error) {
            if (version === settingsVersion) {
                feedback.textContent = error.message;
            }
        } finally {
            submit.disabled = false;
        }
    });
}

removeAvatar.addEventListener('click', async () => {
    const version = settingsVersion;
    removeAvatar.disabled = true;
    try {
        const result = await request('avatar-remove', {});
        if (version === settingsVersion) {
            showSettingsAvatar(result.avatar);
            editorStatus.textContent = 'Аватар удалён.';
        }
    } catch (error) {
        if (version === settingsVersion) {
            editorStatus.textContent = error.message;
        }
    } finally {
        removeAvatar.disabled = false;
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
            const button = userButton(user, trigger => openProfile(user, trigger));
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
    profileUser = null;
    resetProfileFriends();
    profileVersion++;
    profileDetailsVersion++;
    profile.hidden = true;
    searchDirectory.hidden = false;
    setHomeSection('search');
    searchForm.elements.q.focus();
    loadUsers(searchForm.elements.q.value.trim());
});
searchForm.addEventListener('submit', event => {
    event.preventDefault();
    loadUsers(searchForm.elements.q.value.trim());
});
searchMore.addEventListener('click', () => loadUsers(activeQuery, nextBefore));
document.querySelector('#back-to-search').addEventListener('click', () => {
    if (typeof profileReturn !== 'string') {
        const previous = profileReturn;
        openProfile(previous.user, previous.trigger, previous.back, previous.openFriends);
        return;
    }
    profileUser = null;
    resetProfileFriends();
    profileVersion++;
    profileDetailsVersion++;
    profile.hidden = true;
    searchDirectory.hidden = false;
    setHomeSection(profileReturn);
    if (profileReturn === 'feed') {
        selectedResult?.focus();
        return;
    }
    if (profileReturn === 'requests') {
        loadFriendList(friendListMode);
        requestsButton.focus();
        return;
    }
    if (profileReturn === 'more') {
        showMore();
        ownProfileButton.focus();
        return;
    }
    if (!searchResults.childElementCount) {
        loadUsers(searchForm.elements.q.value.trim());
        searchForm.elements.q.focus();
    }
    selectedResult?.focus();
});

const friendLists = {
    friends: {
        button: friendsListButton, route: 'friend-list', action: 'friend-remove',
        label: 'Удалить из друзей', accessibleLabel: 'Удалить из друзей', empty: 'Список друзей пока пуст.',
    },
    incoming: {
        button: incomingListButton, route: 'friend-incoming', action: 'friend-accept',
        label: 'Принять', accessibleLabel: 'Принять заявку от', empty: 'Входящих заявок пока нет.',
    },
    outgoing: {
        button: outgoingListButton, route: 'friend-outgoing', action: 'friend-cancel',
        label: 'Отменить заявку', accessibleLabel: 'Отменить заявку для', empty: 'Отправленных заявок пока нет.',
    },
};

async function loadFriendList(mode, before = null) {
    friendListMode = mode;
    const list = friendLists[mode];
    for (const [name, tab] of Object.entries(friendLists)) {
        tab.button.setAttribute('aria-pressed', String(mode === name));
    }
    const version = ++requestsVersion;
    requestsMore.hidden = true;
    requestsStatus.textContent = 'Загрузка…';
    if (!before) {
        requestsBefore = null;
        requestsResults.replaceChildren();
    }
    try {
        const result = await request(list.route, undefined, before ? { before } : {});
        if (version !== requestsVersion) {
            return;
        }
        for (const user of result.users) {
            const item = document.createElement('li');
            const name = userButton(user, trigger => openProfile(user, trigger, 'requests'));
            const action = document.createElement('button');
            action.type = 'button';
            action.textContent = list.label;
            action.setAttribute('aria-label', list.accessibleLabel + ' ' + user.username);
            action.addEventListener('click', async () => {
                if (mode === 'friends' && !window.confirm('Удалить из друзей?')) {
                    return;
                }
                action.disabled = true;
                try {
                    await request(list.action, { user_id: user.id });
                    if (version === requestsVersion) {
                        loadFriendList(mode);
                    }
                } catch (error) {
                    if (version === requestsVersion) {
                        requestsStatus.textContent = error.message;
                        action.disabled = false;
                    }
                }
            });
            item.append(name, action);
            requestsResults.append(item);
        }
        requestsBefore = result.next_before;
        requestsStatus.textContent = requestsResults.childElementCount ? '' : list.empty;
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
    loadFriendList('friends');
});
for (const [mode, list] of Object.entries(friendLists)) {
    list.button.addEventListener('click', () => loadFriendList(mode));
}
requestsMore.addEventListener('click', () => loadFriendList(friendListMode, requestsBefore));

async function refresh() {
    const { user, registration_open, registration_enabled, can_manage_registration } = await request('bootstrap');
    show(user);
    registration.hidden = Boolean(user) || !registration_open;
    adminButton.hidden = !can_manage_registration;
    registrationSettings.elements.enabled.checked = registration_enabled;
    if (user) {
        loadFeed();
    }
}

refresh().catch(showError);
