(function () {
    'use strict';

    var api = '/CQMS/api/admin/clinics.php';
    var token = window.CQAMS_CSRF_TOKEN || '';
    var results = document.getElementById('clinics-results');
    var message = document.getElementById('clinic-message');
    var formMessage = document.getElementById('clinic-form-message');
    var dialog = document.getElementById('clinic-dialog');
    var deleteDialog = document.getElementById('delete-clinic-dialog');
    var form = document.getElementById('clinic-form');
    var clinicsData = [];
    var deletingId = null;

    function esc(v) {
        return String(v == null ? '' : v)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    function show(el, text, type) {
        el.textContent = text;
        el.className = 'message' + (type ? ' message-' + type : '');
        el.hidden = false;
    }

    function clear(el) {
        el.hidden = true;
        el.textContent = '';
    }

    function req(options) {
        options = options || {};
        options.headers = Object.assign({
            Accept: 'application/json',
            'Content-Type': 'application/json'
        }, options.headers || {});
        if (options.method && options.method !== 'GET') {
            options.headers['X-CSRF-Token'] = token;
        }

        return fetch(api, options).then(function (r) {
            return r.json().then(function (b) {
                if (!r.ok || !b.success) {
                    throw new Error(b.message || 'Request failed.');
                }
                return b.data || {};
            });
        });
    }

    function load() {
        results.innerHTML = '<tr><td colspan="7" class="empty-state">Loading clinic branches...</td></tr>';
        req().then(function (data) {
            clinicsData = data.clinics || [];
            if (!clinicsData.length) {
                results.innerHTML = '<tr><td colspan="7" class="empty-state">No clinic branches registered.</td></tr>';
                return;
            }

            results.innerHTML = clinicsData.map(function (c) {
                var photo = c.photo_url || '/CQMS/assets/images/clinic_main.svg';
                return '<tr>' +
                    '<td><img src="' + esc(photo) + '" alt="" style="width: 50px; height: 35px; object-fit: cover; border-radius: 4px; border: 1px solid #cbd5e1;"></td>' +
                    '<td><code>' + esc(c.clinic_code) + '</code></td>' +
                    '<td><strong>' + esc(c.name) + '</strong></td>' +
                    '<td>' + esc(c.address) + '</td>' +
                    '<td>' + esc(c.phone) + '</td>' +
                    '<td>' + esc(c.email || 'N/A') + '</td>' +
                    '<td>' +
                    '<button class="button button-small" data-edit="' + c.clinic_id + '">Edit</button> ' +
                    '<button class="button button-small button-danger" data-delete="' + c.clinic_id + '">Delete</button>' +
                    '</td>' +
                    '</tr>';
            }).join('');
        }).catch(function (e) {
            show(message, e.message, 'error');
        });
    }

    function openCreate() {
        form.reset();
        document.getElementById('clinic-id').value = '';
        document.getElementById('clinic-code').disabled = false;
        document.getElementById('clinic-photo').value = '/CQMS/assets/images/clinic_main.svg';
        document.getElementById('clinic-dialog-title').textContent = 'Add Clinic Branch';
        clear(formMessage);
        dialog.showModal();
    }

    function openEdit(c) {
        document.getElementById('clinic-id').value = c.clinic_id;
        document.getElementById('clinic-code').value = c.clinic_code;
        document.getElementById('clinic-code').disabled = true; // Code stays fixed
        document.getElementById('clinic-name').value = c.name;
        document.getElementById('clinic-address').value = c.address;
        document.getElementById('clinic-phone').value = c.phone;
        document.getElementById('clinic-email').value = c.email || '';
        document.getElementById('clinic-photo').value = c.photo_url || '';
        document.getElementById('clinic-desc').value = c.description || '';
        document.getElementById('clinic-dialog-title').textContent = 'Edit Clinic Branch';
        clear(formMessage);
        dialog.showModal();
    }

    document.getElementById('open-clinic-modal').addEventListener('click', openCreate);
    document.getElementById('close-clinic-modal').addEventListener('click', function () { dialog.close(); });
    document.getElementById('cancel-clinic-modal').addEventListener('click', function () { dialog.close(); });
    document.getElementById('close-delete-dialog').addEventListener('click', function () { deleteDialog.close(); });
    document.getElementById('cancel-delete-modal').addEventListener('click', function () { deleteDialog.close(); });

    results.addEventListener('click', function (e) {
        var editId = e.target.dataset.edit;
        var deleteId = e.target.dataset.delete;

        if (editId) {
            var c = clinicsData.find(function (item) { return String(item.clinic_id) === String(editId); });
            if (c) openEdit(c);
        }

        if (deleteId) {
            var itemToDelete = clinicsData.find(function (item) { return String(item.clinic_id) === String(deleteId); });
            if (itemToDelete) {
                deletingId = deleteId;
                document.getElementById('delete-clinic-name').textContent = itemToDelete.name;
                deleteDialog.showModal();
            }
        }
    });

    document.getElementById('confirm-delete-btn').addEventListener('click', function () {
        if (!deletingId) return;
        req({
            method: 'POST',
            body: JSON.stringify({ action: 'delete', clinic_id: deletingId })
        }).then(function () {
            deleteDialog.close();
            show(message, 'Clinic branch deleted successfully.', 'success');
            load();
        }).catch(function (err) {
            deleteDialog.close();
            show(message, err.message, 'error');
        });
    });

    form.addEventListener('submit', function (e) {
        e.preventDefault();
        clear(formMessage);
        var id = document.getElementById('clinic-id').value;
        var payload = {
            action: id ? 'update' : 'create',
            clinic_id: id || undefined,
            clinic_code: document.getElementById('clinic-code').value,
            name: document.getElementById('clinic-name').value,
            address: document.getElementById('clinic-address').value,
            phone: document.getElementById('clinic-phone').value,
            email: document.getElementById('clinic-email').value,
            photo_url: document.getElementById('clinic-photo').value,
            description: document.getElementById('clinic-desc').value
        };

        req({
            method: 'POST',
            body: JSON.stringify(payload)
        }).then(function () {
            dialog.close();
            show(message, id ? 'Clinic branch updated.' : 'New clinic branch created.', 'success');
            load();
        }).catch(function (err) {
            show(formMessage, err.message, 'error');
        });
    });

    load();
})();
