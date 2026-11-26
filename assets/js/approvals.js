(function () {
    'use strict';

    var api = '/CQMS/api/admin/approvals.php';
    var token = window.CQAMS_CSRF_TOKEN || '';
    var results = document.getElementById('approvals-results');
    var message = document.getElementById('approval-message');
    var statusFilter = document.getElementById('status-filter');

    function esc(v) {
        return String(v == null ? '' : v)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    function show(text, type) {
        message.textContent = text;
        message.className = 'message' + (type ? ' message-' + type : '');
        message.hidden = false;
    }

    function req(url, options) {
        options = options || {};
        options.headers = Object.assign({
            Accept: 'application/json',
            'Content-Type': 'application/json'
        }, options.headers || {});
        if (options.method && options.method !== 'GET') {
            options.headers['X-CSRF-Token'] = token;
        }

        return fetch(url, options).then(function (r) {
            return r.json().then(function (b) {
                if (!r.ok || !b.success) {
                    throw new Error(b.message || 'Request failed.');
                }
                return b.data || {};
            });
        });
    }

    function load() {
        var status = statusFilter.value;
        results.innerHTML = '<tr><td colspan="8" class="empty-state">Loading applications...</td></tr>';

        req(api + '?status=' + encodeURIComponent(status)).then(function (data) {
            var patients = data.patients || [];
            if (!patients.length) {
                results.innerHTML = '<tr><td colspan="8" class="empty-state">No patient applications found for this filter.</td></tr>';
                return;
            }

            results.innerHTML = patients.map(function (p) {
                var badgeClass = 'status-badge-muted';
                if (p.approval_status === 'approved') badgeClass = 'status-badge-active';
                if (p.approval_status === 'rejected') badgeClass = 'status-badge-danger';

                var actions = '';
                if (p.approval_status === 'pending') {
                    actions = '<button class="button button-small" data-approve="' + p.user_account_id + '">Approve</button> ' +
                              '<button class="button button-small button-danger" data-reject="' + p.user_account_id + '">Reject</button>';
                } else if (p.approval_status === 'rejected') {
                    actions = '<button class="button button-small" data-approve="' + p.user_account_id + '">Re-Approve</button>';
                } else {
                    actions = '<span style="color: var(--color-success); font-weight: 600;">✓ Approved</span>';
                }

                return '<tr>' +
                    '<td><strong>' + esc(p.registration_number) + '</strong></td>' +
                    '<td>' + esc(p.first_name + ' ' + p.last_name) + '</td>' +
                    '<td><code>' + esc(p.username) + '</code></td>' +
                    '<td>' + esc(p.national_id || 'Not provided') + '</td>' +
                    '<td>' + esc(p.phone || p.email || 'N/A') + '</td>' +
                    '<td>' + esc(p.created_at) + '</td>' +
                    '<td><span class="status-badge ' + badgeClass + '">' + esc(p.approval_status) + '</span></td>' +
                    '<td>' + actions + '</td>' +
                    '</tr>';
            }).join('');
        }).catch(function (e) {
            show(e.message, 'error');
        });
    }

    results.addEventListener('click', function (e) {
        var approveId = e.target.dataset.approve;
        var rejectId = e.target.dataset.reject;

        if (approveId) {
            req(api, {
                method: 'POST',
                body: JSON.stringify({ action: 'approve', user_account_id: approveId })
            }).then(function () {
                show('Patient account approved successfully!', 'success');
                load();
            }).catch(function (err) {
                show(err.message, 'error');
            });
        }

        if (rejectId) {
            if (confirm('Are you sure you want to reject this patient registration?')) {
                req(api, {
                    method: 'POST',
                    body: JSON.stringify({ action: 'reject', user_account_id: rejectId })
                }).then(function () {
                    show('Patient account registration rejected.', 'error');
                    load();
                }).catch(function (err) {
                    show(err.message, 'error');
                });
            }
        }
    });

    statusFilter.addEventListener('change', load);
    document.getElementById('refresh-approvals').addEventListener('click', load);

    load();
})();
