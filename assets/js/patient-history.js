(function () {
    'use strict';

    var api = '/CQMS/api/patient/history.php';
    var message = document.getElementById('patient-history-message');
    var resultsTable = document.getElementById('patient-history-results');
    var searchInput = document.getElementById('history-search');
    var refreshBtn = document.getElementById('refresh-history');

    var modal = document.getElementById('consultation-detail-dialog');
    var modalBody = document.getElementById('modal-body');
    var modalTitle = document.getElementById('modal-title');
    var modalEyebrow = document.getElementById('modal-eyebrow');
    var closeModalBtn = document.getElementById('close-detail-modal');
    var dismissModalBtn = document.getElementById('dismiss-detail-modal');

    var statVisits = document.getElementById('stat-total-visits');
    var statLastVisit = document.getElementById('stat-last-visit');
    var statRx = document.getElementById('stat-total-prescriptions');

    var allHistory = [];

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

    function formatDate(dtStr) {
        if (!dtStr) return '—';
        var d = new Date(dtStr.replace(' ', 'T'));
        if (isNaN(d.getTime())) return dtStr;
        return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    }

    function formatTime(dtStr) {
        if (!dtStr) return '';
        var d = new Date(dtStr.replace(' ', 'T'));
        if (isNaN(d.getTime())) return '';
        return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    }

    function renderSummary(history) {
        statVisits.textContent = history.length;
        if (history.length > 0) {
            statLastVisit.textContent = formatDate(history[0].started_at || history[0].queue_date);
        } else {
            statLastVisit.textContent = 'None';
        }

        var totalMeds = history.reduce(function (sum, item) {
            return sum + (item.prescriptions ? item.prescriptions.length : 0);
        }, 0);
        statRx.textContent = totalMeds;
    }

    function renderTable(history) {
        if (!history.length) {
            resultsTable.innerHTML = '<tr><td colspan="6" class="empty-state">No medical consultation records found.</td></tr>';
            return;
        }

        resultsTable.innerHTML = history.map(function (item) {
            var rxCount = item.prescriptions ? item.prescriptions.length : 0;
            var rxBadge = rxCount > 0
                ? '<span class="status-badge status-badge-success">' + rxCount + ' prescribed</span>'
                : '<span class="status-badge status-badge-muted">None</span>';

            var outcomeText = item.outcome ? esc(item.outcome) : '<span style="color: var(--color-muted); font-style: italic;">Consultation completed</span>';

            return '<tr>' +
                '<td><strong>' + esc(formatDate(item.started_at || item.queue_date)) + '</strong><br><small style="color: var(--color-muted);">' + esc(formatTime(item.started_at)) + '</small></td>' +
                '<td><strong>' + esc(item.clinic_name) + '</strong><br><small style="color: var(--color-muted);">Ticket #' + esc(item.queue_number) + '</small></td>' +
                '<td><strong>Dr. ' + esc(item.doctor_name) + '</strong><br><small style="color: var(--color-muted);">' + esc(item.specialization) + '</small></td>' +
                '<td>' + outcomeText + '</td>' +
                '<td>' + rxBadge + '</td>' +
                '<td>' +
                    '<button class="button button-small button-secondary" type="button" data-view-id="' + item.consultation_id + '">View Details & Meds</button>' +
                '</td>' +
            '</tr>';
        }).join('');
    }

    function filterHistory() {
        var query = (searchInput.value || '').trim().toLowerCase();
        if (!query) {
            renderTable(allHistory);
            return;
        }

        var filtered = allHistory.filter(function (item) {
            var doc = (item.doctor_name || '').toLowerCase();
            var spec = (item.specialization || '').toLowerCase();
            var clinic = (item.clinic_name || '').toLowerCase();
            var outcome = (item.outcome || '').toLowerCase();
            var notes = (item.notes || '').toLowerCase();
            var meds = (item.prescriptions || []).map(function (p) { return p.medicine_name || ''; }).join(' ').toLowerCase();

            return doc.includes(query) || spec.includes(query) || clinic.includes(query) ||
                   outcome.includes(query) || notes.includes(query) || meds.includes(query);
        });

        renderTable(filtered);
    }

    function openDetailModal(consultationId) {
        var item = allHistory.find(function (c) { return String(c.consultation_id) === String(consultationId); });
        if (!item) return;

        modalEyebrow.textContent = 'Visit Date: ' + formatDate(item.started_at || item.queue_date) + ' · Ticket #' + item.queue_number;
        modalTitle.textContent = 'Consultation with Dr. ' + item.doctor_name;

        var rxHtml = '';
        if (item.prescriptions && item.prescriptions.length > 0) {
            rxHtml = '<div style="margin-top: 0.5rem;">' +
                '<h3 style="font-size: 1.05rem; margin: 0 0 0.5rem; color: var(--color-ink);">Prescribed Medications (' + item.prescriptions.length + ')</h3>' +
                '<div class="table-wrap"><table class="data-table" style="font-size: 0.875rem;">' +
                    '<thead><tr><th>Medicine</th><th>Dosage</th><th>Frequency</th><th>Duration</th><th>Instructions</th></tr></thead>' +
                    '<tbody>' +
                    item.prescriptions.map(function (rx) {
                        return '<tr>' +
                            '<td><strong>' + esc(rx.medicine_name) + '</strong></td>' +
                            '<td>' + esc(rx.dosage) + '</td>' +
                            '<td>' + esc(rx.frequency) + '</td>' +
                            '<td>' + esc(rx.duration) + '</td>' +
                            '<td>' + esc(rx.instructions || '—') + '</td>' +
                        '</tr>';
                    }).join('') +
                    '</tbody></table></div>' +
            '</div>';
        } else {
            rxHtml = '<div style="padding: 1rem; background: var(--color-soft); border-radius: var(--radius-sm); color: var(--color-muted); font-size: 0.9rem;">No medication was prescribed during this visit.</div>';
        }

        modalBody.innerHTML =
            '<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem; padding: 1rem; background: var(--color-soft); border-radius: var(--radius-sm); font-size: 0.9rem;">' +
                '<div><strong style="color: var(--color-muted); display: block; font-size: 0.75rem; text-transform: uppercase;">Clinic Location</strong><span>' + esc(item.clinic_name) + '</span></div>' +
                '<div><strong style="color: var(--color-muted); display: block; font-size: 0.75rem; text-transform: uppercase;">Doctor & Specialization</strong><span>Dr. ' + esc(item.doctor_name) + ' (' + esc(item.specialization) + ')</span></div>' +
                '<div><strong style="color: var(--color-muted); display: block; font-size: 0.75rem; text-transform: uppercase;">Status</strong><span class="status-badge status-badge-success">' + esc(item.status) + '</span></div>' +
            '</div>' +

            '<div>' +
                '<h3 style="font-size: 1.05rem; margin: 0 0 0.25rem; color: var(--color-ink);">Clinical Outcome / Diagnosis</h3>' +
                '<p style="margin: 0; padding: 0.75rem; background: #fff; border: 1px solid var(--color-border); border-radius: var(--radius-sm); font-size: 0.95rem;">' +
                    (item.outcome ? esc(item.outcome) : 'Routine consultation concluded.') +
                '</p>' +
            '</div>' +

            '<div>' +
                '<h3 style="font-size: 1.05rem; margin: 0 0 0.25rem; color: var(--color-ink);">Doctor’s Consultation Notes & Advice</h3>' +
                '<p style="margin: 0; padding: 0.75rem; background: #fff; border: 1px solid var(--color-border); border-radius: var(--radius-sm); font-size: 0.95rem; white-space: pre-wrap; line-height: 1.6;">' +
                    (item.notes ? esc(item.notes) : 'No additional clinical remarks recorded.') +
                '</p>' +
            '</div>' +

            rxHtml;

        modal.showModal();
    }

    function loadHistory() {
        resultsTable.innerHTML = '<tr><td colspan="6" class="empty-state">Loading your medical history...</td></tr>';

        fetch(api, {
            headers: { Accept: 'application/json' }
        }).then(function (r) {
            return r.json().then(function (b) {
                if (!r.ok || !b.success) throw new Error(b.message || 'Unable to load medical history.');
                return b.data || {};
            });
        }).then(function (data) {
            allHistory = data.history || [];
            renderSummary(allHistory);
            renderTable(allHistory);
        }).catch(function (err) {
            show(err.message, 'error');
            resultsTable.innerHTML = '<tr><td colspan="6" class="empty-state" style="color: #ef4444;">Failed to load records.</td></tr>';
        });
    }

    // Event listeners
    if (resultsTable) {
        resultsTable.addEventListener('click', function (e) {
            var btn = e.target.closest('[data-view-id]');
            if (btn) {
                openDetailModal(btn.dataset.viewId);
            }
        });
    }

    if (searchInput) {
        searchInput.addEventListener('input', filterHistory);
    }

    if (refreshBtn) {
        refreshBtn.addEventListener('click', loadHistory);
    }

    if (closeModalBtn) {
        closeModalBtn.addEventListener('click', function () { modal.close(); });
    }

    if (dismissModalBtn) {
        dismissModalBtn.addEventListener('click', function () { modal.close(); });
    }

    loadHistory();
})();
