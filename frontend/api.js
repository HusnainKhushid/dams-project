// API integration for DAMS - Fully functional CRUD
let apiHost = '/api';

async function apiCall(endpoint, method = 'GET', body = null) {
  const headers = {};
  if (authToken) headers['Authorization'] = `Bearer ${authToken}`;
  
  let options = { method, headers };
  
  if (body) {
    if (body instanceof FormData) {
      options.body = body;
    } else {
      headers['Content-Type'] = 'application/json';
      options.body = JSON.stringify(body);
    }
  }
  
  const res = await fetch(`${apiHost}${endpoint}`, options);
  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error || 'API Error');
  }
  return res.json();
}

// Intercept Login
const origLogin = completeLogin;
completeLogin = function(role, name, pharmacy) {
  origLogin(role, name, pharmacy);
  loadDashboardData();
  setupEventListeners();
};

async function loadDashboardData() {
  cleanupMockData();
  try {
    if (currentUser.role === 'admin') {
      await loadAdminUsers();
      await loadAdminDrugs();
    } else if (currentUser.role === 'hp') {
      await loadHpPatients();
      await loadHpPrescriptions();
      await loadHpTransfers();
      await loadHpDispenses();
    } else if (currentUser.role === 'cp') {
      await loadCpPrescriptions();
      await loadCpCustomers();
      await loadCpTransfers();
      await loadCpDispenses();
    }
  } catch(e) {
    console.error(e);
    showToast('Failed to load data', 'error');
  }
}

function cleanupMockData() {
  // Remove all static tr elements that are siblings to our dynamic tbodys
  document.querySelectorAll('tbody[id]').forEach(tbody => {
    const table = tbody.parentElement;
    Array.from(table.children).forEach(child => {
      if(child.tagName === 'TR' || (child.tagName === 'TBODY' && !child.id)) {
        child.remove();
      }
    });
  });
  
  // Clear mock prescription cards
  const hpRx = document.getElementById('hp-rx-container');
  if(hpRx) Array.from(hpRx.parentElement.children).forEach(c => {
    if(c.classList.contains('rx-card') || c.tagName === 'DIV' && c.innerHTML.includes('rx-card')) c.remove();
  });
  
  const cpRx = document.getElementById('cp-rx-container');
  if(cpRx) Array.from(cpRx.parentElement.children).forEach(c => {
    if(c.classList.contains('rx-card')) c.remove();
  });
}

function setupEventListeners() {
  // Add Drug Modal
  const addDrugBtn = document.querySelector('#modal-add-drug .btn-primary');
  if(addDrugBtn) addDrugBtn.onclick = async () => {
    const inputs = document.querySelectorAll('#modal-add-drug .form-input, #modal-add-drug .form-select');
    const data = {
      name: inputs[0].value, generic: inputs[1].value, category: inputs[2].value,
      form: inputs[3].value, hpStock: inputs[4].value, price: inputs[5].value,
      minStock: inputs[6].value, expiry: inputs[7].value
    };
    try {
      await apiCall('/drugs', 'POST', data);
      showToast('Drug added successfully', 'success');
      closeModal('modal-add-drug');
      if (currentUser.role === 'admin') loadAdminDrugs();
    } catch(e) { showToast(e.message, 'error'); }
  };

  // Add Patient Modal
  const addPatBtn = document.querySelector('#modal-add-patient .btn-primary');
  if(addPatBtn) addPatBtn.onclick = async () => {
    const inputs = document.querySelectorAll('#modal-add-patient .form-input, #modal-add-patient .form-select');
    const data = {
      name: inputs[0].value, cnic: inputs[1].value, age: inputs[2].value,
      bloodGroup: inputs[3].value, contact: inputs[4].value, diagnosis: inputs[5].value
    };
    try {
      await apiCall('/patients', 'POST', data);
      showToast('Patient added', 'success');
      closeModal('modal-add-patient');
      if (currentUser.role === 'hp') loadHpPatients();
      if (currentUser.role === 'cp') loadCpCustomers();
    } catch(e) { showToast(e.message, 'error'); }
  };

  // Add CP Prescription Modal
  const addCpRxBtn = document.querySelector('#modal-dispense-rx .btn-primary-g');
  if(addCpRxBtn) addCpRxBtn.onclick = async () => {
    const name = document.getElementById('rx-customer-name').value;
    const cnic = document.getElementById('rx-cnic').value;
    const fileInput = document.getElementById('rx-img-input');
    
    if(!name || !cnic) return showToast('Name & CNIC required', 'warn');
    
    const formData = new FormData();
    formData.append('customerName', name);
    formData.append('cnic', cnic);
    formData.append('type', 'cp');
    if(fileInput && fileInput.files[0]) formData.append('prescriptionImage', fileInput.files[0]);

    try {
      await apiCall('/prescriptions', 'POST', formData);
      showToast('Prescription recorded', 'success');
      closeModal('modal-dispense-rx');
      loadCpPrescriptions();
    } catch(e) { showToast(e.message, 'error'); }
  };

  // Add HP Prescription Modal
  const addHpRxBtn = document.querySelector('#modal-hp-rx .btn-primary');
  if(addHpRxBtn) addHpRxBtn.onclick = async () => {
    const cnic = document.getElementById('hp-rx-cnic').value;
    const fileInput = document.getElementById('hp-img-input');
    
    if(!cnic) return showToast('CNIC required', 'warn');
    
    const formData = new FormData();
    formData.append('customerName', 'HP Patient'); // Placeholder, normally fetched
    formData.append('cnic', cnic);
    formData.append('type', 'hp');
    if(fileInput && fileInput.files[0]) formData.append('prescriptionImage', fileInput.files[0]);

    try {
      await apiCall('/prescriptions', 'POST', formData);
      showToast('Hospital Prescription recorded', 'success');
      closeModal('modal-hp-rx');
      loadHpPrescriptions();
    } catch(e) { showToast(e.message, 'error'); }
  };

  // Add User Modal (Admin)
  const addUserBtn = document.querySelector('#modal-add-user .btn-primary');
  if(addUserBtn) addUserBtn.onclick = async () => {
    const inputs = document.querySelectorAll('#modal-add-user .form-input, #modal-add-user .form-select');
    const roleMap = { 'Hospital Pharmacy': 'hp', 'Pharmacy': 'cp', 'Admin': 'admin' };
    const data = {
      fullName: inputs[0].value, role: roleMap[inputs[1].value], email: inputs[2].value, password: inputs[5].value
    };
    try {
      await apiCall('/auth/signup', 'POST', data);
      showToast('User created', 'success');
      closeModal('modal-add-user');
      loadAdminUsers();
    } catch(e) { showToast(e.message, 'error'); }
  };

  // CP Request from Hospital Modal
  const cpReqBtn = document.querySelector('#modal-req-hospital .btn-primary-g');
  if(cpReqBtn) cpReqBtn.onclick = async () => {
    const inputs = document.querySelectorAll('#modal-req-hospital .form-input, #modal-req-hospital .form-select');
    const data = { direction: 'CP → HP', targetPharmacy: inputs[0].value, drugName: inputs[1].value, quantity: inputs[2].value, urgency: inputs[3].value, reason: inputs[4].value };
    try {
      await apiCall('/transfers', 'POST', data);
      showToast('Request sent', 'success');
      closeModal('modal-req-hospital');
      loadCpTransfers();
    } catch(e) { showToast(e.message, 'error'); }
  };

  // HP Transfer Modal
  const hpTrfBtn = document.querySelector('#modal-transfer .btn-primary');
  if(hpTrfBtn) hpTrfBtn.onclick = async () => {
    const inputs = document.querySelectorAll('#modal-transfer .form-input, #modal-transfer .form-select');
    const data = { direction: 'HP → CP', targetPharmacy: inputs[0].value, drugName: inputs[1].value, quantity: inputs[2].value, urgency: inputs[3].value, reason: inputs[4].value };
    try {
      await apiCall('/transfers', 'POST', data);
      showToast('Transfer initiated', 'success');
      closeModal('modal-transfer');
      loadHpTransfers();
    } catch(e) { showToast(e.message, 'error'); }
  };
}

// --- ADMIN ---
async function loadAdminUsers() {
  const users = await apiCall('/users');
  const tbody = document.getElementById('admin-users-tbody');
  if(!tbody) return;
  tbody.innerHTML = users.map(u => `
    <tr>
      <td><strong>${u.fullName}</strong></td>
      <td>${u.email}</td>
      <td><span class="badge ${u.role === 'admin' ? 'b-admin' : (u.role === 'hp' ? 'b-hp' : 'b-cp')}">${u.role.toUpperCase()}</span></td>
      <td>${u.pharmacy || '-'}</td>
      <td class="mono">${u.licenseNo || '-'}</td>
      <td><span class="badge ${u.status === 'approved' ? 'b-active' : 'b-pending'}">${u.status}</span></td>
      <td>
        ${u.status !== 'approved' ? `<button class="btn btn-success btn-sm" onclick="window.updateUserStatus('${u.id}', 'approved')">✓</button>` : `<button class="btn btn-warning btn-sm" onclick="window.updateUserStatus('${u.id}', 'suspended')">⏸</button>`}
        <button class="btn btn-danger btn-sm" onclick="window.deleteUser('${u.id}')">🗑</button>
      </td>
    </tr>
  `).join('');
}
window.updateUserStatus = async (id, status) => {
  await apiCall(`/users/${id}/status`, 'PATCH', { status });
  loadAdminUsers();
};
window.deleteUser = async (id) => {
  if(!confirm('Delete user?')) return;
  await apiCall(`/users/${id}`, 'DELETE');
  loadAdminUsers();
};

async function loadAdminDrugs() {
  const drugs = await apiCall('/drugs');
  const tbody = document.getElementById('admin-drugs-tbody');
  if(!tbody) return;
  tbody.innerHTML = drugs.map(d => `
    <tr>
      <td><strong>💊 ${d.name}</strong><br><small class="text-muted">${d.generic}</small></td>
      <td>${d.category}</td>
      <td>${d.strength}</td>
      <td>${d.form}</td>
      <td>${d.minStock}</td>
      <td><strong>${d.hpStock}</strong></td>
      <td><strong>${d.cpStock}</strong></td>
      <td><span class="badge ${d.status === 'ok' ? 'b-active' : 'b-danger'}">${d.status}</span></td>
      <td><button class="btn btn-danger btn-sm" onclick="window.deleteDrug('${d.id}')">🗑 Delete</button></td>
    </tr>
  `).join('');
}
window.deleteDrug = async (id) => {
  if(!confirm('Delete drug?')) return;
  await apiCall(`/drugs/${id}`, 'DELETE');
  loadAdminDrugs();
};

// --- PATIENTS ---
async function loadHpPatients() {
  const patients = await apiCall('/patients');
  const tbody = document.getElementById('hp-patients-tbody');
  if(!tbody) return;
  tbody.innerHTML = patients.map(p => `
    <tr>
      <td><strong>${p.name}</strong></td>
      <td class="mono">${p.cnic}</td>
      <td>${p.age || '-'}</td>
      <td>${p.contact || '-'}</td>
      <td>${p.ward || '-'}</td>
      <td><span class="badge b-active">${p.status}</span></td>
      <td><button class="btn btn-danger btn-sm" onclick="window.deletePatient('${p.id}')">🗑</button></td>
    </tr>
  `).join('');
}
async function loadCpCustomers() {
  const patients = await apiCall('/patients');
  const tbody = document.getElementById('cp-customers-tbody');
  if(!tbody) return;
  tbody.innerHTML = patients.map(p => `
    <tr>
      <td><strong>${p.name}</strong></td>
      <td class="mono">${p.cnic}</td>
      <td>${p.age || '-'}</td>
      <td>${p.contact || '-'}</td>
      <td class="mono">Today</td>
      <td><span class="badge b-active">${p.status}</span></td>
    </tr>
  `).join('');
}
window.deletePatient = async (id) => {
  if(!confirm('Delete patient?')) return;
  await apiCall(`/patients/${id}`, 'DELETE');
  loadHpPatients();
};

// --- PRESCRIPTIONS ---
async function loadHpPrescriptions() {
  const rxs = await apiCall('/prescriptions');
  const pending = rxs.filter(r => r.status === 'pending');
  const container = document.getElementById('hp-rx-container');
  if(!container) return;
  container.innerHTML = pending.map(rx => `
    <div class="rx-card">
      <div class="rx-top"><span class="rx-id">${rx.id}</span><span class="badge b-pending">Waiting</span></div>
      <div class="rx-grid">
        <div class="rx-field"><label>Customer</label><p>${rx.customerName}</p></div>
        <div class="rx-field"><label>CNIC</label><p class="mono">${rx.cnic}</p></div>
      </div>
      ${rx.prescriptionImage ? `<img src="${apiHost.replace('/api','')}${rx.prescriptionImage}" style="max-width:200px; margin-top:10px; border-radius:8px;">` : ''}
      <div class="rx-actions">
        <button class="btn btn-success btn-sm" onclick="window.updateRxStatus('${rx.id}', 'dispensed', 'hp')">✓ Dispense</button>
        <button class="btn btn-danger btn-sm" onclick="window.updateRxStatus('${rx.id}', 'rejected', 'hp')">✕ Reject</button>
      </div>
    </div>
  `).join('') || '<p>No pending prescriptions.</p>';
}

async function loadCpPrescriptions() {
  const rxs = await apiCall('/prescriptions');
  const pending = rxs.filter(r => r.status === 'pending');
  const container = document.getElementById('cp-rx-container');
  if(!container) return;
  container.innerHTML = pending.map(rx => `
    <div class="rx-card">
      <div class="rx-top"><span class="rx-id">${rx.id}</span><span class="badge b-pending">Waiting</span></div>
      <div class="rx-grid">
        <div class="rx-field"><label>Customer Name</label><p>${rx.customerName}</p></div>
        <div class="rx-field"><label>CNIC</label><p class="mono">${rx.cnic}</p></div>
      </div>
      ${rx.prescriptionImage ? `<img src="${apiHost.replace('/api','')}${rx.prescriptionImage}" style="max-width:200px; margin-top:10px; border-radius:8px;">` : ''}
      <div class="rx-actions">
        <button class="btn btn-success btn-sm" onclick="window.updateRxStatus('${rx.id}', 'dispensed', 'cp')">✓ Dispense</button>
        <button class="btn btn-danger btn-sm" onclick="window.updateRxStatus('${rx.id}', 'rejected', 'cp')">✕ Reject</button>
      </div>
    </div>
  `).join('') || '<p>No pending prescriptions.</p>';
}

window.updateRxStatus = async (id, status, role) => {
  await apiCall(`/prescriptions/${id}/status`, 'PATCH', { status });
  showToast(`Prescription ${status}`, 'success');
  if(role === 'hp') {
    loadHpPrescriptions();
    loadHpDispenses();
  } else {
    loadCpPrescriptions();
    loadCpDispenses();
  }
};

// --- DISPENSE HISTORY ---
async function loadHpDispenses() {
  const rxs = await apiCall('/prescriptions');
  const dispensed = rxs.filter(r => r.status === 'dispensed');
  const tbody = document.getElementById('hp-dispense-tbody');
  if(!tbody) return;
  tbody.innerHTML = dispensed.map(rx => `
    <tr>
      <td class="mono">${rx.id}</td>
      <td>${rx.customerName}</td>
      <td>${rx.drugs.length > 0 ? rx.drugs[0].name : 'Various'}</td>
      <td>-</td>
      <td>-</td>
      <td class="mono">${new Date(rx.createdAt).toLocaleTimeString()}</td>
    </tr>
  `).join('');
}

async function loadCpDispenses() {
  const rxs = await apiCall('/prescriptions');
  const dispensed = rxs.filter(r => r.status === 'dispensed');
  const tbody = document.getElementById('cp-dispense-tbody');
  if(!tbody) return;
  tbody.innerHTML = dispensed.map(rx => `
    <tr>
      <td class="mono">${rx.id}</td>
      <td>${rx.customerName}</td>
      <td>${rx.drugs.length > 0 ? rx.drugs[0].name : 'Various'}</td>
      <td>-</td>
      <td>-</td>
      <td class="mono">${new Date(rx.createdAt).toLocaleTimeString()}</td>
    </tr>
  `).join('');
  
  const historyTbody = document.getElementById('cp-history-tbody');
  if(historyTbody) {
    historyTbody.innerHTML = dispensed.map(rx => `
      <tr>
        <td class="mono">${rx.id}</td>
        <td>${rx.customerName}</td>
        <td class="mono">${rx.cnic}</td>
        <td>${rx.drugs.length > 0 ? rx.drugs[0].name : 'Various'}</td>
        <td>-</td>
        <td class="mono">${new Date(rx.createdAt).toLocaleDateString()}</td>
        <td><span class="badge b-dispensed">Dispensed</span></td>
      </tr>
    `).join('');
  }
}

// --- TRANSFERS ---
async function loadHpTransfers() {
  const trfs = await apiCall('/transfers');
  const tbody = document.getElementById('hp-transfers-tbody');
  if(!tbody) return;
  tbody.innerHTML = trfs.map(t => `
    <tr>
      <td class="mono">${t.id}</td>
      <td>${t.fromPharmacy}</td>
      <td>${t.drugName}</td>
      <td>${t.quantity}</td>
      <td>${t.urgency}</td>
      <td><span class="badge ${t.status==='pending'?'b-pending':'b-active'}">${t.status}</span></td>
      <td>
        ${t.status === 'pending' ? `<button class="btn btn-success btn-sm" onclick="window.updateTransfer('${t.id}','fulfilled')">✓ Accept</button>` : ''}
      </td>
    </tr>
  `).join('');
}

async function loadCpTransfers() {
  const trfs = await apiCall('/transfers');
  const tbody = document.getElementById('cp-transfers-tbody');
  if(!tbody) return;
  tbody.innerHTML = trfs.map(t => `
    <tr>
      <td class="mono">${t.id}</td>
      <td>${t.targetPharmacy}</td>
      <td>${t.drugName}</td>
      <td>${t.quantity}</td>
      <td>${t.urgency}</td>
      <td><span class="badge ${t.status==='pending'?'b-pending':'b-active'}">${t.status}</span></td>
    </tr>
  `).join('');
}

window.updateTransfer = async (id, status) => {
  await apiCall(`/transfers/${id}/status`, 'PATCH', { status });
  loadHpTransfers();
  loadCpTransfers();
};
