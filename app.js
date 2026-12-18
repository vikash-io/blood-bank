(() => {
  'use strict';

  const STORAGE_KEY = 'blood_donor_finder_records_v1';
  const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

  const SAMPLE_DONORS = [
    { id: 101, name: 'Arun',  bloodGroup: 'O+',  city: 'Coimbatore', contact: '9876543210', consent: true, available: true },
    { id: 102, name: 'Priya', bloodGroup: 'A+',  city: 'Chennai',    contact: '9876543211', consent: true, available: true },
    { id: 103, name: 'Kumar', bloodGroup: 'B+',  city: 'Coimbatore', contact: '9876543212', consent: true, available: true },
    { id: 104, name: 'Divya', bloodGroup: 'O+',  city: 'Coimbatore', contact: '9876543213', consent: true, available: true },
    { id: 105, name: 'Ravi',  bloodGroup: 'AB+', city: 'Erode',      contact: '9876543214', consent: true, available: true }
  ];

  /* --- Storage Helpers --- */

  function loadDonors() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      const seeded = SAMPLE_DONORS.map((d) => ({ ...d }));
      saveDonors(seeded);
      return seeded;
    }
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveDonors(donors) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(donors));
  }

  function getNextDonorId(donors) {
    let maxId = 100;
    for (const d of donors) {
      if (Number(d.id) > maxId) {
        maxId = Number(d.id);
      }
    }
    return maxId + 1;
  }

  /* --- Status Banner --- */

  const statusBanner = document.getElementById('status-banner');
  let bannerTimer;

  function showStatus(message, isError = false) {
    clearTimeout(bannerTimer);
    statusBanner.textContent = message;
    statusBanner.classList.toggle('is-error', isError);
    statusBanner.hidden = false;
    bannerTimer = setTimeout(() => {
      statusBanner.hidden = true;
    }, 5000);
  }

  /* --- Accessible Form Validation Sync (:user-invalid + ARIA) --- */

  function initValidationSync() {
    const supportsUserInvalid = CSS.supports('selector(:user-invalid)');
    const dirtyState = new WeakMap();
    const flagged = new WeakSet();
    const announced = new WeakSet();

    const announcer = document.createElement('div');
    announcer.setAttribute('aria-live', 'polite');
    announcer.classList.add('visually-hidden');
    document.body.append(announcer);
    let announceTimer;
    let announcedField;

    const linkError = (el, shown) => {
      const errorId = el.dataset.error;
      if (!errorId) return;
      const ids = (el.getAttribute('aria-describedby') || '')
        .split(/\s+/)
        .filter((id) => id && id !== errorId);
      if (shown) ids.push(errorId);
      if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
      else el.removeAttribute('aria-describedby');
    };

    const spokenText = (node) => {
      const copy = node.cloneNode(true);
      copy.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
      copy.querySelectorAll('[role="img"][aria-label]').forEach((n) => {
        n.replaceWith(`${n.getAttribute('aria-label')}: `);
      });
      return copy.textContent.replace(/\s+/g, ' ').trim();
    };

    const announceError = (el) => {
      const error = el.dataset.error ? document.getElementById(el.dataset.error) : null;
      if (!error) return;
      const label = el.labels?.[0] ? `${spokenText(el.labels[0])}: ` : '';
      clearTimeout(announceTimer);
      announcer.textContent = '';
      announcedField = el;
      announceTimer = setTimeout(() => {
        announcer.textContent = label + spokenText(error);
      }, 450);
    };

    const isFieldUserInvalid = (el) => {
      if (supportsUserInvalid) {
        return el.matches(':user-invalid');
      }
      return el.classList.contains('user-invalid-fallback');
    };

    const syncAria = (el, announce = false) => {
      if (!el.matches?.('input, select, textarea')) return;
      const invalid = isFieldUserInvalid(el);
      if (invalid) {
        if (announce && !announced.has(el)) {
          announceError(el);
          announced.add(el);
        }
        el.setAttribute('aria-invalid', 'true');
        linkError(el, true);
        flagged.add(el);
      } else if (flagged.has(el) || el.getAttribute('aria-invalid') !== 'true') {
        el.setAttribute('aria-invalid', 'false');
        linkError(el, false);
        flagged.delete(el);
        announced.delete(el);
        if (announcedField === el) {
          clearTimeout(announceTimer);
          announcer.textContent = '';
        }
      }
    };

    document.querySelectorAll('input, select, textarea').forEach((el) => {
      if (el.type !== 'hidden') syncAria(el);
    });

    if (!supportsUserInvalid) {
      const updateFallback = (el) => {
        const valid = el.validity.valid;
        el.classList.toggle('user-invalid-fallback', !valid);
        el.classList.toggle('user-valid-fallback', valid);
      };
      document.addEventListener('blur', (e) => {
        if (!e.target.checkValidity) return;
        const st = dirtyState.get(e.target) || { interacted: false, blurred: false };
        st.blurred = true;
        dirtyState.set(e.target, st);
        if (st.interacted) updateFallback(e.target);
        syncAria(e.target, true);
      }, true);
      document.addEventListener('input', (e) => {
        if (!e.target.checkValidity) return;
        const st = dirtyState.get(e.target) || { interacted: false, blurred: false };
        st.interacted = true;
        dirtyState.set(e.target, st);
        if (st.blurred) updateFallback(e.target);
        if (e.target.hasAttribute('aria-invalid')) syncAria(e.target);
      });
      document.addEventListener('invalid', (e) => {
        dirtyState.set(e.target, { interacted: true, blurred: true });
        updateFallback(e.target);
        announced.add(e.target);
        syncAria(e.target);
      }, true);
    } else {
      document.addEventListener('blur', (e) => syncAria(e.target, true), true);
      document.addEventListener('input', (e) => {
        if (e.target.hasAttribute('aria-invalid')) syncAria(e.target);
      });
      document.addEventListener('invalid', (e) => {
        announced.add(e.target);
        syncAria(e.target);
      }, true);
    }

    document.addEventListener('change', (e) => syncAria(e.target, true), true);
    document.addEventListener('reset', (e) => {
      setTimeout(() => {
        [...e.target.elements].forEach((el) => {
          dirtyState.delete(el);
          el.classList.remove('user-invalid-fallback', 'user-valid-fallback');
          syncAria(el);
        });
      });
    }, true);
  }

  function validateFormAndFocusFirst(form) {
    const controls = [...form.elements].filter((el) => el.willValidate);
    let firstInvalid = null;
    for (const el of controls) {
      if (!el.checkValidity() && !firstInvalid) {
        firstInvalid = el;
      }
    }
    if (firstInvalid) {
      firstInvalid.focus();
      return false;
    }
    return true;
  }

  /* --- Tab Navigation --- */

  const navButtons = document.querySelectorAll('.nav-btn[data-tab]');
  const tabPanels = {
    search: document.getElementById('panel-search'),
    register: document.getElementById('panel-register'),
    directory: document.getElementById('panel-directory'),
    admin: document.getElementById('panel-admin')
  };

  function switchTab(tabName) {
    for (const btn of navButtons) {
      const active = btn.dataset.tab === tabName;
      btn.classList.toggle('is-active', active);
      if (active) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    }
    for (const [key, panel] of Object.entries(tabPanels)) {
      panel.hidden = key !== tabName;
    }
    if (tabName === 'directory') renderDirectory();
    if (tabName === 'admin') renderAdminDashboard();
  }

  navButtons.forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  /* --- Module 2, 3, 4: Search Donors --- */

  const searchForm = document.getElementById('search-form');
  const searchGroupEl = document.getElementById('search-blood-group');
  const searchCityEl = document.getElementById('search-city');
  const resetSearchBtn = document.getElementById('reset-search-btn');
  const resultsContainer = document.getElementById('search-results');
  const resultsCountEl = document.getElementById('results-count');

  function renderSearchResults(matches, group, city) {
    resultsContainer.replaceChildren();
    resultsCountEl.textContent = `${matches.length} ${matches.length === 1 ? 'match' : 'matches'}`;

    if (matches.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'empty-state';
      empty.textContent = `No matching consented donors found for ${group} in "${city}".`;
      resultsContainer.append(empty);
      return;
    }

    for (const donor of matches) {
      const card = document.createElement('article');
      card.className = 'donor-card';

      const top = document.createElement('div');
      top.className = 'donor-card-top';

      const pill = document.createElement('span');
      pill.className = 'blood-pill';
      pill.textContent = donor.bloodGroup;

      const status = document.createElement('span');
      status.className = `status-pill ${donor.available ? 'is-available' : 'is-unavailable'}`;
      status.textContent = donor.available ? 'Available' : 'Unavailable';

      top.append(pill, status);

      const name = document.createElement('h4');
      name.className = 'donor-name';
      name.textContent = donor.name;

      const meta = document.createElement('p');
      meta.className = 'donor-meta';
      meta.textContent = `Donor ID: ${donor.id} • City: ${donor.city}`;

      const contact = document.createElement('p');
      contact.className = 'donor-contact';
      contact.textContent = `Contact (with consent): ${donor.contact}`;

      card.append(top, name, meta, contact);
      resultsContainer.append(card);
    }
  }

  searchForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!validateFormAndFocusFirst(searchForm)) return;

    const targetGroup = searchGroupEl.value.trim().toUpperCase();
    const targetCity = searchCityEl.value.trim().toLowerCase();

    const donors = loadDonors();
    const matches = donors.filter(
      (d) =>
        d.consent === true &&
        d.bloodGroup === targetGroup &&
        d.city.trim().toLowerCase() === targetCity
    );

    renderSearchResults(matches, targetGroup, searchCityEl.value.trim());
  });

  resetSearchBtn.addEventListener('click', () => {
    searchForm.reset();
    resultsCountEl.textContent = '0 matches';
    const empty = document.createElement('p');
    empty.className = 'empty-state';
    empty.textContent = 'Enter a blood group and city above to find matching donors.';
    resultsContainer.replaceChildren(empty);
  });

  /* --- Module 1: Register Donor --- */

  const registerForm = document.getElementById('register-form');

  registerForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!validateFormAndFocusFirst(registerForm)) return;

    const formData = new FormData(registerForm);
    const name = String(formData.get('name') || '').trim();
    const bloodGroup = String(formData.get('bloodGroup') || '').trim().toUpperCase();
    const city = String(formData.get('city') || '').trim();
    const contact = String(formData.get('contact') || '').trim();
    const available = registerForm.elements.available.checked;
    const consent = registerForm.elements.consent.checked;

    if (!BLOOD_GROUPS.includes(bloodGroup)) {
      showStatus('Invalid blood group selected.', true);
      return;
    }
    if (!consent) {
      showStatus('Explicit consent is required to list a donor.', true);
      return;
    }

    const donors = loadDonors();
    const newId = getNextDonorId(donors);
    donors.push({ id: newId, name, bloodGroup, city, contact, consent, available });
    saveDonors(donors);

    registerForm.reset();
    registerForm.elements.available.checked = true;
    showStatus(`Donor "${name}" registered successfully! Assigned Donor ID: ${newId}`);
  });

  /* --- Module 4 & 5: Directory Table + Edit/Delete Dialogs --- */

  const directoryTbody = document.getElementById('directory-tbody');
  const filterGroupEl = document.getElementById('filter-group');
  const editDialog = document.getElementById('edit-dialog');
  const editForm = document.getElementById('edit-form');
  const editCancelBtn = document.getElementById('edit-cancel-btn');
  const deleteDialog = document.getElementById('delete-dialog');
  const deleteDialogDesc = document.getElementById('delete-dialog-desc');

  let pendingDeleteId = null;

  function renderDirectory() {
    const donors = loadDonors().filter((d) => d.consent === true);
    const filterVal = filterGroupEl.value;
    const visible = filterVal === 'ALL' ? donors : donors.filter((d) => d.bloodGroup === filterVal);

    directoryTbody.replaceChildren();

    if (visible.length === 0) {
      const tr = document.createElement('tr');
      const td = document.createElement('td');
      td.colSpan = 7;
      td.textContent = 'No consented donor records match the current filter.';
      tr.append(td);
      directoryTbody.append(tr);
      return;
    }

    for (const d of visible) {
      const tr = document.createElement('tr');

      const thId = document.createElement('th');
      thId.scope = 'row';
      thId.textContent = String(d.id);

      const tdName = document.createElement('td');
      tdName.textContent = d.name;

      const tdGroup = document.createElement('td');
      tdGroup.textContent = d.bloodGroup;

      const tdCity = document.createElement('td');
      tdCity.textContent = d.city;

      const tdContact = document.createElement('td');
      tdContact.textContent = d.contact;

      const tdStatus = document.createElement('td');
      const statusSpan = document.createElement('span');
      statusSpan.className = `status-pill ${d.available ? 'is-available' : 'is-unavailable'}`;
      statusSpan.textContent = d.available ? 'Available' : 'Unavailable';
      tdStatus.append(statusSpan);

      const tdActions = document.createElement('td');
      const actionsWrap = document.createElement('div');
      actionsWrap.className = 'row-actions';

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'btn btn-secondary btn-sm';
      editBtn.textContent = 'Edit';
      editBtn.addEventListener('click', () => openEditModal(d.id));

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn-danger-outline btn-sm';
      delBtn.textContent = 'Delete';
      delBtn.addEventListener('click', () => openDeleteModal(d.id, d.name));

      actionsWrap.append(editBtn, delBtn);
      tdActions.append(actionsWrap);

      tr.append(thId, tdName, tdGroup, tdCity, tdContact, tdStatus, tdActions);
      directoryTbody.append(tr);
    }
  }

  filterGroupEl.addEventListener('change', renderDirectory);

  function openEditModal(donorId) {
    const donors = loadDonors();
    const donor = donors.find((d) => d.id === donorId);
    if (!donor) return;

    editForm.reset();
    editForm.elements.id.value = String(donor.id);
    editForm.elements.name.value = donor.name;
    editForm.elements.bloodGroup.value = donor.bloodGroup;
    editForm.elements.city.value = donor.city;
    editForm.elements.contact.value = donor.contact;
    editForm.elements.available.checked = Boolean(donor.available);
    editForm.elements.consent.checked = Boolean(donor.consent);

    editDialog.showModal();
  }

  editCancelBtn.addEventListener('click', () => {
    editDialog.close('cancel');
  });

  editForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!validateFormAndFocusFirst(editForm)) return;

    const targetId = Number(editForm.elements.id.value);
    const donors = loadDonors();
    const idx = donors.findIndex((d) => d.id === targetId);
    if (idx === -1) {
      editDialog.close();
      return;
    }

    donors[idx] = {
      id: targetId,
      name: editForm.elements.name.value.trim(),
      bloodGroup: editForm.elements.bloodGroup.value,
      city: editForm.elements.city.value.trim(),
      contact: editForm.elements.contact.value.trim(),
      available: editForm.elements.available.checked,
      consent: editForm.elements.consent.checked
    };

    saveDonors(donors);
    editDialog.close('saved');
    renderDirectory();
    showStatus(`Donor ID ${targetId} updated successfully.`);
  });

  function openDeleteModal(donorId, donorName) {
    pendingDeleteId = donorId;
    deleteDialogDesc.textContent = `Are you sure you want to delete Donor ID ${donorId} (${donorName})? This action cannot be undone.`;
    deleteDialog.showModal();
  }

  deleteDialog.addEventListener('close', () => {
    const choice = deleteDialog.returnValue;
    deleteDialog.returnValue = '';

    if (choice === 'delete' && pendingDeleteId !== null) {
      const donors = loadDonors();
      const updated = donors.filter((d) => d.id !== pendingDeleteId);
      saveDonors(updated);
      renderDirectory();
      showStatus(`Donor ID ${pendingDeleteId} deleted.`);
    }
    pendingDeleteId = null;
  });

  /* --- Module 6: Admin Dashboard --- */

  const statTotalEl = document.getElementById('stat-total');
  const statConsentedEl = document.getElementById('stat-consented');
  const statAvailableEl = document.getElementById('stat-available');
  const groupBarsEl = document.getElementById('blood-group-bars');
  const loadSampleBtn = document.getElementById('load-sample-btn');
  const clearDbBtn = document.getElementById('clear-db-btn');

  function renderAdminDashboard() {
    const donors = loadDonors();
    const total = donors.length;
    const consented = donors.filter((d) => d.consent).length;
    const available = donors.filter((d) => d.available).length;

    statTotalEl.textContent = String(total);
    statConsentedEl.textContent = String(consented);
    statAvailableEl.textContent = String(available);

    const counts = Object.fromEntries(BLOOD_GROUPS.map((g) => [g, 0]));
    for (const d of donors) {
      if (Object.hasOwn(counts, d.bloodGroup)) {
        counts[d.bloodGroup] += 1;
      }
    }

    const maxCount = Math.max(1, ...Object.values(counts));
    groupBarsEl.replaceChildren();

    for (const group of BLOOD_GROUPS) {
      const count = counts[group];
      const item = document.createElement('div');
      item.className = 'group-bar-item';

      const header = document.createElement('div');
      header.className = 'group-bar-header';

      const label = document.createElement('span');
      label.textContent = group;

      const val = document.createElement('span');
      val.textContent = String(count);

      header.append(label, val);

      const track = document.createElement('div');
      track.className = 'bar-track';

      const fill = document.createElement('div');
      fill.className = 'bar-fill';
      fill.style.width = `${Math.round((count / maxCount) * 100)}%`;

      track.append(fill);
      item.append(header, track);
      groupBarsEl.append(item);
    }
  }

  loadSampleBtn.addEventListener('click', () => {
    const seeded = SAMPLE_DONORS.map((d) => ({ ...d }));
    saveDonors(seeded);
    renderAdminDashboard();
    showStatus('Loaded 5 fictional sample donor records (IDs 101–105).');
  });

  clearDbBtn.addEventListener('click', () => {
    saveDonors([]);
    renderAdminDashboard();
    showStatus('All donor records cleared.');
  });

  /* --- Initialize --- */
  initValidationSync();
  loadDonors();
})();
