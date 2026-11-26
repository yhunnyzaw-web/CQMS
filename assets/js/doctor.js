(function () {
    'use strict';
    var base = '/CQMS/api/doctor/';
    var token = window.CQAMS_CSRF_TOKEN || '';
    var message = document.getElementById('doctor-message');
    var dialog = document.getElementById('consultation-dialog');
    var consultationId = null;
    function esc(value) { return String(value == null ? '' : value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;'); }
    function show(text, type) { message.textContent = text; message.className = 'message' + (type ? ' message-' + type : ''); message.hidden = false; }
    function request(url, options) {
        options = options || {}; options.headers = Object.assign({ Accept: 'application/json', 'Content-Type': 'application/json' }, options.headers || {});
        if (options.method && options.method !== 'GET') { options.headers['X-CSRF-Token'] = token; }
        return fetch(url, options).then(function (response) { return response.json().then(function (body) { if (!response.ok || !body.success) { throw new Error(body.message || 'Request failed.'); } return body.data || {}; }); });
    }
    function patientInfo(item) { return esc((item.date_of_birth || 'DOB not provided') + ' · ' + (item.phone || 'Phone not provided')); }
    function load() {
        request(base).then(function (data) {
            if (document.getElementById('doctor-today-count')) { document.getElementById('doctor-today-count').textContent = data.appointments.length; }
            if (document.getElementById('doctor-queue-count')) { document.getElementById('doctor-queue-count').textContent = data.queue.length; }
            if (document.getElementById('doctor-completed-count')) { document.getElementById('doctor-completed-count').textContent = data.consultations.filter(function (item) { return item.status === 'completed'; }).length; }
            if (document.getElementById('doctor-queue')) { document.getElementById('doctor-queue').innerHTML = data.queue.length ? data.queue.map(function (q) {
                var action = q.status === 'called' ? '<button class="button button-small" data-start="' + q.queue_id + '">Start consultation</button>' : '';
                if (q.status === 'in_consultation') { action = '<button class="button button-small" data-complete="' + q.consultation_id + '">Complete consultation</button>'; }
                return '<tr><td><strong>' + q.queue_number + '</strong></td><td>' + esc(q.patient_name) + '<br><small>' + esc(q.registration_number) + '</small></td><td>' + (q.appointment_id ? 'Appointment' : 'Walk-in') + '</td><td><span class="status-badge status-' + esc(q.status) + '">' + esc(q.status.replace('_', ' ')) + '</span></td><td>' + patientInfo(q) + '</td><td>' + action + '</td></tr>';
            }).join('') : '<tr><td colspan="6" class="empty-state">No assigned queue patients.</td></tr>'; }
            if (document.getElementById('doctor-appointments')) { document.getElementById('doctor-appointments').innerHTML = data.appointments.length ? data.appointments.map(function (a) { return '<tr><td>' + esc(a.appointment_date + ' ' + a.start_time.substring(0, 5)) + '</td><td>' + esc(a.patient_name) + '<br><small>' + patientInfo(a) + '</small></td><td>' + esc(a.status) + '</td><td>' + esc(a.reason || 'Not provided') + '</td></tr>'; }).join('') : '<tr><td colspan="4" class="empty-state">No appointments assigned today.</td></tr>'; }
            if (document.getElementById('doctor-history')) { document.getElementById('doctor-history').innerHTML = data.consultations.length ? data.consultations.map(function (c) { return '<tr><td>' + esc(c.ended_at || c.started_at) + '</td><td>' + esc(c.queue_number) + '</td><td>' + esc(c.patient_name) + '</td><td>' + esc(c.status) + '</td><td>' + esc(c.outcome || 'Not recorded') + '</td></tr>'; }).join('') : '<tr><td colspan="5" class="empty-state">No consultation history.</td></tr>'; }
        }).catch(function (error) { show(error.message, 'error'); });
    }
    function start(queueId) {
        request(base + 'consultation.php', { method: 'POST', body: JSON.stringify({ action: 'start', queue_id: queueId }) }).then(function () { show('Consultation started.', 'success'); load(); }).catch(function (error) { show(error.message, 'error'); });
    }
    if (document.getElementById('doctor-queue')) { document.getElementById('doctor-queue').addEventListener('click', function (event) {
        if (event.target.dataset.start) { start(event.target.dataset.start); }
        if (event.target.dataset.complete) { consultationId = event.target.dataset.complete; document.getElementById('consultation-patient').textContent = 'Record the basic outcome and notes for this consultation.'; dialog.showModal(); }
    }); }
    if (document.getElementById('consultation-form')) { document.getElementById('consultation-form').addEventListener('submit', function (event) {
        event.preventDefault();
        request(base + 'consultation.php', { method: 'POST', body: JSON.stringify({ action: 'complete', consultation_id: consultationId, outcome: document.getElementById('consultation-outcome').value, notes: document.getElementById('consultation-notes').value }) }).then(function () { dialog.close(); show('Consultation completed.', 'success'); load(); }).catch(function (error) { var el = document.getElementById('consultation-message'); el.textContent = error.message; el.hidden = false; });
    }); }
    if (document.getElementById('close-consultation')) { document.getElementById('close-consultation').addEventListener('click', function () { dialog.close(); }); }
    if (document.getElementById('cancel-consultation')) { document.getElementById('cancel-consultation').addEventListener('click', function () { dialog.close(); }); }
    if (document.getElementById('refresh-doctor')) { document.getElementById('refresh-doctor').addEventListener('click', load); }
    load();
})();
