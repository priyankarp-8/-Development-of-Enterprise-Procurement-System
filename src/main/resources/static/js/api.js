/* ==========================================================================
   api.js - session handling, REST helper and small UI utilities (loaded on every page)
   ========================================================================== */

const PORTAL_LOGIN = {
    CUSTOMER: '/customer/login.html',
    ADMIN: '/admin/login.html',
    SUPPLIER: '/supplier/login.html'
};
const PORTAL_HOME = {
    CUSTOMER: '/customer/dashboard.html',
    ADMIN: '/admin/dashboard.html',
    SUPPLIER: '/supplier/dashboard.html'
};

/* ---------- session (JWT kept in localStorage) ---------- */
const Session = {
    save(auth) {
        localStorage.setItem('eps_token', auth.token);
        localStorage.setItem('eps_user', JSON.stringify({
            id: auth.id, name: auth.name, email: auth.email, role: auth.role
        }));
    },
    token() { return localStorage.getItem('eps_token'); },
    user() {
        try { return JSON.parse(localStorage.getItem('eps_user')); } catch (e) { return null; }
    },
    clear() {
        localStorage.removeItem('eps_token');
        localStorage.removeItem('eps_user');
    },
    /** Called when the server says the token is no longer valid. */
    expire() {
        const user = this.user();
        this.clear();
        window.location.href = user && PORTAL_LOGIN[user.role] ? PORTAL_LOGIN[user.role] : '/index.html';
    }
};

/* ---------- REST helper ---------- */
class ApiError extends Error {
    constructor(message, status, fieldErrors) {
        super(message);
        this.status = status;
        this.fieldErrors = fieldErrors || null;
    }
}

async function apiFetch(path, { method = 'GET', body, auth = true } = {}) {
    const headers = { 'Accept': 'application/json' };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (auth && Session.token()) headers['Authorization'] = 'Bearer ' + Session.token();

    let res;
    try {
        res = await fetch(path, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
    } catch (e) {
        throw new ApiError('Cannot reach the server. Check that the application is running.', 0);
    }
    if (res.status === 401 && auth) {
        Session.expire();
        throw new ApiError('Your session has expired. Please sign in again.', 401);
    }
    const text = await res.text();
    let data = null;
    if (text) {
        try { data = JSON.parse(text); } catch (e) { data = text; }
    }
    if (!res.ok) {
        throw new ApiError((data && data.message) || ('Request failed (' + res.status + ')'), res.status, data && data.fieldErrors);
    }
    return data;
}

const api = {
    get: (path, opts) => apiFetch(path, { ...opts }),
    post: (path, body, opts) => apiFetch(path, { method: 'POST', body: body === undefined ? {} : body, ...opts }),
    put: (path, body, opts) => apiFetch(path, { method: 'PUT', body, ...opts }),
    patch: (path, body, opts) => apiFetch(path, { method: 'PATCH', body: body === undefined ? {} : body, ...opts }),
    del: (path, opts) => apiFetch(path, { method: 'DELETE', ...opts })
};

/** Authenticated file download (used by the PDF / Excel report buttons from Step 4). */
async function downloadFile(path, fallbackName) {
    const res = await fetch(path, { headers: { 'Authorization': 'Bearer ' + Session.token() } });
    if (res.status === 401) { Session.expire(); return; }
    if (!res.ok) { showToast('Could not download the file.', 'danger'); return; }
    const disposition = res.headers.get('Content-Disposition') || '';
    const match = /filename="?([^";]+)"?/.exec(disposition);
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = match ? match[1] : fallbackName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
}

/* ---------- formatting helpers ---------- */
function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function formatMoney(amount) {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(Number(amount || 0));
}
function formatDate(value) {
    if (!value) return '-';
    return new Date(value).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}
function formatDateTime(value) {
    if (!value) return '-';
    return new Date(value).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

/* ---------- toast notifications ---------- */
function showToast(message, type = 'success') {
    let stack = document.querySelector('.toast-stack');
    if (!stack) {
        stack = document.createElement('div');
        stack.className = 'toast-stack';
        document.body.appendChild(stack);
    }
    const toast = document.createElement('div');
    toast.className = 'toast show align-items-center text-bg-' + type + ' border-0';
    toast.setAttribute('role', 'status');
    toast.innerHTML = '<div class="d-flex"><div class="toast-body"></div>' +
        '<button type="button" class="btn-close btn-close-white me-2 m-auto" aria-label="Close"></button></div>';
    toast.querySelector('.toast-body').textContent = message;
    toast.querySelector('.btn-close').addEventListener('click', () => toast.remove());
    stack.appendChild(toast);
    setTimeout(() => toast.remove(), 5000);
}
