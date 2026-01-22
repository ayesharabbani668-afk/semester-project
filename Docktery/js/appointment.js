


const appointmentForm = document.getElementById("appointmentForm");
const appointmentSection = document.getElementById("appointment-form");
const appointmentsList = document.getElementById("appointmentsList");
const appointmentFilter = document.getElementById("appointmentFilter");
const appointmentCityFilter = document.getElementById("appointmentCityFilter");

const patientName = document.getElementById("patientName");
const phone = document.getElementById("phone");
const email = document.getElementById("email");
const doctorField = document.getElementById("doctorField");
const deptField = document.getElementById("deptField");
const date = document.getElementById("date");
const timeField = document.getElementById("timeField");
const issue = document.getElementById("issue");

const dateInput = document.querySelector("#appointment-form input[type='date']");

//appointment function
function renderAppointments(data) {
  appointmentsList.innerHTML = "";
  data.forEach(app => {
    let actionTd = '';
    if (currentRole === "admin") {
      actionTd = `<td class="admin-only">
        <button class="btn btn-danger btn-sm delete-appointment" data-id="${app.id}">
          Delete
        </button>
      </td>`;
    }
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${app.patient}</td>
      <td>${app.doctor}</td>
      <td>${app.dept}</td>
      <td>${app.city || "—"}</td>
      <td>${app.date}</td>
      <td>${app.time}</td>
      <td>${app.issue}</td>
      ${actionTd}
    `;
    appointmentsList.appendChild(tr);
  });
}

function populateAppointmentFilter() {
  if (!appointmentFilter) return;
  const depts = [...new Set(allAppointments.map(a => a.dept))];
  appointmentFilter.innerHTML = `<option value="">All Specialist</option>`;
  depts.forEach(d => {
    appointmentFilter.innerHTML += `<option value="${d}">${d}</option>`;
  });
}

function populateAppointmentCityFilter() {
  if (!appointmentCityFilter) return;
  const cities = [...new Set(allAppointments.map(a => a.city))];
  appointmentCityFilter.innerHTML = `<option value="">All Cities</option>`;
  cities.forEach(c => {
    appointmentCityFilter.innerHTML += `<option value="${c}">${c}</option>`;
  });
}

async function loadAppointments() {
  const res = await fetch(`${API_URL}/appointments`);
  allAppointments = await res.json();
  populateAppointmentFilter();
  populateAppointmentCityFilter();
  renderAppointments(allAppointments);
}

function applyAppointmentFilters() {
  const dept = appointmentFilter.value;
  const city = appointmentCityFilter.value;

  let filtered = [...allAppointments];

  if (dept) filtered = filtered.filter(a => a.dept === dept);
  if (city) filtered = filtered.filter(a => a.city === city);

  renderAppointments(filtered);
}


document.addEventListener("DOMContentLoaded", () => {
  loadAppointments(); 
});


document.addEventListener("click", async (e) => {
  if (!e.target.matches(".delete-appointment")) return;
  e.preventDefault();
  const id = e.target.dataset.id;
  await fetch(`${API_URL}/appointments/${id}`, { method: "DELETE" });
  loadAppointments();
});

// book btn
document.addEventListener("click", e => {
  const btn = e.target.closest(".book-btn");
  if (!btn) return;
  const savedUser = JSON.parse(localStorage.getItem("loggedUser"));
  if (!savedUser || savedUser.role !== "user") {
    alert("You must be logged in as a user to book an appointment.");
    return;
  }
  appointmentSection.style.display = "block";
  doctorField.value = btn.dataset.doctor;
  deptField.value = btn.dataset.dept;
  currentDoctorTimes = btn.dataset.times.split(",");
  timeField.innerHTML = "";
  currentDoctorTimes.forEach(t => {
    const opt = document.createElement("option");
    opt.value = t;
    opt.textContent = t;
    timeField.appendChild(opt);
  });
});




// time change on date change
dateInput?.addEventListener("change", () => {
  const selectedDoctor = doctorField.value;
  const selectedDate = dateInput.value;
  if (!selectedDoctor || !selectedDate) return;
  const bookedTimes = allAppointments
    .filter(app => app.doctor === selectedDoctor && app.date === selectedDate)
    .map(app => app.time);
  const availableTimes = currentDoctorTimes.filter(t => !bookedTimes.includes(t));
  timeField.innerHTML = "";
  availableTimes.forEach(t => {
    const opt = document.createElement("option");
    opt.value = t;
    opt.textContent = t;
    timeField.appendChild(opt);
  });
});


// appointment submit
appointmentForm?.addEventListener("submit", async e => {
  e.preventDefault();
  const selectedDoctor = doctors.find(d => d.name === doctorField.value);
  const appointment = {
    patient: patientName.value,
    phone: phone.value,
    email: email.value,
    doctor: doctorField.value,
    dept: deptField.value,
    city: selectedDoctor?.city || "—",
    date: date.value,
    time: timeField.value,
    issue: issue.value
  };
  await fetch(`${API_URL}/appointments`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(appointment)
  });
  appointmentForm.reset();
  appointmentSection.style.display = "none";
  loadAppointments();
});



appointmentFilter?.addEventListener("change", applyAppointmentFilters);
appointmentCityFilter?.addEventListener("change", applyAppointmentFilters);

// click outside form close
document.addEventListener("click", e => {
  if (
    appointmentSection &&
    appointmentSection.style.display === "block" &&
    !e.target.closest("#appointment-form") &&
    !e.target.closest(".book-btn")
  ) {
    appointmentSection.style.display = "none";
  }
});