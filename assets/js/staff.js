(function () {
    'use strict';
    var apiUrl = '/CQMS/api/admin/staff.php';
    var token = window.CQAMS_CSRF_TOKEN || '';
    var results = document.getElementById('staff-results');
    var message = document.getElementById('staff-message');
    var formMessage = document.getElementById('staff-form-message');
    var form = document.getElementById('staff-form');
    var dialog = document.getElementById('staff-dialog');
    var current = null;

    function esc(value) { return String(value == null ? '' : value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;'); }
    function show(element, text, type) { element.textContent = text; element.className = 'message' + (type ? ' message-' + type : ''); element.hidden = false; }
    function clear(element) { element.hidden = true; element.textContent = ''; }
    function request(options) {
        options = options || {};
        options.headers = Object.assign({ Accept: 'application/json', 'Content-Type': 'application/json' }, options.headers || {});
        if (options.method && options.method !== 'GET') { options.headers['X-CSRF-Token'] = token; }
        return fetch(apiUrl, options).then(function (response) {
            return response.json().then(function (body) {
                if (!response.ok || body.success !== true) { throw new Error(body.message || 'Request failed.'); }
                return body.data || {};
            });
        });
    }
    function load() {
        request().then(function (data) {
            results.innerHTML = data.staff.length ? data.staff.map(function (staff) {
                var active = Number(staff.is_active) === 1;
                return '<tr><td>' + esc(staff.first_name + ' ' + staff.last_name) + '<br><small>' + esc(staff.employee_number || 'No employee number') + '</small></td><td>' + esc(staff.username) + '</td><td>' + esc(staff.role) + '</td><td><span class="status-badge">' + (active ? 'Active' : 'Disabled') + '</span></td><td>' + esc(staff.last_login_at || 'Never') + '</td><td><button class="button button-small" data-edit="' + staff.user_account_id + '">Edit</button> <button class="button button-small button-secondary" data-toggle="' + staff.user_account_id + '">' + (active ? 'Disable' : 'Enable') + '</button></td></tr>';
            }).join('') : '<tr><td colspan="6" class="empty-state">No staff accounts found.</td></tr>';
        }).catch(function (error) { show(message, error.message, 'error'); });
    }
    function value(id) { return document.getElementById(id).value; }
    function set(id, item) { document.getElementById(id).value = item || ''; }
    function openCreate() { current = null; form.reset(); document.getElementById('staff-dialog-title').textContent = 'Add staff account'; document.getElementById('staff-password').required = true; clear(formMessage); dialog.showModal(); }
    function openEdit(item) {
        current = item; set('staff-id', item.user_account_id); set('staff-first-name', item.first_name); set('staff-last-name', item.last_name); set('staff-username', item.username); set('staff-role', item.role); set('staff-employee-number', item.employee_number); set('staff-phone', item.phone); set('staff-email', item.email); set('staff-password', '');
        document.getElementById('staff-dialog-title').textContent = 'Edit staff account'; document.getElementById('staff-password').required = false; clear(formMessage); dialog.showModal();
    }
    document.getElementById('open-staff-form').addEventListener('click', openCreate);
    document.getElementById('close-staff-form').addEventListener('click', function () { dialog.close(); });
    document.getElementById('cancel-staff-form').addEventListener('click', function () { dialog.close(); });
    results.addEventListener('click', function (event) {
        var editId = event.target.dataset.edit;
        var toggleId = event.target.dataset.toggle;
        if (editId) { request().then(function (data) { var item = data.staff.find(function (staff) { return String(staff.user_account_id) === String(editId); }); if (item) { openEdit(item); } }); }
        if (toggleId && confirm('Change this staff account status?')) { request({ method: 'POST', body: JSON.stringify({ action: 'toggle', user_account_id: toggleId }) }).then(function () { show(message, 'Account status updated.', 'success'); load(); }).catch(function (error) { show(message, error.message, 'error'); }); }
    });
    form.addEventListener('submit', function (event) {
        event.preventDefault(); clear(formMessage);
        var payload = { action: current ? 'update' : 'create', user_account_id: value('staff-id'), first_name: value('staff-first-name'), last_name: value('staff-last-name'), username: value('staff-username'), role: value('staff-role'), employee_number: value('staff-employee-number'), phone: value('staff-phone'), email: value('staff-email'), password: value('staff-password') };
        request({ method: 'POST', body: JSON.stringify(payload) }).then(function () { dialog.close(); show(message, 'Staff account saved.', 'success'); load(); }).catch(function (error) { show(formMessage, error.message, 'error'); });
    });
    load();
})();
