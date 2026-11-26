(function () {
    'use strict';
    var form = document.getElementById('report-filter-form');
    var message = document.getElementById('report-message');
    var results = document.getElementById('report-results');
    function esc(value) { return String(value == null ? '' : value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;'); }
    function show(text, type) { message.textContent = text; message.className = 'message' + (type ? ' message-' + type : ''); message.hidden = false; }
    function load() {
        var from = document.getElementById('report-from').value;
        var to = document.getElementById('report-to').value;
        results.innerHTML = '<tr><td colspan="7" class="empty-state">Loading report...</td></tr>';
        fetch('/CQMS/api/admin/metrics.php?from=' + encodeURIComponent(from) + '&to=' + encodeURIComponent(to), { headers: { Accept: 'application/json' } })
            .then(function (response) { return response.json().then(function (body) { if (!response.ok || !body.success) throw new Error(body.message || 'Report could not be loaded.'); return body.data; }); })
            .then(function (data) {
                if (!data.daily.length) {
                    results.innerHTML = '<tr><td colspan="7" class="empty-state">No operational records found for this period.</td></tr>';
                    return;
                }
                results.innerHTML = data.daily.map(function (row) {
                    return '<tr><td>' + esc(row.report_date) + '</td><td>' + row.appointment_total + '</td><td>' + row.completed_appointments + '</td><td>' + row.cancelled_appointments + '</td><td>' + row.queue_total + '</td><td>' + row.completed_queue + '</td><td>' + row.skipped_queue + '</td></tr>';
                }).join('');
                message.hidden = true;
            })
            .catch(function (error) { show(error.message, 'error'); results.innerHTML = '<tr><td colspan="7" class="empty-state">Report could not be loaded.</td></tr>'; });
    }
    form.addEventListener('submit', function (event) { event.preventDefault(); load(); });
})();
