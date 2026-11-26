(function () {
    'use strict';

    var metaApi = '/CQMS/api/appointments/meta.php';
    var optionsApi = '/CQMS/api/appointments/options.php';
    var bookApi = '/CQMS/api/patient/appointments.php';
    var token = window.CQAMS_CSRF_TOKEN || '';
    var preselectedClinic = window.CQAMS_PRESELECTED_CLINIC || null;

    var clinicSelect = document.getElementById('book-clinic');
    var doctorSelect = document.getElementById('book-doctor');
    var dateInput = document.getElementById('book-date');
    var timeSelect = document.getElementById('book-time');
    var reasonCategory = document.getElementById('book-reason-category');
    var reasonNotes = document.getElementById('book-reason-notes');
    var form = document.getElementById('patient-booking-form');
    var message = document.getElementById('booking-message');
    var conflictDialog = document.getElementById('conflict-dialog');
    var conflictMsgEl = document.getElementById('conflict-message');

    var branchImg = document.getElementById('branch-img');
    var branchName = document.getElementById('branch-name');
    var branchAddr = document.getElementById('branch-addr');
    var branchPhone = document.getElementById('branch-phone');

    var allClinics = [];
    var allDoctors = [];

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

    function updateBranchPreview(clinicId) {
        var clinic = allClinics.find(function (c) { return String(c.clinic_id) === String(clinicId); });
        if (clinic) {
            branchImg.src = clinic.photo_url || '/CQMS/assets/images/clinic_main.svg';
            branchName.textContent = clinic.name;
            branchAddr.textContent = clinic.address;
            branchPhone.textContent = 'Tel: ' + clinic.phone;
        }
    }

    function filterDoctorsByClinic(clinicId) {
        var filtered = clinicId
            ? allDoctors.filter(function (d) { return !d.clinic_id || String(d.clinic_id) === String(clinicId); })
            : allDoctors;

        if (!filtered.length) {
            doctorSelect.innerHTML = '<option value="">No doctors assigned to this branch yet</option>';
            return;
        }

        doctorSelect.innerHTML = '<option value="">Select a specialist doctor</option>' + filtered.map(function (d) {
            return '<option value="' + d.doctor_id + '">' + esc(d.doctor_name) + ' (' + esc(d.specialization) + ')</option>';
        }).join('');
    }

    function loadSlots() {
        var doctorId = doctorSelect.value;
        var date = dateInput.value;

        if (!doctorId || !date) {
            timeSelect.innerHTML = '<option value="">Select doctor and date first</option>';
            return;
        }

        timeSelect.innerHTML = '<option value="">Checking available slots...</option>';

        fetch(optionsApi + '?doctor_id=' + encodeURIComponent(doctorId) + '&date=' + encodeURIComponent(date), {
            headers: { Accept: 'application/json' }
        }).then(function (r) {
            return r.json().then(function (b) {
                if (!r.ok || !b.success) throw new Error(b.message || 'Unable to check availability.');
                return b.data || {};
            });
        }).then(function (data) {
            var slots = data.slots || [];
            if (!slots.length) {
                timeSelect.innerHTML = '<option value="">Doctor has no working schedule on this date</option>';
                return;
            }

            var availableCount = 0;
            var optionsHtml = '<option value="">Select an available time slot</option>' + slots.map(function (s) {
                if (s.available) availableCount++;
                return '<option value="' + s.time + '"' + (s.available ? '' : ' disabled') + '>' +
                    s.time + (s.available ? ' (Available)' : ' [Booked / Unavailable]') +
                    '</option>';
            }).join('');

            if (availableCount === 0) {
                timeSelect.innerHTML = '<option value="">All slots fully booked on this date. Please choose another date.</option>';
            } else {
                timeSelect.innerHTML = optionsHtml;
            }
        }).catch(function (err) {
            timeSelect.innerHTML = '<option value="">' + esc(err.message) + '</option>';
        });
    }

    function init() {
        fetch(metaApi, { headers: { Accept: 'application/json' } })
            .then(function (r) { return r.json(); })
            .then(function (b) {
                if (!b.success) throw new Error(b.message || 'Failed to load clinic options.');
                allClinics = b.data.clinics || [];
                allDoctors = b.data.doctors || [];

                clinicSelect.innerHTML = '<option value="">Choose a clinic branch</option>' + allClinics.map(function (c) {
                    return '<option value="' + c.clinic_id + '">' + esc(c.name) + ' (' + esc(c.clinic_code) + ')</option>';
                }).join('');

                if (preselectedClinic) {
                    clinicSelect.value = preselectedClinic;
                    updateBranchPreview(preselectedClinic);
                    filterDoctorsByClinic(preselectedClinic);
                } else if (allClinics.length > 0) {
                    clinicSelect.value = allClinics[0].clinic_id;
                    updateBranchPreview(allClinics[0].clinic_id);
                    filterDoctorsByClinic(allClinics[0].clinic_id);
                }
            }).catch(function (err) {
                show(err.message, 'error');
            });
    }

    clinicSelect.addEventListener('change', function () {
        updateBranchPreview(this.value);
        filterDoctorsByClinic(this.value);
        loadSlots();
    });

    doctorSelect.addEventListener('change', loadSlots);
    dateInput.addEventListener('change', loadSlots);

    document.getElementById('close-conflict-dialog').addEventListener('click', function () {
        conflictDialog.close();
        loadSlots(); // Refresh slots so the patient picks an open one
    });

    form.addEventListener('submit', function (e) {
        e.preventDefault();
        message.hidden = true;

        var payload = {
            clinic_id: clinicSelect.value,
            doctor_id: doctorSelect.value,
            appointment_date: dateInput.value,
            start_time: timeSelect.value,
            reason_category: reasonCategory.value,
            reason: reasonNotes.value.trim() || reasonCategory.options[reasonCategory.selectedIndex].text
        };

        if (!payload.start_time) {
            alert('Please select an available appointment time slot.');
            timeSelect.focus();
            return;
        }

        fetch(bookApi, {
            method: 'POST',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                'X-CSRF-Token': token
            },
            body: JSON.stringify(payload)
        }).then(function (response) {
            return response.json().then(function (body) {
                if (response.status === 409 || (body.message && body.message.toLowerCase().includes('already booked'))) {
                    // Trigger lecturer-requested duplicate booking alert popup!
                    conflictMsgEl.textContent = body.message || 'This appointment slot is already booked. Please choose another time.';
                    conflictDialog.showModal();
                    return;
                }

                if (!response.ok || !body.success) {
                    throw new Error(body.message || 'Appointment booking failed.');
                }

                // Booking successful!
                show('Appointment request submitted. It will remain pending until an administrator reviews it. Redirecting to your appointments...', 'success');
                setTimeout(function () {
                    window.location.href = '/CQMS/patient/appointments.php';
                }, 1500);
            });
        }).catch(function (err) {
            show(err.message, 'error');
        });
    });

    init();
})();
