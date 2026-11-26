(function () {
    'use strict';

    var message = document.getElementById('patient-queue-message');
    var details = document.getElementById('patient-queue-details');
    var updated = document.getElementById('patient-queue-updated');
    var emptyMessage = "No active queue ticket today. Your position will appear here after clinic check-in.";
    var statusLabels = {
        waiting: 'Waiting',
        called: 'Your turn',
        in_consultation: 'Consultation in progress'
    };

    function updateQueueStatus() {
        fetch('/CQMS/api/patient/queue-status.php', {
            headers: { Accept: 'application/json' },
            cache: 'no-store'
        }).then(function (response) {
            return response.json().then(function (body) {
                if (!response.ok || !body.success) {
                    throw new Error(body.message || 'Unable to load your queue status.');
                }
                return body.data.queue;
            });
        }).then(function (queue) {
            if (!queue) {
                details.hidden = true;
                message.textContent = emptyMessage;
            } else {
                var status = statusLabels[queue.status] ? queue.status : 'waiting';
                var calling = queue.now_calling || [];

                document.getElementById('patient-queue-ticket').textContent = '#' + queue.ticket_number;
                document.getElementById('patient-queue-status').textContent = statusLabels[status];
                document.getElementById('patient-queue-ahead').textContent = queue.people_ahead;
                document.getElementById('patient-queue-now-calling').textContent = calling.length
                    ? 'Now calling: ' + calling.map(function (number) { return '#' + number; }).join(', ')
                    : 'No ticket is being called right now.';
                document.getElementById('patient-queue-assignment').textContent =
                    queue.clinic_name + ' · Dr. ' + queue.doctor_name;
                details.hidden = false;
                message.textContent = 'Your queue status is up to date.';
            }

            updated.textContent = 'Last updated ' + new Date().toLocaleTimeString() + ' · Refreshes every 10 seconds.';
        }).catch(function (error) {
            console.error('Patient queue status request failed:', error);
            message.textContent = 'Unable to refresh your queue status. Retrying shortly.';
            updated.textContent = 'The last successful status is shown, if available.';
        });
    }

    updateQueueStatus();
    window.setInterval(updateQueueStatus, 10000);
})();
