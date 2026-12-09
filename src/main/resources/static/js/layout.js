/* ==========================================================================
   layout.js - builds the header + sidebar for every dashboard page.

   Usage in a page:
     <body class="theme-admin" data-role="ADMIN" data-active="dashboard">
       <div id="app-shell"></div>
       <template id="page-template"> ...page content... </template>
       <script src="/js/api.js"></script><script src="/js/layout.js"></script>

   BUILT_STEP controls which menu items are clickable. Each development step
   raises it by one, so unfinished pages are shown as "soon" instead of 404.
   ========================================================================== */

const BUILT_STEP = 0;

const MENUS = {
    CUSTOMER: [
        { key: 'dashboard', label: 'Dashboard', icon: 'bi-speedometer2', href: '/customer/dashboard.html', step: 0 },
        { key: 'requisition-new', label: 'New requisition', icon: 'bi-plus-circle', href: '/customer/requisition-new.html', step: 2 },
        { key: 'my-requisitions', label: 'My requisitions', icon: 'bi-card-checklist', href: '/customer/my-requisitions.html', step: 2 },
        { key: 'purchase-orders', label: 'Purchase orders', icon: 'bi-box-seam', href: '/customer/purchase-orders.html', step: 3 },
        { key: 'reports', label: 'Reports', icon: 'bi-file-earmark-bar-graph', href: '/customer/reports.html', step: 4 }
    ],
    ADMIN: [
        { key: 'dashboard', label: 'Dashboard', icon: 'bi-speedometer2', href: '/admin/dashboard.html', step: 0 },
        { key: 'users', label: 'Users', icon: 'bi-people', href: '/admin/users.html', step: 1 },
        { key: 'departments', label: 'Departments', icon: 'bi-diagram-3', href: '/admin/departments.html', step: 1 },
        { key: 'categories', label: 'Categories', icon: 'bi-tags', href: '/admin/categories.html', step: 1 },
        { key: 'suppliers', label: 'Suppliers', icon: 'bi-building', href: '/admin/suppliers.html', step: 1 },
        { key: 'approval-hierarchy', label: 'Approval hierarchy', icon: 'bi-diagram-2', href: '/admin/approval-hierarchy.html', step: 1 },
        { key: 'approvals', label: 'Approvals', icon: 'bi-check2-square', href: '/admin/approvals.html', step: 2 },
        { key: 'workflow-monitor', label: 'Workflow monitor', icon: 'bi-activity', href: '/admin/workflow-monitor.html', step: 2 },
        { key: 'purchase-orders', label: 'Purchase orders', icon: 'bi-box-seam', href: '/admin/purchase-orders.html', step: 3 },
        { key: 'analytics', label: 'Analytics', icon: 'bi-graph-up', href: '/admin/analytics.html', step: 4 },
        { key: 'reports', label: 'Reports', icon: 'bi-file-earmark-bar-graph', href: '/admin/reports.html', step: 4 },
        { key: 'audit-logs', label: 'Audit logs', icon: 'bi-journal-text', href: '/admin/audit-logs.html', step: 5 },
        { key: 'api-clients', label: 'API clients', icon: 'bi-plug', href: '/admin/api-clients.html', step: 5 }
    ],
    SUPPLIER: [
        { key: 'dashboard', label: 'Dashboard', icon: 'bi-speedometer2', href: '/supplier/dashboard.html', step: 0 },
        { key: 'profile', label: 'Company profile', icon: 'bi-person-vcard', href: '/supplier/profile.html', step: 1 },
        { key: 'documents', label: 'Compliance documents', icon: 'bi-file-earmark-text', href: '/supplier/documents.html', step: 1 },
        { key: 'purchase-orders', label: 'Purchase orders', icon: 'bi-box-seam', href: '/supplier/purchase-orders.html', step: 3 },
        { key: 'performance', label: 'My performance', icon: 'bi-star', href: '/supplier/performance.html', step: 3 }
    ]
};

const ROLE_LABEL = { CUSTOMER: 'Customer', ADMIN: 'Admin', SUPPLIER: 'Supplier' };

document.addEventListener('DOMContentLoaded', () => {
    const role = document.body.dataset.role;
    const active = document.body.dataset.active;
    const user = Session.user();

    // Guard: the page is only for a signed-in user of this role.
    if (!Session.token() || !user || user.role !== role) {
        window.location.replace(PORTAL_LOGIN[role]);
        return;
    }

    const items = MENUS[role].map(m => {
        if (m.step > BUILT_STEP) {
            return '<div class="nav-item disabled" title="Available in a later development step">' +
                '<i class="bi ' + m.icon + '"></i><span>' + m.label + '</span><span class="soon">soon</span></div>';
        }
        return '<a class="nav-item' + (m.key === active ? ' active' : '') + '" href="' + m.href + '">' +
            '<i class="bi ' + m.icon + '"></i><span>' + m.label + '</span></a>';
    }).join('');

    document.getElementById('app-shell').innerHTML =
        '<header class="app-header">' +
        '  <div class="left">' +
        '    <button class="menu-btn" id="menu-btn" aria-label="Open menu"><i class="bi bi-list"></i></button>' +
        '    <a class="brand" href="' + PORTAL_HOME[role] + '"><span class="brand-mark"><i class="bi bi-bag-check"></i></span>Procurement</a>' +
        '    <span class="role-pill">' + ROLE_LABEL[role] + '</span>' +
        '  </div>' +
        '  <div class="user-menu">' +
        '    <div class="who"><div>' + escapeHtml(user.name) + '</div><small>' + escapeHtml(user.email) + '</small></div>' +
        '    <button class="btn-signout" id="signout-btn"><i class="bi bi-box-arrow-right me-1"></i>Sign out</button>' +
        '  </div>' +
        '</header>' +
        '<aside class="app-sidebar" id="sidebar" aria-label="Main menu"><div class="menu-title">Menu</div>' + items + '</aside>' +
        '<main class="app-main" id="page-content"></main>';

    const template = document.getElementById('page-template');
    document.getElementById('page-content').appendChild(template.content.cloneNode(true));

    document.getElementById('signout-btn').addEventListener('click', () => {
        Session.clear();
        window.location.href = PORTAL_LOGIN[role];
    });
    const sidebar = document.getElementById('sidebar');
    document.getElementById('menu-btn').addEventListener('click', () => sidebar.classList.toggle('open'));
    document.getElementById('page-content').addEventListener('click', () => sidebar.classList.remove('open'));

    // Let page scripts know the shell is ready.
    document.dispatchEvent(new CustomEvent('shell-ready', { detail: { role, user } }));
});
