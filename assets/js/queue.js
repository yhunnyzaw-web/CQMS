(function () {
    'use strict';
    var base = '/CQMS/api/queue/';
    var token = window.CQAMS_CSRF_TOKEN || '';
    var selectedAppointment = null;
    var checkin = document.getElementById('checkin-dialog');
    var message = document.getElementById('queue-message');
    var checkinMessage = document.getElementById('checkin-message');
    function esc(v) { return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;'); }
    function show(el, text, type) { el.textContent = text; el.className = 'message' + (type ? ' message-' + type : ''); el.hidden = false; }
    function req(url, options) {
        options = options || {}; options.headers = Object.assign({ Accept: 'application/json', 'Content-Type': 'application/json' }, options.headers || {});
        if (options.method && options.method !== 'GET') { options.headers['X-CSRF-Token'] = token; }
        return fetch(url, options).then(function (r) { return r.json().then(function (b) { if (!r.ok || !b.success) { var e = new Error(b.message || 'Request failed.'); e.body = b; throw e; } return b.data || {}; }); });
    }
    function loadQueue() {
        req(base).then(function (data) {
            var rows = data.queue;
            if (!rows.length) { document.getElementById('queue-results').innerHTML = '<tr><td colspan="7" class="empty-state">No patients are checked in today.</td></tr>'; return; }
            document.getElementById('queue-results').innerHTML = rows.map(function (q) {
                var actions = '';
                if (q.status === 'waiting') { actions += '<button class="button button-small" data-action="call_next" data-id="' + q.queue_id + '">Call</button> '; }
                if (q.status === 'called') { actions += '<button class="button button-small" data-action="recall" data-id="' + q.queue_id + '">Recall</button> <button class="button button-small" data-action="start_service" data-id="' + q.queue_id + '">Start service</button> '; }
                if (q.status === 'in_consultation') { actions += '<button class="button button-small" data-action="complete" data-id="' + q.queue_id + '">Complete</button> '; }
                if (q.status === 'skipped') { actions += '<button class="button button-small" data-action="return" data-id="' + q.queue_id + '">Return</button> '; }
                if (['waiting', 'called', 'skipped'].indexOf(q.status) !== -1) { actions += '<button class="button button-small button-danger" data-action="cancel" data-id="' + q.queue_id + '">Cancel</button>'; }
                return '<tr><td><strong class="queue-number">' + q.queue_number + '</strong></td><td>' + esc(q.patient_name) + '<br><small>' + esc(q.registration_number) + '</small></td><td>' + esc(q.doctor_name) + '</td><td>' + (q.appointment_id ? 'Appointment' : 'Walk-in') + '</td><td><span class="status-badge status-' + esc(q.status) + '">' + esc(q.status.replace('_', ' ')) + '</span></td><td>' + esc(q.checked_in_at) + '</td><td>' + actions + '</td></tr>';
            }).join('');
        }).catch(function (e) { show(message, e.message, 'error'); });
    }
    function loadMeta() {
        return req(base + 'meta.php').then(function (data) {
            document.getElementById('walkin-patient').innerHTML = '<option value="">Select patient</option>' + data.patients.map(function (p) { return '<option value="' + p.patient_id + '">' + esc(p.registration_number + ' - ' + p.first_name + ' ' + p.last_name) + '</option>'; }).join('');
            document.getElementById('walkin-doctor').innerHTML = '<option value="">Select doctor</option>' + data.doctors.map(function (d) { return '<option value="' + d.doctor_id + '">' + esc(d.doctor_name) + '</option>'; }).join('');
        });
    }
    document.getElementById('appointment-search').addEventListener('input', function () {
        var q = this.value.trim(); if (!q) { document.getElementById('appointment-results').innerHTML = ''; return; }
        req(base + 'search.php?q=' + encodeURIComponent(q)).then(function (data) {
            document.getElementById('appointment-results').innerHTML = data.appointments.map(function (a) { return '<button class="selection-item" type="button" data-appointment=\'' + JSON.stringify(a).replace(/'/g, '&#039;') + '\'>' + esc(a.registration_number + ' - ' + a.patient_name + ' with ' + a.doctor_name + ' at ' + a.start_time.substring(0, 5)) + '</button>'; }).join('') || '<p class="panel-help">No eligible appointment found for today.</p>';
        }).catch(function (e) { show(checkinMessage, e.message, 'error'); });
    });
    document.getElementById('appointment-results').addEventListener('click', function (e) { var button = e.target.closest('[data-appointment]'); if (!button) return; selectedAppointment = JSON.parse(button.getAttribute('data-appointment')); document.querySelectorAll('.selection-item').forEach(function (item) { item.classList.remove('selected'); }); button.classList.add('selected'); });
    document.getElementById('open-checkin').addEventListener('click', function () { selectedAppointment = null; document.getElementById('checkin-form').reset(); document.getElementById('appointment-results').innerHTML = ''; checkin.showModal(); });
    document.getElementById('close-checkin').addEventListener('click', function () { checkin.close(); });
    document.getElementById('cancel-checkin').addEventListener('click', function () { checkin.close(); });
    document.getElementById('checkin-form').addEventListener('submit', function (e) {
        e.preventDefault(); var body = selectedAppointment ? { appointment_id: selectedAppointment.appointment_id, patient_id: selectedAppointment.patient_id } : { patient_id: document.getElementById('walkin-patient').value, doctor_id: document.getElementById('walkin-doctor').value };
        req(base + 'check-in.php', { method: 'POST', body: JSON.stringify(body) }).then(function (data) { checkin.close(); show(message, 'Patient checked in with queue number ' + data.queue.queue_number + '.', 'success'); loadQueue(); }).catch(function (error) { show(checkinMessage, error.message, 'error'); });
    });
    document.getElementById('refresh-queue').addEventListener('click', loadQueue);
    document.getElementById('queue-results').addEventListener('click', function (e) {
        var button = e.target.closest('[data-action]'); if (!button) return;
        var body = { action: button.dataset.action }; req(base + 'action.php?queue_id=' + button.dataset.id, { method: 'POST', body: JSON.stringify(body) }).then(loadQueue).catch(function (error) { show(message, error.message, 'error'); });
    });
    loadMeta().then(loadQueue).catch(function (e) { show(message, e.message, 'error'); });
})();
