
async function loadLOV(type, selectId, placeholder) 
{
    try 
    {
        var response = await fetch('/api/get-lov?type=' + type);

        var result =  await response.json();

        var select = document.getElementById(selectId);

        select.innerHTML =  '<option value="" disabled selected>' + placeholder + '</option>';

        if (result.success && result.list.length > 0) 
        {
            result.list.forEach(function(row) {
                var opt = document.createElement('option');
                opt.value = row[0];
                opt.innerText = row[1];

                select.appendChild(opt);
            });
        }
    } 
    catch (err) 
    {
        console.error(err);
    }
}


async function fetchNextId() 
{
    try 
    {
        var response =  await fetch('/api/get-next-id');
        var result = await response.json();
        if (result.success) 
        {
            document.getElementById('patient_id').value = result.next_id;
        }
    } 
    catch (err) 
    {
        console.error(err);
    }
}



function updateNextBtnState() 
{
    var isNew = document.getElementById('new_btn').classList.contains('active');
    document.getElementById('next_btn').disabled =  isNew;
}

function setToggleActive(mode) 
{
    var findBtn = document.getElementById('find_btn');
    var newBtn = document.getElementById('new_btn');
    if (mode === 'Find') 
        {

        findBtn.classList.add('active');
        newBtn.classList.remove('active');
    } 
    else {
        newBtn.classList.add('active');
        findBtn.classList.remove('active');
    }
    updateNextBtnState();
}

function setFormMsg(text, color, delayMs) 
{
    var msgBox = document.getElementById('form_msg');
    if (!msgBox) 
        return;

    msgBox.innerText = text;
    msgBox.style.color = color || 'green';

    if (window.msgTimeout) 
        clearTimeout(window.msgTimeout);

    if (delayMs) 
    {
        window.msgTimeout = setTimeout(function() {
            var submitBtn = document.querySelector('button[type="submit"]');
            var defaultText = (submitBtn && submitBtn.innerText === 'Update')
                ? 'Patient loaded. Edit and click Update.'
                : 'Form cleared. Ready to add a new patient.';
            msgBox.innerText = defaultText;

            msgBox.style.color = 'green';
        }, delayMs);
    }
}

function markFieldError(field) 
{
    field.style.borderColor = '#ef4444';
    field.style.boxShadow = '0 0 0 3px rgba(239, 68, 68, 0.2)';
    field.addEventListener('input', function clear() {
        field.style.borderColor = '';
        field.style.boxShadow = '';

        field.removeEventListener('input', clear);
    });
    field.addEventListener('change', function clearChange() {
        field.style.borderColor = '';
        field.style.boxShadow = '';
        field.removeEventListener('change', clearChange);
    });
}

loadLOV('GENDER', 'gender', 'Select');
loadLOV('BLOOD_GROUP', 'blood_group', 'Select');
fetchNextId();
updateNextBtnState();
document.getElementById('prev_btn').disabled = false;

function showModal(message) 
{
    document.getElementById('modal_text').innerText = message;
    document.getElementById('custom_modal').showModal();
}

document.getElementById('modal_close_btn').addEventListener('click', function() {
    document.getElementById('custom_modal').close();
});

document.querySelectorAll('.info-icon').forEach(function(icon) 
{
    icon.addEventListener('click', function(e) {
        e.stopPropagation();
        var helpText = this.getAttribute('data-help');

        if (helpText) 
            showModal(helpText);
    });
});

document.getElementById('uhid').addEventListener('keydown', function(e) 
{
    if (e.key === 'Enter') 
        {
        e.preventDefault();
        document.getElementById('find_btn').click();
    }
});

var cachedPatients = [];

async function loadPatientsCache() 
{
    try {
        var response = await fetch('/api/list-patients');
        var result = await response.json();
        if (result.success) cachedPatients = result.list;
    } 
    catch (err) {}
}

document.getElementById('uhid').addEventListener('focus', function() 
{
    var isFindMode = document.getElementById('find_btn').classList.contains('active');
    if (isFindMode && !this.readOnly) loadPatientsCache();
});

document.getElementById('uhid').addEventListener('input', function() 
{
    if (this.readOnly) return;
    var isFindMode = document.getElementById('find_btn').classList.contains('active');
    if (!isFindMode) return;

    var val = this.value.toLowerCase().trim();
    var box = document.getElementById('uhid_suggestions');

    if (val === '') 
    {
        box.style.display = 'none';
        return;
    }

    var matches = cachedPatients.filter(function(p) {
        return p[0] && p[0].toLowerCase().startsWith(val);
    });

    if (matches.length === 0)
         {
        box.style.display = 'none';
        return;
    }

    box.innerHTML = '';

    var table = document.createElement('table');
    table.className = 'suggestion-table';

    var thead = document.createElement('thead');
    thead.innerHTML = '<tr><th>UHID</th><th>Patient Name</th><th>Mobile</th></tr>';
    table.appendChild(thead);

    var tbody = document.createElement('tbody');
    matches.slice(0, 30).forEach(function(p) {
        var tr = document.createElement('tr');
        var fullName = p[1] + (p[2] ? ' ' + p[2] : '');
        var mobile = p[3] || '';
        tr.innerHTML = '<td>' + p[0] + '</td><td>' + fullName + '</td><td>' + mobile + '</td>';
        tr.addEventListener('click', function() {
            document.getElementById('uhid').value = p[0];
            box.style.display = 'none';
            document.getElementById('find_btn').click();
        });
        tbody.appendChild(tr);
    });

    table.appendChild(tbody);
    box.appendChild(table);
    box.style.display = 'block';
});

document.addEventListener('click', function(e) {
    var box = document.getElementById('uhid_suggestions');
    if (e.target.id !== 'uhid' && box) {
        box.style.display = 'none';
    }
});

var pendingNavAction = null;

document.getElementById('unsaved_save_btn').addEventListener('click', async function() {
    var saved = await submitForm();
    document.getElementById('unsaved_modal').close();
    if (saved && pendingNavAction) {
        await pendingNavAction();
    }
    pendingNavAction = null;
});


document.getElementById('unsaved_discard_btn').addEventListener('click', async function() {
    document.getElementById('unsaved_modal').close();
    if (pendingNavAction) {
        await pendingNavAction();
        pendingNavAction = null;
    }
});


document.getElementById('unsaved_cancel_btn').addEventListener('click', function() {
    document.getElementById('unsaved_modal').close();

    pendingNavAction = null;
});

function isUpdateMode() 
{
    var submitBtn = document.querySelector('button[type="submit"]');
    return submitBtn && submitBtn.innerText === 'Update';
}

function hasUnsavedChanges() {
    if (isUpdateMode()) return hasFormChanged();
    return (

        document.getElementById('first_name').value.trim() !== '' ||
        document.getElementById('last_name').value.trim() !== '' ||
        document.getElementById('gender').value.trim() !== '' ||
        document.getElementById('dob').value.trim() !== '' ||
        document.getElementById('mobile_no').value.trim() !== '' ||
        document.getElementById('email').value.trim() !== '' ||
        document.getElementById('blood_group').value.trim() !== ''
    );
}



function clearValidationErrors() {
    var fields = ['uhid', 'first_name', 'last_name', 'gender', 'dob', 'mobile_no', 'email', 'blood_group'];
    fields.forEach(function(id) 
    {
        var el = document.getElementById(id);
        if (el) {
            el.style.borderColor = '';
            el.style.boxShadow = '';
        }
    });
}

function showUnsavedDialog(action) {
    pendingNavAction = action;
    document.getElementById('unsaved_modal').showModal();
}

function switchToSearchMode() {
    clearValidationErrors();
    var uhidField = document.getElementById('uhid');
    setToggleActive('Find');
    uhidField.readOnly = false;
    uhidField.removeAttribute('readonly');
    uhidField.value = '';


    uhidField.focus();
    setFormMsg('', 'green');
}

async function performSearch(uhidVal) {
    var uhidField = document.getElementById('uhid');

    var submitBtn = document.querySelector('button[type="submit"]');

    try {
        var response = await fetch('/api/get-patient?uhid=' + uhidVal);
        if (!response.ok) throw new Error('Server error');
        var result = await response.json();

        if (result.found) 
        {

            await fillForm(result.patient);
            setFormMsg('', 'green');


        } 
        else 
        {
            setFormMsg('No patient found with that UHID.', 'red', 2500);
            document.getElementById('patient_form').reset();
            clearValidationErrors();
            uhidField.value = uhidVal;

            uhidField.readOnly = false;
            uhidField.removeAttribute('readonly');
            submitBtn.innerText = 'Save';
            updateNextBtnState();
            setToggleActive('New');
            document.getElementById('prev_btn').disabled = false;
            await fetchNextId();
        }
    } catch (err) 
    {
        setFormMsg('Something went wrong. Please check your connection and try again.', 'red', 2500);
        console.error(err);
        setToggleActive('New');
    }
}

document.getElementById('find_btn').addEventListener('click', async function() {
    var uhidField = document.getElementById('uhid');
    var isNewActive = document.getElementById('new_btn').classList.contains('active');

    if (isNewActive) {
        var uhidVal = uhidField.value.trim();
        if (uhidVal !== '') {
            if (hasUnsavedChanges()) {
                showUnsavedDialog(async function() { await performSearch(uhidVal); });
            } else {
                await performSearch(uhidVal);
            }

        } 
        
        else 
            {
            if (hasUnsavedChanges()) 
            {
                showUnsavedDialog(switchToSearchMode);
            } 
            else {
                switchToSearchMode();
            }
        }
        return;
    }

    if (uhidField.readOnly) {
        if (hasUnsavedChanges()) 
        {
            showUnsavedDialog(switchToSearchMode);
        } 
        else 
            {
            switchToSearchMode();
        }
        return;
    }

    var uhidVal = uhidField.value.trim();
    if (uhidVal === '') {
        setFormMsg('Please enter a UHID to search!', 'red', 2500);
        return;
    }

    if (hasUnsavedChanges()) {
        showUnsavedDialog(async function() { await performSearch(uhidVal); });
    } else {
        await performSearch(uhidVal);
    }
});

function doNew() {
    document.getElementById('patient_form').reset();
    clearValidationErrors();
    var uhidEl = document.getElementById('uhid');
    uhidEl.readOnly = false;
    uhidEl.removeAttribute('readonly');
    var box = document.getElementById('uhid_suggestions');
    if (box) box.style.display = 'none';
    var submitBtn = document.querySelector('button[type="submit"]');
    submitBtn.innerText = 'Save';
    fetchNextId();
    updateNextBtnState();
    setToggleActive('New');
    document.getElementById('prev_btn').disabled = false;
    setFormMsg('Form cleared. Ready to add a new patient.', 'green');
    document.getElementById('uhid').focus();
}

document.getElementById('new_btn').addEventListener('click', function() {
    if (hasUnsavedChanges()) {
        showUnsavedDialog(doNew);
    } else {
        doNew();
    }
});

var originalValues = {};

function saveOriginalValues() {
    originalValues = {
        first_name:  document.getElementById('first_name').value,
        last_name:   document.getElementById('last_name').value,
        gender:      document.getElementById('gender').value,
        dob:         document.getElementById('dob').value,
        mobile_no:   document.getElementById('mobile_no').value,
        email:       document.getElementById('email').value,
        blood_group: document.getElementById('blood_group').value
    };
}

function hasFormChanged() {
    return (
        document.getElementById('first_name').value  !== originalValues.first_name  ||
        document.getElementById('last_name').value   !== originalValues.last_name   ||
        document.getElementById('gender').value      !== originalValues.gender      ||
        document.getElementById('dob').value         !== originalValues.dob         ||
        document.getElementById('mobile_no').value   !== originalValues.mobile_no   ||
        document.getElementById('email').value       !== originalValues.email       ||
        document.getElementById('blood_group').value !== originalValues.blood_group
    );
}

async function fillForm(patient) {
    clearValidationErrors();
    document.getElementById('patient_id').value  = patient.patient_id  || '';
    document.getElementById('uhid').value        = patient.uhid        || '';
    document.getElementById('first_name').value  = patient.first_name  || '';

    document.getElementById('last_name').value   = patient.last_name   || '';
    document.getElementById('gender').value      = patient.gender      || '';
    document.getElementById('dob').value         = patient.dob         || '';
    document.getElementById('mobile_no').value   = patient.mobile_no   || '';
    document.getElementById('email').value       = patient.email       || '';
    document.getElementById('blood_group').value = patient.blood_group || '';

    document.querySelector('button[type="submit"]').innerText = 'Update';
    var uhidEl = document.getElementById('uhid');
    uhidEl.readOnly = true;
    uhidEl.setAttribute('readonly', 'readonly');
    var box = document.getElementById('uhid_suggestions');
    if (box) box.style.display = 'none';
    saveOriginalValues();
    updateNextBtnState();
    setToggleActive('Find');

    try 
    {
        var response = await fetch('/api/prev-patient?current_id=' + patient.patient_id);
        var result = await response.json();
        document.getElementById('prev_btn').disabled = !result.found;
    } catch (err) {
        document.getElementById('prev_btn').disabled = false;
    }
}

document.getElementById('next_btn').addEventListener('click', async function() {
    if (document.getElementById('new_btn').classList.contains('active')) {
        setFormMsg('You are already on the new form mode.', 'red', 2500);
        return;
    }
    if (hasUnsavedChanges()) {
        showUnsavedDialog(doNext);
    } else {
        await doNext();
    }
});

document.getElementById('prev_btn').addEventListener('click', async function() {
    if (hasUnsavedChanges()) {
        showUnsavedDialog(doPrev);
    } else {
        await doPrev();
    }
});

function resetToNewMode() {
    document.getElementById('patient_form').reset();
    clearValidationErrors();
    var submitBtn = document.querySelector('button[type="submit"]');
    submitBtn.innerText = 'Save';
    var uhidEl = document.getElementById('uhid');
    uhidEl.readOnly = false;
    uhidEl.removeAttribute('readonly');
    setToggleActive('New');
    document.getElementById('prev_btn').disabled = false;
    setFormMsg('Form cleared. Ready to add a new patient.', 'green');
    document.getElementById('uhid').focus();
}

async function doNext() {
    var isNew = document.getElementById('new_btn').classList.contains('active');
    var submitBtn = document.querySelector('button[type="submit"]');

    if (!isNew && submitBtn.innerText === 'Save') {
        await fetchNextId();
        resetToNewMode();
        return;
    }

    var currentId = document.getElementById('patient_id').value;
    try {
        var response = await fetch('/api/next-patient?current_id=' + currentId);
        if (!response.ok) throw new Error('Server error');
        var result = await response.json();

        if (result.found) {
            await fillForm(result.patient);
            setFormMsg('Loaded next patient details.', 'green');
        } else {
            await fetchNextId();
            resetToNewMode();
        }
    } catch (err) {
        setFormMsg('Something went wrong. Please check your connection and try again.', 'red', 2500);
        console.error(err);
    }
}

async function doPrev() {
    var currentId = document.getElementById('patient_id').value;
    if (!currentId || currentId.trim() === '') currentId = '999999';

    try {
        var response = await fetch('/api/prev-patient?current_id=' + currentId);
        if (!response.ok) throw new Error('Server error');
        var result = await response.json();

        if (result.found) {
            await fillForm(result.patient);
            setFormMsg('Loaded previous patient details.', 'green');
        } else {
            setFormMsg('You are already on the first patient.', 'red', 2500);
        }
    } catch (err) {
        setFormMsg('Something went wrong. Please check your connection and try again.', 'red', 2500);
        console.error(err);
    }
}

document.getElementById('exit_btn').addEventListener('click', function() {});

async function submitForm() {
    var uhidField      = document.getElementById('uhid');
    var firstNameField = document.getElementById('first_name');
    var lastNameField  = document.getElementById('last_name');
    var genderField    = document.getElementById('gender');
    var dobField       = document.getElementById('dob');
    var mobileNoField  = document.getElementById('mobile_no');
    var emailField     = document.getElementById('email');
    var submitBtn      = document.querySelector('button[type="submit"]');

    var requiredFields = [uhidField, firstNameField, lastNameField, genderField, dobField, mobileNoField];
    var emptyFields = [];

    requiredFields.forEach(function(field) {
        if (!field.value || field.value.trim() === '') {
            emptyFields.push(field);
            markFieldError(field);
        }
    });

    if (emptyFields.length > 0) {
        setFormMsg('Please fill in all required fields.', 'red', 2500);
        emptyFields[0].focus();
        return false;
    }

    var firstNameVal = firstNameField.value.trim();
    var nameRegex = /\d/;
    if (nameRegex.test(firstNameVal)) {
        markFieldError(firstNameField);
        setFormMsg('Names cannot contain numbers.', 'red', 2500);
        firstNameField.focus();
        return false;
    }

    var lastNameVal = lastNameField.value.trim();
    if (nameRegex.test(lastNameVal)) {
        markFieldError(lastNameField);
        setFormMsg('Names cannot contain numbers.', 'red', 2500);
        lastNameField.focus();
        return false;
    }

    var emailVal = emailField.value.trim();
    if (emailVal !== '') {
        var emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(emailVal)) {
            markFieldError(emailField);
            setFormMsg('Please enter a valid email address.', 'red', 2500);
            emailField.focus();
            return false;
        }
    }

    var mobileVal = mobileNoField.value.trim();
    if (!/^[0-9]{10}$/.test(mobileVal)) {
        markFieldError(mobileNoField);
        setFormMsg('Please enter a 10-digit mobile number.', 'red', 2500);
        mobileNoField.focus();
        return false;
    }

    var isUpdate = (submitBtn.innerText === 'Update');

    if (isUpdate && !hasFormChanged()) {
        setFormMsg('No changes made to update.', 'red', 2500);
        return false;
    }

    var currentUhid = uhidField.value.trim();
    var excludeUhid = isUpdate ? currentUhid : '';

    if (!isUpdate) {
        try {
            var dupRes = await fetch('/api/check-patient-duplicate?field=uhid&value=' + encodeURIComponent(currentUhid));
            var dupData = await dupRes.json();
            if (dupData.duplicate) {
                markFieldError(uhidField);
                setFormMsg('This UHID already exists. Please use a different UHID.', 'red', 3000);
                uhidField.focus();
                return false;
            }
        } catch (e) {
            console.error(e);
        }
    }

    try {
        var mobUrl = '/api/check-patient-duplicate?field=mobile_no&value=' + encodeURIComponent(mobileVal);
        if (excludeUhid) mobUrl += '&exclude_uhid=' + encodeURIComponent(excludeUhid);
        var mobRes = await fetch(mobUrl);
        if (!mobRes.ok) throw new Error('Mobile check failed');
        var mobData = await mobRes.json();
        if (mobData.duplicate) {
            markFieldError(mobileNoField);
            setFormMsg('This mobile number is already registered with another patient.', 'red', 3000);
            mobileNoField.focus();
            return false;
        }
    } catch (e) {
        console.error(e);
    }

    if (emailVal !== '') {
        try {
            var emailDupUrl = '/api/check-patient-duplicate?field=email&value=' + encodeURIComponent(emailVal);
            if (excludeUhid) emailDupUrl += '&exclude_uhid=' + encodeURIComponent(excludeUhid);
            var emailDupRes = await fetch(emailDupUrl);
            if (!emailDupRes.ok) throw new Error('Email check failed');
            var emailDupData = await emailDupRes.json();
            if (emailDupData.duplicate) {
                markFieldError(emailField);
                setFormMsg('This email is already registered with another patient.', 'red', 3000);
                emailField.focus();
                return false;
            }
        } catch (e) {
            console.error(e);
        }
    }

    setFormMsg('Saving...', 'black');

    var url = isUpdate ? '/api/update-patient' : '/api/save-patient';
    var uhid        = currentUhid;
    var first_name  = firstNameVal;
    var last_name   = lastNameVal;
    var gender      = genderField.value;
    var dob         = dobField.value;
    var mobile_no   = mobileVal;
    var email       = emailVal;
    var blood_group = document.getElementById('blood_group').value;

    try {
        var response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ uhid, first_name, last_name, gender, dob, mobile_no, email, blood_group })
        });

        if (!response.ok) throw new Error('Server error');
        var result = await response.json();

        if (result.success) {
            if (isUpdate) {
                setFormMsg('Patient details saved successfully!', 'green');
                if (result.patient_id) {
                    document.getElementById('patient_id').value = result.patient_id;
                }
                submitBtn.innerText = 'Update';
                var uhidEl = document.getElementById('uhid');
                uhidEl.readOnly = true;
                uhidEl.setAttribute('readonly', 'readonly');
                saveOriginalValues();
                setToggleActive('Find');
                try {
                    var prevResponse = await fetch('/api/prev-patient?current_id=' + document.getElementById('patient_id').value);
                    var prevResult = await prevResponse.json();
                    document.getElementById('prev_btn').disabled = !prevResult.found;
                } catch (e) 
                {
                    document.getElementById('prev_btn').disabled = false;
                }
            } 
            else 
                {
                document.getElementById('patient_form').reset();
                submitBtn.innerText = 'Save';
                var uhidEl = document.getElementById('uhid');
                uhidEl.readOnly = false;
                uhidEl.removeAttribute('readonly');
                await fetchNextId();
                setToggleActive('New');
                document.getElementById('prev_btn').disabled = false;
                setFormMsg('Patient details saved successfully!', 'green');
                document.getElementById('uhid').focus();
            }
            return true;
        } else {
            setFormMsg(result.error || 'Something went wrong while saving. Please try again.', 'red', 2500);
            return false;
        }
    } catch (err) {
        setFormMsg('Something went wrong. Please check your connection and try again.', 'red', 2500);
        return false;
    }
}

document.getElementById('patient_form').addEventListener('submit', async function(e) {
    e.preventDefault();
    await submitForm();
});