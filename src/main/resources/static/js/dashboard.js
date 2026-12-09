/* ==========================================================================
   dashboard.js - Step 0 dashboard: account summary + change password.
   (Module dashboards with live procurement data replace the cards in Step 4.)
   ========================================================================== */

document.addEventListener('shell-ready', async (e) => {
    const role = e.detail.role;
    const cards = document.getElementById('account-cards');

    try {
        const me = await api.get('/api/auth/me');
        document.getElementById('welcome-name').textContent = me.name;

        const levelNames = { 1: 'Level 1 - Manager', 2: 'Level 2 - Finance', 3: 'Level 3 - Director' };
        const stats = [['Role', role.charAt(0) + role.slice(1).toLowerCase()], ['Email', me.email]];
        if (role === 'SUPPLIER') {
            stats.push(['Company', me.companyName || '-']);
        } else {
            stats.push(['Department', me.departmentName || '-']);
        }
        if (role === 'ADMIN') {
            stats.push(['Approval authority', levelNames[me.approvalLevel] || 'None']);
        }
        cards.innerHTML = stats.map(([label, value]) =>
            '<div class="col-sm-6 col-xl-3"><div class="stat-card"><div class="label">' + escapeHtml(label) +
            '</div><div class="value">' + escapeHtml(value) + '</div></div></div>').join('');
    } catch (err) {
        cards.innerHTML = '<div class="col-12"><div class="alert alert-danger mb-0">' + escapeHtml(err.message) + '</div></div>';
    }

    document.getElementById('password-form').addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const form = ev.target;
        const button = form.querySelector('button[type=submit]');
        const alertBox = document.getElementById('password-alert');
        alertBox.classList.add('d-none');
        button.disabled = true;
        try {
            const res = await api.post('/api/auth/change-password', {
                currentPassword: form.currentPassword.value,
                newPassword: form.newPassword.value
            });
            form.reset();
            showToast(res.message);
        } catch (err) {
            const detail = err.fieldErrors ? Object.values(err.fieldErrors)[0] : err.message;
            alertBox.textContent = detail;
            alertBox.classList.remove('d-none');
        } finally {
            button.disabled = false;
        }
    });
});
