

const API_URL = "http://localhost:3000";


let doctors = [];
let allAppointments = [];  
let currentDoctorTimes = [];  
let currentRole = null;  

//scroll reveal
const observer = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) entry.target.classList.add("active");
  });
}, { threshold: 0.2 });

function observeReveal(root = document) {
  root.querySelectorAll(".reveal, .reveal-left, .reveal-right, .scale-in")
    .forEach(el => {
      observer.observe(el);
      el.classList.add("active");
    });
}



function getDoctorImagePath(fileInput) {
  if (fileInput.files && fileInput.files.length > 0) {
    const file = fileInput.files[0];

    if (!file.type.startsWith("image/")) {
      alert("Please select an image file");
      return "./images/default-doctor.png";
    }

    
    return `./images/${file.name}`;
  }

  return "./images/default-doctor.png";
}





function parseTime(t) {
  const m = t.match(/(\d+)(am|pm)/i);
  if (!m) return 0;
  let h = parseInt(m[1]);
  if (m[2].toLowerCase() === "pm" && h !== 12) h += 12;
  if (m[2].toLowerCase() === "am" && h === 12) h = 0;
  return h;
}

function formatTime(h) {
  if (h === 0) return "12am";
  if (h < 12) return `${h}am`;
  if (h === 12) return "12pm";
  return `${h - 12}pm`;
}

function parseTimes(range) {
  const [start, end] = range.split("-").map(s => s.trim());
  const times = [];
  for (let h = parseTime(start); h <= parseTime(end); h++) {
    times.push(formatTime(h));
  }
  return times;
}



document.addEventListener("DOMContentLoaded", () => {
  observeReveal(document);

  // ===== Elements =====
  const dateInput = document.querySelector("#appointment-form input[type='date']");
  if (dateInput) {
    dateInput.min = new Date().toISOString().split("T")[0];
  }

  // Appointment-related elements
  const appointmentSection = document.getElementById("appointment-form");
  const appointmentsList = document.getElementById("appointmentsList");

  // Doctor-related elements
  const doctorFilter = document.getElementById("doctorFilter");
  const cityFilter = document.getElementById("cityFilter");
  const addDoctorBtn = document.getElementById("addDoctorBtn");
  const addDoctorForm = document.getElementById("addDoctorForm");
  const addDoctorBtnContainer = document.getElementById("addDoctorBtnContainer");

  const doctorForm = document.getElementById("doctorForm");
  const doctorName = document.getElementById("doctorName");
  const doctorDept = document.getElementById("doctorDept");
  const doctorCity = document.getElementById("doctorCity");
  const doctorAvailability = document.getElementById("doctorAvailability");
  const doctorPic = document.getElementById("doctorPic");

  // Auth elements
  const signInBtn = document.getElementById("signInBtn");
  const userInfo = document.getElementById("userInfo");
  const userRoleEl = document.getElementById("userRole");
  const logoutBtn = document.getElementById("logoutBtn");
  const loginModal = new bootstrap.Modal(document.getElementById("loginModal"));
  const loginForm = document.getElementById("loginForm");



  //  Doctors Functions 
  async function fetchDoctors() {
    const res = await fetch(`${API_URL}/doctors`);
    doctors = await res.json();
    populateDoctorFilter();
    renderDoctors();
  }

  function populateDoctorFilter() { if (!doctorFilter || !cityFilter) return;
    const depts = [...new Set(doctors.map(d => d.dept))];
    const cities = [...new Set(doctors.map(d => d.city))];
    doctorFilter.innerHTML = `<option value="">All Specialist</option>`;
    depts.forEach(d => { doctorFilter.innerHTML += `<option value="${d}">${d}</option>`;});
    cityFilter.innerHTML = `<option value="">All Cities</option>`;
    cities.forEach(c => { cityFilter.innerHTML += `<option value="${c}">${c}</option>`; });
  }

  function renderDoctors(filterDept = "", filterCity = "") {
    const doctorsRow = document.querySelector("#bookbtn .row");
    if (!doctorsRow) return;

    let data = doctors;
    if (filterDept) data = data.filter(d => d.dept === filterDept);
    if (filterCity) data = data.filter(d => d.city === filterCity);

    doctorsRow.style.display = "flex";
    doctorsRow.style.flexWrap = "nowrap";
    doctorsRow.style.overflowX = "auto";
    doctorsRow.style.padding = "10px 0";
    doctorsRow.style.gap = "0px";
    doctorsRow.style.scrollBehavior = "smooth";

    const style = document.createElement('style');
    style.textContent = `#bookbtn .row::-webkit-scrollbar { display: none; }`;
    document.head.appendChild(style);

    doctorsRow.innerHTML = "";

    data.forEach(doc => { let buttonHtml = '';
      if (currentRole === "user") {
        buttonHtml = `<button class="btn btn-primary book-btn"
          data-doctor="${doc.name}"
          data-dept="${doc.dept}"
          data-times="${doc.times}">
          Book Appointment
        </button>`;
      } else if (currentRole === "admin") {
        buttonHtml = `<button class="btn btn-danger btn-sm delete-doctor"
          data-id="${doc.id}">
          Delete Doctor
        </button>`;}
      const cardDiv = document.createElement("div");
      cardDiv.className = "doctor-card-wrapper scale-in";
      cardDiv.style.flex = "0 0 auto";
      cardDiv.style.width = "300px";
      cardDiv.style.marginRight = "15px";
      cardDiv.innerHTML = `
        <div class="doctor-card p-3 text-center">
          <img src="${doc.pic}" class="img-fluid rounded">
          <h5>${doc.name}</h5>
          <p>${doc.dept}</p>
          <p>${doc.city}</p>
          <p>${doc.availability}</p>
          ${buttonHtml}
        </div>
      `; doctorsRow.appendChild(cardDiv);
    });
    observeReveal(doctorsRow);
  }


  
  //auth functions
  const users = { user: { password: "1", role: "user" },
    admin: { password: "1", role: "admin" }};

  function updateAddDoctorVisibility(role) {
    if (!addDoctorBtnContainer) return;
    addDoctorBtnContainer.style.display = role === "admin" ? "block" : "none";}

  function applyRestrictions(role) {
    currentRole = role;
    document.getElementById("booked-appointments").style.display = role ? "block" : "none";

    document.querySelectorAll(".admin-only").forEach(el => {
      el.style.display = role === "admin" ? "" : "none"; });

    updateAddDoctorVisibility(role);
  }

  //  Event Listeners 
  // Delete doctor
  document.addEventListener("click", async (e) => { if (!e.target.matches(".delete-doctor")) return;
    e.preventDefault();
    const id = e.target.dataset.id;
    await fetch(`${API_URL}/doctors/${id}`, { method: "DELETE" });
    fetchDoctors(); });

  // Doctor filters
  doctorFilter?.addEventListener("change", () => {
    renderDoctors(doctorFilter.value, cityFilter.value); });
  cityFilter?.addEventListener("change", () => {
    renderDoctors(doctorFilter.value, cityFilter.value); });

  // Add doctor
  addDoctorBtn?.addEventListener("click", () => {
    addDoctorForm.style.display = "block"; });

doctorForm?.addEventListener("submit", async e => {
  e.preventDefault();

  const availability = doctorAvailability.value;
  const times = parseTimes(availability);

  const picPath = getDoctorImagePath(doctorPic);

  await fetch(`${API_URL}/doctors`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: doctorName.value,
      dept: doctorDept.value,
      city: doctorCity.value,
      availability,
      pic: picPath,           
      times: times.join(",")
    })
  });

  doctorForm.reset();
  addDoctorForm.style.display = "none";
  fetchDoctors();
});


  // Click outside to close form
  document.addEventListener("click", e => { if ( addDoctorForm && addDoctorForm.style.display === "block" && 
    !e.target.closest("#addDoctorForm") &&
      !e.target.closest("#addDoctorBtn") ) {
      addDoctorForm.style.display = "none";}
  });

  // Auth events
  signInBtn?.addEventListener("click", e => {
    e.preventDefault();
    loginModal.show(); });

  loginForm?.addEventListener("submit", e => { e.preventDefault();
    const u = username.value.trim();
    const p = password.value.trim();
    if (users[u] && users[u].password === p) {
      localStorage.setItem("loggedUser", JSON.stringify(users[u]));
      currentRole = users[u].role;
      userRoleEl.textContent = users[u].role;
      signInBtn.classList.add("d-none");
      userInfo.classList.remove("d-none");
      applyRestrictions(users[u].role);
      renderDoctors(doctorFilter.value, cityFilter.value);
      loginModal.hide();} else {
      alert("Invalid credentials");}
  });

  logoutBtn?.addEventListener("click", () => { localStorage.removeItem("loggedUser");
    currentRole = null;
    signInBtn.classList.remove("d-none");
    userInfo.classList.add("d-none");
    applyRestrictions(null);
    renderDoctors(doctorFilter.value, cityFilter.value);
    
  });

  // on initial load
  fetchDoctors();

  const savedUser = JSON.parse(localStorage.getItem("loggedUser"));
  if (savedUser) {
    currentRole = savedUser.role;
    userRoleEl.textContent = savedUser.role;
    signInBtn.classList.add("d-none");
    userInfo.classList.remove("d-none");
    applyRestrictions(savedUser.role);
  } else {
    currentRole = null;
    applyRestrictions(null);
  }
});