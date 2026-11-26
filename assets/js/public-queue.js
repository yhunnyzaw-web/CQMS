(function () {
    'use strict';
    var endpoint = '/CQMS/api/public/queue.php';
    var message = document.getElementById('public-queue-message');
    var currentNumber = document.getElementById('public-current-number');
    var currentDoctor = document.getElementById('public-current-doctor');
    var recentList = document.getElementById('public-recent-list');
    var waitingCount = document.getElementById('public-waiting-count');
    var updated = document.getElementById('public-queue-updated');

    function escapeHtml(value) {
        return String(value == null ? '' : value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    function loadQueue() {
        fetch(endpoint, { headers: { Accept: 'application/json' }, cache: 'no-store' })
            .then(function (response) {
                return response.json().then(function (body) {
                    if (!response.ok || body.success !== true) {
                        throw new Error(body.message || 'Queue information could not be loaded.');
                    }
                    return body.data;
                });
            })
            .then(function (data) {
                document.getElementById('public-clinic-name').textContent = data.clinic_name;
                if (data.current) {
                    currentNumber.textContent = data.current.queue_number;
                    currentDoctor.textContent = data.current.doctor_name
                        ? 'Please proceed to ' + data.current.doctor_name
                        : 'Please proceed to the consultation area';
                } else {
                    currentNumber.textContent = '--';
                    currentDoctor.textContent = 'Please wait for the next call';
                }
                waitingCount.textContent = data.waiting_count;
                recentList.innerHTML = data.recent.length
                    ? data.recent.map(function (item) {
                        return '<div class="public-recent-item"><strong>' + escapeHtml(item.queue_number) +
                            '</strong><span>' + escapeHtml(item.doctor_name || 'Consultation area') + '</span></div>';
                    }).join('')
                    : '<p class="public-empty">No recent calls.</p>';
                updated.textContent = 'Updated ' + new Date(data.updated_at).toLocaleTimeString();
                message.hidden = true;
            })
            .catch(function (error) {
                message.textContent = error.message;
                message.hidden = false;
            });
    }

    function updateClock() {
        document.getElementById('public-queue-clock').textContent = new Date().toLocaleTimeString();
    }

    loadQueue();
    updateClock();
    window.setInterval(loadQueue, 10000);
    window.setInterval(updateClock, 1000);
})();
