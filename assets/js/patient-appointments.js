(function () {
    'use strict';

    var api = '/CQMS/api/patient/appointments.php';
    var token = window.CQAMS_CSRF_TOKEN || '';
    var results = document.getElementById('patient-appts-results');
    var count = document.getElementById('patient-appts-count');
    var message = document.getElementById('patient-appts-message');
    var cancelDialog = document.getElementById('cancel-appt-dialog');
    var cancelForm = document.getElementById('cancel-appt-form');
    var cancelDoctorName = document.getElementById('cancel-doctor-name');
    var cancelReasonInput = document.getElementById('cancel-reason-input');

    var appointmentsList = [];
    var cancellingId = null;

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
        window.scrollTo({ top: 0, behavior: 'smooth' });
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
        results.innerHTML = '<tr><td colspan="6" class="empty-state">Loading your appointments...</td></tr>';
        req(api).then(function (data) {
            appointmentsList = data.appointments || [];
            count.textContent = appointmentsList.length + (appointmentsList.length === 1 ? ' visit' : ' visits');

            if (!appointmentsList.length) {
                results.innerHTML = '<tr><td colspan="6" class="empty-state">You have no booked appointments. <a href="/CQMS/patient/book.php">Book your first visit here</a>.</td></tr>';
                return;
            }

            results.innerHTML = appointmentsList.map(function (a) {
                var canCancel = a.approval_status !== 'rejected' && (a.status === 'scheduled' || a.status === 'confirmed');
                var actions = canCancel
                    ? '<button class="button button-small button-danger" data-cancel="' + a.appointment_id + '">Cancel</button>'
                    : '<span style="color: var(--color-muted); font-size: 0.85rem;">No actions</span>';

                var reasonLabel = (a.reason_category || 'routine').toUpperCase();
                var branchImg = a.clinic_photo || '/CQMS/assets/images/clinic_main.svg';
                var statusLabel = a.status === 'cancelled'
                    ? 'Cancelled'
                    : a.approval_status === 'pending'
                    ? 'Awaiting approval'
                    : a.approval_status === 'rejected'
                        ? 'Request rejected'
                        : a.status.replace('_', ' ');
                var statusClass = a.status === 'cancelled'
                    ? 'status-cancelled'
                    : a.approval_status === 'pending'
                    ? 'status-approval-pending'
                    : a.approval_status === 'rejected'
                        ? 'status-approval-rejected'
                        : 'status-' + esc(a.status);

                return '<tr>' +
                    '<td><strong>' + esc(a.appointment_date) + '</strong><br><small style="color: var(--color-primary); font-weight: 600;">' + esc(a.start_time.substring(0, 5)) + '</small></td>' +
                    '<td>' +
                    '  <div style="display: flex; align-items: center; gap: 0.5rem;">' +
                    '    <img src="' + esc(branchImg) + '" style="width: 36px; height: 26px; object-fit: cover; border-radius: 3px; border: 1px solid #cbd5e1;">' +
                    '    <span>' + esc(a.clinic_name) + '</span>' +
                    '  </div>' +
                    '</td>' +
                    '<td><strong>' + esc(a.doctor_name) + '</strong><br><small>' + esc(a.specialization) + '</small></td>' +
                    '<td><span class="nav-badge" style="background: #f1f5f9; color: #475569; margin-right: 0.35rem;">' + esc(reasonLabel) + '</span>' + esc(a.reason || 'General consultation') + '</td>' +
                    '<td><span class="status-badge ' + statusClass + '">' + esc(statusLabel) + '</span>' +
                    (a.approval_status === 'rejected' && a.approval_note ? '<br><small>' + esc(a.approval_note) + '</small>' : '') + '</td>' +
                    '<td>' + actions + '</td>' +
                    '</tr>';
            }).join('');
        }).catch(function (err) {
            show(err.message, 'error');
        });
    }

    results.addEventListener('click', function (e) {
        var cancelId = e.target.dataset.cancel;
        if (cancelId) {
            var item = appointmentsList.find(function (a) { return String(a.appointment_id) === String(cancelId); });
            if (item) {
                cancellingId = cancelId;
                cancelDoctorName.textContent = item.doctor_name + ' on ' + item.appointment_date + ' at ' + item.start_time.substring(0, 5);
                cancelReasonInput.value = '';
                cancelDialog.showModal();
            }
        }
    });

    document.getElementById('close-cancel-modal').addEventListener('click', function () { cancelDialog.close(); });
    document.getElementById('dismiss-cancel-modal').addEventListener('click', function () { cancelDialog.close(); });

    cancelForm.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!cancellingId) return;

        req(api + '?appointment_id=' + encodeURIComponent(cancellingId), {
            method: 'DELETE',
            body: JSON.stringify({ cancellation_reason: cancelReasonInput.value.trim() })
        }).then(function () {
            cancelDialog.close();
            show('Appointment cancelled successfully.', 'success');
            load();
        }).catch(function (err) {
            cancelDialog.close();
            show(err.message, 'error');
        });
    });

    load();
})();
