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
let csrf;

async function request(route, payload) {
    const headers = { Accept: 'application/json' };
    const options = { headers };
    if (payload !== undefined) {
        headers['Content-Type'] = 'application/json';
        headers['X-CSRF-Token'] = csrf;
        options.method = 'POST';
        options.body = JSON.stringify(payload);
    }
    const response = await fetch('/api.php?r=' + route, options);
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
        composer.reset();
        previewButton.disabled = true;
        postPreview.hidden = true;
        previewText.textContent = '';
        showComposer(false);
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
    emptyFeed.hidden = open;
    composer.hidden = !open;
}

openComposer.addEventListener('click', () => {
    showComposer(true);
    postText.focus();
});

closeComposer.addEventListener('click', () => {
    showComposer(false);
    openComposer.focus();
});

postText.addEventListener('input', () => {
    previewButton.disabled = !postText.value.trim();
    postPreview.hidden = true;
    previewText.textContent = '';
});

composer.addEventListener('submit', event => {
    event.preventDefault();
    const text = postText.value.trim();
    if (text) {
        postPreview.hidden = false;
        previewText.textContent = text;
    }
});

async function refresh() {
    const { user, registration_open, registration_enabled, can_manage_registration } = await request('bootstrap');
    show(user);
    registration.hidden = Boolean(user) || !registration_open;
    registrationSettings.hidden = !can_manage_registration;
    registrationSettings.elements.enabled.checked = registration_enabled;
}

refresh().catch(showError);
