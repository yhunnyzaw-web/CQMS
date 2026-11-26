(function () {
    'use strict';

    var apiUrl = '/CQMS/api/patients/';
    var token = window.CQAMS_CSRF_TOKEN || '';
    var searchForm = document.getElementById('patient-search-form');
    var searchInput = document.getElementById('patient-search');
    var results = document.getElementById('patient-results');
    var count = document.getElementById('patient-count');
    var message = document.getElementById('patient-message');
    var formMessage = document.getElementById('form-message');
    var form = document.getElementById('patient-form');
    var formDialog = document.getElementById('patient-dialog');
    var detailsDialog = document.getElementById('patient-details-dialog');
    var currentPatient = null;

    function showMessage(element, text, type) {
        element.textContent = text;
        element.className = 'message' + (type ? ' message-' + type : '');
        element.hidden = false;
    }

    function clearMessage(element) {
        element.hidden = true;
        element.textContent = '';
    }

    function escapeHtml(value) {
        return String(value === null || value === undefined ? '' : value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    function request(url, options) {
        options = options || {};
        options.headers = Object.assign({
            Accept: 'application/json',
            'Content-Type': 'application/json'
        }, options.headers || {});
        if (options.method && options.method !== 'GET') {
            options.headers['X-CSRF-Token'] = token;
        }

        return fetch(url, options).then(function (response) {
            return response.json().then(function (body) {
                if (!response.ok || body.success !== true) {
                    var error = new Error(body.message || 'The request could not be completed.');
                    error.body = body;
                    throw error;
                }
                return body.data || {};
            });
        });
    }

    function renderPatients(patientList) {
        count.textContent = patientList.length + (patientList.length === 1 ? ' record' : ' records');
        if (patientList.length === 0) {
            results.innerHTML = '<tr><td colspan="6" class="empty-state">No matching patients found.</td></tr>';
            return;
        }

        results.innerHTML = patientList.map(function (patient) {
            return '<tr>' +
                '<td><strong>' + escapeHtml(patient.registration_number) + '</strong></td>' +
                '<td>' + escapeHtml(patient.first_name + ' ' + patient.last_name) + '</td>' +
                '<td>' + escapeHtml(patient.date_of_birth || 'Not provided') + '</td>' +
                '<td>' + escapeHtml(patient.phone || 'Not provided') + '</td>' +
                '<td>' + escapeHtml(patient.created_at) + '</td>' +
                '<td><button class="button button-small" type="button" data-patient-id="' + escapeHtml(patient.patient_id) + '">View</button></td>' +
                '</tr>';
        }).join('');
    }

    function searchPatients() {
        clearMessage(message);
        results.innerHTML = '<tr><td colspan="6" class="empty-state">Loading patient records...</td></tr>';
        request(apiUrl + '?q=' + encodeURIComponent(searchInput.value.trim()))
            .then(function (data) {
                renderPatients(data.patients);
            })
            .catch(function (error) {
                showMessage(message, error.message, 'error');
                results.innerHTML = '<tr><td colspan="6" class="empty-state">Patient records could not be loaded.</td></tr>';
            });
    }

    function setFormValue(id, value) {
        document.getElementById(id).value = value || '';
    }

    function openCreateForm() {
        currentPatient = null;
        form.reset();
        document.getElementById('patient-dialog-title').textContent = 'Register patient';
        clearMessage(formMessage);
        formDialog.showModal();
    }

    function openEditForm(patient) {
        currentPatient = patient;
        setFormValue('patient-id', patient.patient_id);
        setFormValue('first-name', patient.first_name);
        setFormValue('last-name', patient.last_name);
        setFormValue('date-of-birth', patient.date_of_birth);
        setFormValue('sex', patient.sex);
        setFormValue('phone', patient.phone);
        setFormValue('email', patient.email);
        setFormValue('national-id', patient.national_id);
        setFormValue('address', patient.address);
        setFormValue('emergency-contact-name', patient.emergency_contact_name);
        setFormValue('emergency-contact-phone', patient.emergency_contact_phone);
        document.getElementById('patient-dialog-title').textContent = 'Edit patient';
        clearMessage(formMessage);
        formDialog.showModal();
    }

    function renderDetails(data) {
        var patient = data.patient;
        currentPatient = patient;
        document.getElementById('details-name').textContent = patient.first_name + ' ' + patient.last_name;
        document.getElementById('patient-details').innerHTML = [
            ['Reference', patient.registration_number],
            ['Date of birth', patient.date_of_birth || 'Not provided'],
            ['Gender', patient.sex],
            ['Phone', patient.phone || 'Not provided'],
            ['Email', patient.email || 'Not provided'],
            ['National ID', patient.national_id || 'Not provided'],
            ['Address', patient.address || 'Not provided'],
            ['Emergency contact', patient.emergency_contact_name || 'Not provided']
        ].map(function (item) {
            return '<div><dt>' + escapeHtml(item[0]) + '</dt><dd>' + escapeHtml(item[1]) + '</dd></div>';
        }).join('');

        var history = document.getElementById('appointment-history');
        if (!data.appointments.length) {
            history.innerHTML = '<tr><td colspan="4" class="empty-state">No appointment history.</td></tr>';
        } else {
            history.innerHTML = data.appointments.map(function (appointment) {
                return '<tr><td>' + escapeHtml(appointment.appointment_date + ' ' + appointment.start_time) +
                    '</td><td>' + escapeHtml(appointment.doctor_name) +
                    '</td><td>' + escapeHtml(appointment.status) +
                    '</td><td>' + escapeHtml(appointment.reason || 'Not provided') + '</td></tr>';
            }).join('');
        }
        detailsDialog.showModal();
    }

    searchForm.addEventListener('submit', function (event) {
        event.preventDefault();
        searchPatients();
    });

    document.getElementById('open-patient-form').addEventListener('click', openCreateForm);
    document.getElementById('close-patient-form').addEventListener('click', function () { formDialog.close(); });
    document.getElementById('cancel-patient-form').addEventListener('click', function () { formDialog.close(); });
    document.getElementById('close-patient-details').addEventListener('click', function () { detailsDialog.close(); });
    document.getElementById('edit-patient').addEventListener('click', function () {
        detailsDialog.close();
        openEditForm(currentPatient);
    });

    results.addEventListener('click', function (event) {
        var button = event.target.closest('[data-patient-id]');
        if (!button) {
            return;
        }
        request('/CQMS/api/patients/show.php?patient_id=' + encodeURIComponent(button.dataset.patientId))
            .then(renderDetails)
            .catch(function (error) { showMessage(message, error.message, 'error'); });
    });

    form.addEventListener('submit', function (event) {
        event.preventDefault();
        clearMessage(formMessage);
        var formData = new FormData(form);
        var payload = {};
        formData.forEach(function (value, key) { payload[key] = value; });
        delete payload.patient_id;
        var isEdit = currentPatient !== null;
        var url = isEdit
            ? '/CQMS/api/patients/show.php?patient_id=' + encodeURIComponent(currentPatient.patient_id)
            : apiUrl;

        request(url, {
            method: isEdit ? 'PUT' : 'POST',
            body: JSON.stringify(payload)
        }).then(function (data) {
            formDialog.close();
            showMessage(message, isEdit ? 'Patient record updated.' : 'Patient registered as ' + data.patient.registration_number + '.', 'success');
            searchPatients();
        }).catch(function (error) {
            var duplicate = error.body && error.body.errors && error.body.errors.existing_patient;
            var text = duplicate
                ? error.message + ' Existing reference: ' + duplicate.registration_number + '.'
                : error.message;
            showMessage(formMessage, text, 'error');
        });
    });

    searchPatients();
})();
