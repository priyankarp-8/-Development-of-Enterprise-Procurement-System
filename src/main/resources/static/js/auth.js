/* ==========================================================================
   auth.js - login and registration pages (customer / admin / supplier)
   The portal is read from <body data-portal="CUSTOMER|ADMIN|SUPPLIER">.
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    const portal = document.body.dataset.portal;

    // Already signed in to this portal? Go straight to the dashboard.
    const user = Session.user();
    if (Session.token() && user && user.role === portal) {
        window.location.replace(PORTAL_HOME[portal]);
        return;
    }

    document.querySelectorAll('.password-wrap .toggle').forEach(btn => {
        btn.addEventListener('click', () => {
            const input = btn.parentElement.querySelector('input');
            const show = input.type === 'password';
            input.type = show ? 'text' : 'password';
            btn.querySelector('i').className = show ? 'bi bi-eye-slash' : 'bi bi-eye';
            btn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
        });
    });

    const loginForm = document.getElementById('login-form');
    if (loginForm) loginForm.addEventListener('submit', e => handleLogin(e, portal));

    const registerForm = document.getElementById('register-form');
    if (registerForm) {
        if (portal === 'CUSTOMER') {
            fillSelect('departmentId', '/api/public/departments');
            registerForm.addEventListener('submit', e => handleRegister(e, '/api/auth/register/customer', collectCustomer));
        } else if (portal === 'SUPPLIER') {
            fillCategories();
            registerForm.addEventListener('submit', e => handleRegister(e, '/api/auth/register/supplier', collectSupplier));
        }
    }
});

/* ---------- login ---------- */
async function handleLogin(event, portal) {
    event.preventDefault();
    const form = event.target;
    clearErrors(form);
    if (!validate(form)) return;

    const button = form.querySelector('button[type=submit]');
    setBusy(button, true, 'Signing in...');
    try {
        const auth = await api.post('/api/auth/login', {
            email: form.email.value.trim(),
            password: form.password.value,
            portal
        }, { auth: false });
        Session.save(auth);
        window.location.href = auth.redirectUrl;
    } catch (err) {
        showAlert(err.message);
        showServerFieldErrors(form, err.fieldErrors);
        setBusy(button, false);
    }
}

/* ---------- registration ---------- */
async function handleRegister(event, endpoint, collect) {
    event.preventDefault();
    const form = event.target;
    clearErrors(form);

    const confirm = form.confirmPassword;
    confirm.setCustomValidity(confirm.value === form.password.value ? '' : 'Passwords do not match');
    let ok = validate(form);

    const list = document.getElementById('category-list');
    if (list && !list.querySelector('input:checked')) {
        list.classList.add('is-invalid');
        const err = document.getElementById('category-error');
        err.textContent = 'Select at least one category';
        err.classList.add('show');
        ok = false;
    }
    if (!ok) return;

    const button = form.querySelector('button[type=submit]');
    setBusy(button, true, 'Creating account...');
    try {
        const res = await api.post(endpoint, collect(form), { auth: false });
        form.reset();
        form.classList.add('d-none');
        const done = document.getElementById('register-done');
        done.querySelector('.message').textContent = res.message;
        done.classList.remove('d-none');
    } catch (err) {
        showAlert(err.message);
        showServerFieldErrors(form, err.fieldErrors);
        setBusy(button, false);
    }
}

function collectCustomer(form) {
    return {
        name: form.elements['name'].value.trim(),
        email: form.email.value.trim(),
        password: form.password.value,
        phone: form.phone.value.trim() || null,
        departmentId: Number(form.departmentId.value)
    };
}

function collectSupplier(form) {
    return {
        name: form.elements['name'].value.trim(),
        email: form.email.value.trim(),
        password: form.password.value,
        phone: form.phone.value.trim(),
        companyName: form.companyName.value.trim(),
        taxId: form.taxId.value.trim(),
        address: form.address.value.trim(),
        categoryIds: [...document.querySelectorAll('#category-list input:checked')].map(c => Number(c.value))
    };
}

/* ---------- lookups for the registration forms ---------- */
async function fillSelect(selectId, url) {
    const select = document.getElementById(selectId);
    try {
        const items = await api.get(url, { auth: false });
        items.forEach(i => select.add(new Option(i.name, i.id)));
    } catch (err) {
        showAlert(err.message);
    }
}

async function fillCategories() {
    const list = document.getElementById('category-list');
    try {
        const items = await api.get('/api/public/categories', { auth: false });
        list.innerHTML = items.map(c =>
            '<div class="form-check"><input class="form-check-input" type="checkbox" id="cat' + c.id + '" value="' + c.id + '">' +
            '<label class="form-check-label" for="cat' + c.id + '">' + escapeHtml(c.name) + '</label></div>').join('');
        list.addEventListener('change', () => {
            list.classList.remove('is-invalid');
            document.getElementById('category-error').classList.remove('show');
        });
    } catch (err) {
        showAlert(err.message);
    }
}

/* ---------- form helpers ---------- */
function validate(form) {
    let valid = true;
    [...form.elements].forEach(el => {
        if (!el.willValidate || el.type === 'checkbox' || el.type === 'submit' || el.type === 'button') return;
        if (!el.checkValidity()) {
            valid = false;
            el.classList.add('is-invalid');
            setFeedback(el, el.dataset.msg && el.validity.valueMissing ? el.dataset.msg : (el.dataset.patternMsg && el.validity.patternMismatch ? el.dataset.patternMsg : el.validationMessage));
        }
    });
    return valid;
}

function setFeedback(input, message) {
    const box = input.closest('.mb-3');
    const fb = box && box.querySelector('.invalid-feedback');
    if (fb) {
        fb.textContent = message;
        fb.style.display = 'block';
    }
}

function clearErrors(form) {
    hideAlert();
    form.querySelectorAll('.is-invalid').forEach(el => el.classList.remove('is-invalid'));
    form.querySelectorAll('.invalid-feedback').forEach(el => { el.style.display = 'none'; });
    form.querySelectorAll('.field-error').forEach(el => el.classList.remove('show'));
}

function showServerFieldErrors(form, fieldErrors) {
    if (!fieldErrors) return;
    Object.entries(fieldErrors).forEach(([field, message]) => {
        const input = form.elements[field];
        if (input) {
            input.classList.add('is-invalid');
            setFeedback(input, message);
        }
    });
}

function showAlert(message) {
    const box = document.getElementById('form-alert');
    if (!box) return;
    box.textContent = message;
    box.classList.remove('d-none');
}

function hideAlert() {
    const box = document.getElementById('form-alert');
    if (box) box.classList.add('d-none');
}

function setBusy(button, busy, label) {
    if (!button) return;
    if (busy) {
        button.dataset.label = button.textContent;
        button.disabled = true;
        button.innerHTML = '<span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>' + label;
    } else {
        button.disabled = false;
        button.textContent = button.dataset.label;
    }
}
