/* ---------- Utility / Initial UI ---------- */

// Set current date
const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
document.getElementById('current-date').textContent = new Date().toLocaleDateString('en-US', options);

/* ---------- AUTHENTICATION & CAPTCHA ---------- */
let currentCaptcha = "";

function drawCaptcha() {
  const canvas = document.getElementById('captchaCanvas');
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Generate random code
  const chars = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const length = 5;
  let captcha = "";

  // Add noise (dots)
  for(let i=0; i<30; i++) {
    ctx.fillStyle = `rgba(0,0,0,${Math.random() * 0.2})`;
    ctx.fillRect(Math.random() * canvas.width, Math.random() * canvas.height, 2, 2);
  }

  // Draw text
  ctx.font = "bold 24px Roboto";
  ctx.fillStyle = "#1e3a8a"; // Blue-900

  for (let i = 0; i < length; i++) {
    const char = chars[Math.floor(Math.random() * chars.length)];
    captcha += char;

    ctx.save();
    ctx.translate(20 + i * 25, 28);
    ctx.rotate((Math.random() - 0.5) * 0.4);
    ctx.fillText(char, 0, 0);
    ctx.restore();
  }

  // Add noise (lines)
  for(let i=0; i<4; i++) {
    ctx.beginPath();
    ctx.moveTo(Math.random() * canvas.width, Math.random() * canvas.height);
    ctx.lineTo(Math.random() * canvas.width, Math.random() * canvas.height);
    ctx.strokeStyle = `rgba(0,0,0,0.2)`;
    ctx.stroke();
  }

  currentCaptcha = captcha;
}

/* Switch login/register tabs */
function switchTab(tab) {
  const loginForm = document.getElementById('loginForm');
  const regForm = document.getElementById('registerForm');
  const tabLogin = document.getElementById('tabLogin');
  const tabRegister = document.getElementById('tabRegister');
  const alertBox = document.getElementById('authAlert');

  alertBox.classList.add('hidden');

  if (tab === 'login') {
    loginForm.classList.remove('hidden');
    regForm.classList.add('hidden');

    tabLogin.classList.remove('text-slate-500');
    tabLogin.classList.add('bg-white', 'shadow-sm', 'text-slate-800');

    tabRegister.classList.add('text-slate-500');
    tabRegister.classList.remove('bg-white', 'shadow-sm', 'text-slate-800');

    drawCaptcha();
  } else {
    loginForm.classList.add('hidden');
    regForm.classList.remove('hidden');

    tabRegister.classList.remove('text-slate-500');
    tabRegister.classList.add('bg-white', 'shadow-sm', 'text-slate-800');

    tabLogin.classList.add('text-slate-500');
    tabLogin.classList.remove('bg-white', 'shadow-sm', 'text-slate-800');
  }
}

function showAlert(msg, type) {
  const el = document.getElementById('authAlert');
  el.textContent = msg;
  el.className = `mb-4 p-3 rounded text-sm text-center ${type === 'error' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`;
  el.classList.remove('hidden');
}

/* ---------- Simple "backend" via localStorage ---------- */
function getUsers() {
  return JSON.parse(localStorage.getItem('cms_users')) || [];
}

function handleRegister(e) {
  e.preventDefault();
  const name = document.getElementById('regName').value.trim();
  const id = document.getElementById('regId').value.trim();
  const pass = document.getElementById('regPass').value;
  const passConfirm = document.getElementById('regPassConfirm').value;

  if (pass !== passConfirm) {
    showAlert("Passwords do not match!", "error");
return;
  }

  const users = getUsers();
  if (users.find(u => u.id === id)) {
    showAlert("Operator ID already exists!", "error");
    return;
  }

  users.push({ name, id, pass });
  localStorage.setItem('cms_users', JSON.stringify(users));

  showAlert("Registration Successful! Please login.", "success");
  document.getElementById('registerForm').reset();
  setTimeout(() => switchTab('login'), 1500);
}

function handleLogin(e) {
  e.preventDefault();
  const id = document.getElementById('loginId').value.trim();
  const pass = document.getElementById('loginPass').value;
  const enteredCaptcha = document.getElementById('captchaInput').value;

  if (enteredCaptcha.toUpperCase() !== currentCaptcha) {
    showAlert("Invalid Captcha Code! Please try again.", "error");
    drawCaptcha();
    document.getElementById('captchaInput').value = "";
    return;
  }

  const users = getUsers();
  const user = users.find(u => u.id === id && u.pass === pass);

  if (user || (id === 'admin' && pass === 'admin123')) {
    const operatorName = user ? user.name : "Administrator";
    loginSuccess(operatorName);
  } else {
    showAlert("Invalid Credentials. Try 'admin' / 'admin123' if new.", "error");
    drawCaptcha();
  }
}

function loginSuccess(name) {
  document.getElementById('authSection').classList.add('hidden');
  document.getElementById('dashboardSection').classList.remove('hidden');
  document.getElementById('dashboardSection').classList.add('flex');
  document.getElementById('operatorDisplay').textContent = name;
}

function logout() {
  document.getElementById('dashboardSection').classList.add('hidden');
  document.getElementById('dashboardSection').classList.remove('flex');
  document.getElementById('authSection').classList.remove('hidden');
  document.getElementById('loginForm').reset();
  document.getElementById('authAlert').classList.add('hidden');

  switchTab('login');
  drawCaptcha();
}

/* ---------- Dashboard / Form logic ---------- */

function clearForm() {
  document.getElementById("criminalForm").reset();

  const output = document.getElementById('photoPreview');
  const placeholder = document.getElementById('photoPlaceholder');
  output.src = "";
  output.classList.add('hidden');
  placeholder.classList.remove('hidden');
}

function previewImage(event) {
  const reader = new FileReader();
  reader.onload = function(){
    const output = document.getElementById('photoPreview');
    const placeholder = document.getElementById('photoPlaceholder');

    output.src = reader.result;
    output.classList.remove('hidden');
    placeholder.classList.add('hidden');
  };
  if(event.target.files[0]) {
    reader.readAsDataURL(event.target.files[0]);
  }
}

/* Data persistence */
function getRecords() {
  return JSON.parse(localStorage.getItem('cms_records')) || [];
}
function saveRecordsToStorage(records) {
  localStorage.setItem('cms_records', JSON.stringify(records));
}

function loadRecords() {
  const records = getRecords();
  renderTable(records);

  if (records.length > 0) {
    const lastId = Math.max(...records.map(r => parseInt(r.id) || 0));
    document.getElementById('caseId').value = lastId + 1;
  }
}

function renderTable(records) {
  const table = document.getElementById("crimeTableBody");
  table.innerHTML = "";

  records.forEach((r, index) => {
    const row = table.insertRow();
    row.classList.add("bg-white", "border-b", "hover:bg-gray-50");

    const wantedBadge = r.wanted === 'Yes'
      ? `<span class="bg-red-100 text-red-800 text-xs font-medium px-2 py-0.5 rounded">Yes</span>`
      : `<span class="bg-green-100 text-green-800 text-xs font-medium px-2 py-0.5 rounded">No</span>`;

    // Re-format dates for display (YYYY-MM-DD -> DD/MM/YYYY)
    const displayCrime = (r.crimeDt || '').split('-').reverse().join('/');

    row.innerHTML = `
      <td class="px-4 py-3"><img src="${r.photoSrc}" class="w-10 h-10 rounded-full object-cover border border-gray-300"></td>
      <td class="px-4 py-3 font-medium text-gray-900">${r.id}</td>
      <td class="px-4 py-3">${r.no}</td>
      <td class="px-4 py-3">${r.name}</td>
      <td class="px-4 py-3">${r.nick}</td>
      <td class="px-4 py-3">${displayCrime}</td>
      <td class="px-4 py-3">${r.address}</td>
      <td class="px-4 py-3">${r.age}</td>
      <td class="px-4 py-3">${r.occ}</td>
      <td class="px-4 py-3">${r.type}</td>
      <td class="px-4 py-3">${r.gender}</td>
      <td class="px-4 py-3">${wantedBadge}</td>
      <td class="px-4 py-3 text-center">
        <button onclick="deleteRow(${index})" class="bg-red-500 hover:bg-red-600 text-white w-8 h-8 rounded shadow transition flex items-center justify-center" title="Delete Record">
          <i class="fas fa-trash-alt text-xs"></i>
        </button>
      </td>
    `;
  });

  document.getElementById('rowCount').textContent = records.length;
}

function deleteRow(index) {
  if(confirm("Are you sure you want to delete this record?")) {
    const records = getRecords();
    records.splice(index, 1);
    saveRecordsToStorage(records);
    renderTable(records);
  }
}

function handleSearch() {
  const searchType = document.getElementById('searchType').value;
  const searchText = document.getElementById('searchInput').value.toLowerCase();
  const records = getRecords();

  const filtered = records.filter(r => {
    let val = "";
    if (searchType === 'CaseId') val = r.id.toString();
    if (searchType === 'Name') val = (r.name || "").toLowerCase();
    if (searchType === 'CrimeNo') val = (r.no || "").toLowerCase();
    return val.includes(searchText);
  });

  renderTable(filtered);
}

function resetSearch() {
  document.getElementById('searchInput').value = "";
  renderTable(getRecords());
}

function saveRecord() {
  const imgPreview = document.getElementById('photoPreview');
  const defaultAvatar = "https://via.placeholder.com/150?text=Unknown";
  const photoSrc = (!imgPreview.classList.contains('hidden') && imgPreview.src) ? imgPreview.src : defaultAvatar;

  const id = document.getElementById('caseId').value || "1";
  const no = document.getElementById('criminalNo').value || "101";
  const name = document.getElementById('criminalName').value || "Unknown";
  const nick = document.getElementById('nickName').value || "-";
  const crimeDt = document.getElementById('crimeDate').value || (new Date()).toISOString().split('T')[0];
  const address = document.getElementById('address').value || "Unknown";
  const age = document.getElementById('age').value || "0";
  const occ = document.getElementById('occupation').value || "Unemployed";
  const type = document.getElementById('crimeType').value || "Theft";
  const birthMark = document.getElementById('birthMark').value || "";
  const fatherName = document.getElementById('fatherName').value || "";

  // Gender
  const genderBtns = document.getElementsByName('gender');
  let gender = "Male";
  for(let btn of genderBtns) { if(btn.checked) gender = btn.value; }

  // Wanted
  const wantedBtns = document.getElementsByName('wanted');
  let wanted = "No";
  for(let btn of wantedBtns) { if(btn.checked) wanted = btn.value; }

  const newRecord = {
    photoSrc, id, no, name, nick, crimeDt, address, age, occ, type, gender, wanted, birthMark, fatherName
  };

  const records = getRecords();
  records.push(newRecord);
  saveRecordsToStorage(records);

  renderTable(records);
  clearForm();

  document.getElementById('caseId').value = parseInt(id) + 1;
  alert("Record Saved Successfully!");
}

/* ---------- Initialize on load ---------- */
window.addEventListener('load', () => {
  drawCaptcha();
  loadRecords();
});
