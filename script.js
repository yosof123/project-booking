// ===============================
// 1. الإعدادات القابلة للتعديل
// ===============================
const CONFIG = {
  workStart: "08:00",
  workEnd: "15:00",
  breakStart: "11:00",
  breakEnd: "12:00",
  slotDurationMinutes: 20,
  storageKey: "aqsa_project_defense_bookings_v1"
};

// ===============================
// 2. بيانات المساقات والمحاضرين والأيام
// ===============================
const COURSES = [
  {
    id: "MIS231",
    code: "MIS 231",
    name: "برمجة صفحات الويب",
    lecturers: [
      {
        id: "lec_ahmed",
        name: "د. أحمد علي",
        days: [
          { date: "2027-01-10", label: "الأحد" },
          { date: "2027-01-11", label: "الاثنين" }
        ]
      },
      {
        id: "lec_sara",
        name: "د. سارة محمود",
        days: [
          { date: "2027-01-11", label: "الاثنين" },
          { date: "2027-01-12", label: "الثلاثاء" }
        ]
      }
    ]
  },
  {
    id: "MIS232",
    code: "MIS 232",
    name: "قواعد البيانات",
    lecturers: [
      {
        id: "lec_sara",
        name: "د. سارة محمود",
        days: [
          { date: "2027-01-10", label: "الأحد" },
          { date: "2027-01-12", label: "الثلاثاء" }
        ]
      },
      {
        id: "lec_mohammed",
        name: "د. محمد حسن",
        days: [
          { date: "2027-01-11", label: "الاثنين" },
          { date: "2027-01-13", label: "الأربعاء" }
        ]
      }
    ]
  },
  {
    id: "MIS131",
    code: "MIS 131",
    name: "تحليل وتصميم النظم",
    lecturers: [
      {
        id: "lec_ahmed",
        name: "د. أحمد علي",
        days: [
          { date: "2027-01-12", label: "الثلاثاء" },
          { date: "2027-01-13", label: "الأربعاء" }
        ]
      },
      {
        id: "lec_mohammed",
        name: "د. محمد حسن",
        days: [
          { date: "2027-01-10", label: "الأحد" },
          { date: "2027-01-12", label: "الثلاثاء" }
        ]
      }
    ]
  }
];

// حالة التنقل الحالية
const state = {
  step: 1,
  course: null,
  lecturer: null,
  day: null,
  slot: null
};

// عناصر DOM
const sections = {
  1: document.getElementById("step1"),
  2: document.getElementById("step2"),
  3: document.getElementById("step3"),
  4: document.getElementById("step4")
};
const stepItems = document.querySelectorAll(".step");
const globalMessage = document.getElementById("globalMessage");
const coursesContainer = document.getElementById("coursesContainer");
const lecturersContainer = document.getElementById("lecturersContainer");
const daysContainer = document.getElementById("daysContainer");
const slotsBeforeBreak = document.getElementById("slotsBeforeBreak");
const slotsAfterBreak = document.getElementById("slotsAfterBreak");
const breakBanner = document.getElementById("breakBanner");
const slotDurationLabel = document.getElementById("slotDurationLabel");

const selectedCourseSubtitle = document.getElementById("selectedCourseSubtitle");
const selectedLecturerSubtitle = document.getElementById("selectedLecturerSubtitle");
const selectedDaySubtitle = document.getElementById("selectedDaySubtitle");

const noSlotNotice = document.getElementById("noSlotNotice");
const bookingForm = document.getElementById("bookingForm");
const chosenSlotText = document.getElementById("chosenSlotText");

const studentNameInput = document.getElementById("studentName");
const studentIdInput = document.getElementById("studentId");
const studentEmailInput = document.getElementById("studentEmail");
const projectTitleInput = document.getElementById("projectTitle");

// ===============================
// 3. دوال الوقت وتوليد الفترات
// ===============================
function timeToMinutes(timeStr) {
  const [hours, minutes] = timeStr.split(":").map(Number);
  return hours * 60 + minutes;
}

function minutesToTime(totalMinutes) {
  const h = String(Math.floor(totalMinutes / 60)).padStart(2, "0");
  const m = String(totalMinutes % 60).padStart(2, "0");
  return `${h}:${m}`;
}

function generateTimeSlots() {
  const start = timeToMinutes(CONFIG.workStart);
  const end = timeToMinutes(CONFIG.workEnd);
  const bStart = timeToMinutes(CONFIG.breakStart);
  const bEnd = timeToMinutes(CONFIG.breakEnd);
  const step = CONFIG.slotDurationMinutes;

  const beforeBreak = [];
  const afterBreak = [];

  for (let current = start; current + step <= end; current += step) {
    const slotEnd = current + step;
    // استبعاد أي فترة تتقاطع مع وقت الاستراحة
    const overlapsBreak = current < bEnd && slotEnd > bStart;
    if (overlapsBreak) continue;

    const slotLabel = `${minutesToTime(current)} - ${minutesToTime(slotEnd)}`;
    if (current < bStart) {
      beforeBreak.push(slotLabel);
    } else {
      afterBreak.push(slotLabel);
    }
  }

  return { beforeBreak, afterBreak, all: [...beforeBreak, ...afterBreak] };
}

// ===============================
// 4. دوال التخزين المحلي localStorage
// ===============================
function loadBookings() {
  try {
    const raw = localStorage.getItem(CONFIG.storageKey);
    return raw ? JSON.parse(raw) : [];
  } catch (err) {
    console.error("خطأ في قراءة localStorage:", err);
    return [];
  }
}

function saveBookings(bookings) {
  localStorage.setItem(CONFIG.storageKey, JSON.stringify(bookings));
}

function isSlotBooked(lecturerId, date, slotLabel) {
  const bookings = loadBookings();
  return bookings.some(
    (b) => b.lecturerId === lecturerId && b.date === date && b.slot === slotLabel
  );
}

function countAvailableSlots(lecturerId, date) {
  const { all } = generateTimeSlots();
  return all.filter((slot) => !isSlotBooked(lecturerId, date, slot)).length;
}

// ===============================
// 5. إدارة المراحل والرسائل
// ===============================
function showStep(stepNumber) {
  state.step = stepNumber;
  Object.entries(sections).forEach(([num, el]) => {
    el.classList.toggle("hidden", Number(num) !== stepNumber);
  });

  stepItems.forEach((item) => {
    const num = Number(item.dataset.step);
    item.classList.toggle("active", num === stepNumber);
    item.classList.toggle("done", num < stepNumber);
  });
}

function showMessage(text, type = "success") {
  globalMessage.textContent = text;
  globalMessage.className = `global-message ${type}`;
  globalMessage.classList.remove("hidden");
  globalMessage.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function hideMessage() {
  globalMessage.classList.add("hidden");
  globalMessage.textContent = "";
}

// ===============================
// 6. عرض القوائم (Courses / Lecturers / Days / Slots)
// ===============================
function renderCourses() {
  coursesContainer.innerHTML = "";
  COURSES.forEach((course) => {
    const names = course.lecturers.map((l) => l.name).join(" • ");
    const card = document.createElement("article");
    card.className = "item-card";
    card.innerHTML = `
      <div>
        <span class="item-code">${course.code}</span>
        <h3>${course.name}</h3>
        <p class="item-meta">${names}</p>
      </div>
      <button type="button" class="btn btn-primary">اختيار المساق</button>
    `;
    card.querySelector("button").addEventListener("click", () => {
      state.course = course;
      state.lecturer = null;
      state.day = null;
      state.slot = null;
      hideMessage();
      renderLecturers();
      showStep(2);
    });
    coursesContainer.appendChild(card);
  });
}

function renderLecturers() {
  selectedCourseSubtitle.textContent = `المساق: ${state.course.name} (${state.course.code})`;
  lecturersContainer.innerHTML = "";

  state.course.lecturers.forEach((lecturer) => {
    const card = document.createElement("article");
    card.className = "item-card";
    card.innerHTML = `
      <div>
        <span class="item-code">محاضر</span>
        <h3>${lecturer.name}</h3>
        <p class="item-meta">عدد الأيام المتاحة: ${lecturer.days.length}</p>
      </div>
      <button type="button" class="btn btn-primary">اختيار المحاضر</button>
    `;
    card.querySelector("button").addEventListener("click", () => {
      state.lecturer = lecturer;
      state.day = null;
      state.slot = null;
      hideMessage();
      renderDays();
      showStep(3);
    });
    lecturersContainer.appendChild(card);
  });
}

function renderDays() {
  selectedLecturerSubtitle.textContent = `${state.course.name} • ${state.lecturer.name}`;
  daysContainer.innerHTML = "";

  state.lecturer.days.forEach((day) => {
    const availableCount = countAvailableSlots(state.lecturer.id, day.date);
    const card = document.createElement("article");
    card.className = "item-card";
    card.innerHTML = `
      <div>
        <span class="item-code">${day.date}</span>
        <h3>${day.label}</h3>
        <p class="item-meta">${availableCount} فترة متاحة</p>
      </div>
      <button type="button" class="btn btn-primary">عرض المواعيد</button>
    `;
    card.querySelector("button").addEventListener("click", () => {
      state.day = day;
      state.slot = null;
      hideMessage();
      renderSlots();
      resetFormUI();
      showStep(4);
    });
    daysContainer.appendChild(card);
  });
}

function createSlotButton(slotLabel) {
  const booked = isSlotBooked(state.lecturer.id, state.day.date, slotLabel);
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "slot-btn";

  if (booked) {
    btn.classList.add("booked");
    btn.disabled = true;
    btn.innerHTML = `<strong>${slotLabel}</strong><span>محجوز</span>`;
  } else {
    if (state.slot === slotLabel) {
      btn.classList.add("selected");
    }
    btn.innerHTML = `<strong>${slotLabel}</strong><span>${state.slot === slotLabel ? "مختار" : "متاح"}</span>`;
    btn.addEventListener("click", () => {
      state.slot = slotLabel;
      renderSlots();
      openBookingForm(slotLabel);
    });
  }
  return btn;
}

function renderSlots() {
  slotDurationLabel.textContent = `${CONFIG.slotDurationMinutes} دقيقة لكل فترة`;
  breakBanner.textContent = `استراحة من ${CONFIG.breakStart} إلى ${CONFIG.breakEnd}`;
  selectedDaySubtitle.textContent = `${state.course.name} • ${state.lecturer.name} • ${state.day.label} (${state.day.date})`;

  const { beforeBreak, afterBreak } = generateTimeSlots();
  slotsBeforeBreak.innerHTML = "";
  slotsAfterBreak.innerHTML = "";

  beforeBreak.forEach((slot) => slotsBeforeBreak.appendChild(createSlotButton(slot)));
  afterBreak.forEach((slot) => slotsAfterBreak.appendChild(createSlotButton(slot)));
}

function openBookingForm(slotLabel) {
  noSlotNotice.classList.add("hidden");
  bookingForm.classList.remove("hidden");
  chosenSlotText.textContent = slotLabel;
  clearValidationErrors();
}

function resetFormUI() {
  bookingForm.reset();
  clearValidationErrors();
  noSlotNotice.classList.remove("hidden");
  bookingForm.classList.add("hidden");
  chosenSlotText.textContent = "—";
}

// ===============================
// 7. التحقق من المدخلات (Validation)
// ===============================
function setFieldError(inputEl, errorId, message) {
  const errorEl = document.getElementById(errorId);
  if (message) {
    inputEl.classList.add("invalid");
    errorEl.textContent = message;
    return false;
  }
  inputEl.classList.remove("invalid");
  errorEl.textContent = "";
  return true;
}

function clearValidationErrors() {
  setFieldError(studentNameInput, "studentNameError", "");
  setFieldError(studentIdInput, "studentIdError", "");
  setFieldError(studentEmailInput, "studentEmailError", "");
  setFieldError(projectTitleInput, "projectTitleError", "");
}

function validateBookingForm() {
  const fullName = studentNameInput.value.trim().replace(/\s+/g, " ");
  const studentId = studentIdInput.value.trim();
  const email = studentEmailInput.value.trim();
  const projectTitle = projectTitleInput.value.trim().replace(/\s+/g, " ");

  let isValid = true;

  // الاسم الكامل: عربي أو إنجليزي ومسافات فقط، 3-100 حرف، بدون أرقام
  const nameRegex = /^[A-Za-z\u0600-\u06FF\s]+$/;
  if (fullName.length < 3 || fullName.length > 100) {
    isValid = setFieldError(studentNameInput, "studentNameError", "الاسم يجب أن يكون بين 3 و100 حرف.");
  } else if (!nameRegex.test(fullName)) {
    isValid = setFieldError(studentNameInput, "studentNameError", "يُسمح بالحروف العربية أو الإنجليزية والمسافات فقط بدون أرقام.");
  } else {
    setFieldError(studentNameInput, "studentNameError", "");
  }

  // الرقم الجامعي: 10 أرقام فقط
  if (!/^\d{10}$/.test(studentId)) {
    setFieldError(studentIdInput, "studentIdError", "الرقم الجامعي يجب أن يتكون من 10 أرقام فقط بدون حروف أو مسافات.");
    isValid = false;
  } else {
    setFieldError(studentIdInput, "studentIdError", "");
  }

  // البريد الإلكتروني: صيغة صحيحة وبحد أقصى 100 حرف
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!email || email.length > 100 || !emailRegex.test(email)) {
    setFieldError(studentEmailInput, "studentEmailError", "يرجى إدخال بريد إلكتروني صحيح بحد أقصى 100 حرف.");
    isValid = false;
  } else {
    setFieldError(studentEmailInput, "studentEmailError", "");
  }

  // عنوان المشروع: 5-100 حرف
  if (projectTitle.length < 5 || projectTitle.length > 100) {
    setFieldError(projectTitleInput, "projectTitleError", "عنوان المشروع يجب أن يكون بين 5 و100 حرف.");
    isValid = false;
  } else {
    setFieldError(projectTitleInput, "projectTitleError", "");
  }

  return {
    isValid,
    cleanedData: { fullName, studentId, email, projectTitle }
  };
}

// ===============================
// 8. الأحداث وتأكيد الحجز
// ===============================
bookingForm.addEventListener("submit", (event) => {
  event.preventDefault();
  hideMessage();

  if (!state.course || !state.lecturer || !state.day || !state.slot) {
    showMessage("يرجى اختيار المساق والمحاضر واليوم والفترة الزمنية أولاً.", "error");
    return;
  }

  const { isValid, cleanedData } = validateBookingForm();
  if (!isValid) {
    showMessage("يرجى تصحيح الأخطاء الظاهرة بجانب الحقول قبل تأكيد الحجز.", "error");
    return;
  }

  // منع الحجز المتكرر لنفس الفترة والمحاضر واليوم
  if (isSlotBooked(state.lecturer.id, state.day.date, state.slot)) {
    showMessage("عذراً، تم حجز هذه الفترة مسبقاً. يرجى اختيار فترة أخرى متاحة.", "error");
    renderSlots();
    resetFormUI();
    state.slot = null;
    return;
  }

  const bookings = loadBookings();
  const newBooking = {
    id: `${Date.now()}`,
    courseId: state.course.id,
    courseName: state.course.name,
    lecturerId: state.lecturer.id,
    lecturerName: state.lecturer.name,
    date: state.day.date,
    dayLabel: state.day.label,
    slot: state.slot,
    studentName: cleanedData.fullName,
    studentId: cleanedData.studentId,
    email: cleanedData.email,
    projectTitle: cleanedData.projectTitle,
    createdAt: new Date().toISOString()
  };

  bookings.push(newBooking);
  saveBookings(bookings);

  const confirmedSlot = state.slot;
  state.slot = null;
  renderSlots();
  resetFormUI();
  showMessage(
    `تم تأكيد حجز موعدك بنجاح مع ${state.lecturer.name} يوم ${state.day.label} (${state.day.date}) الفترة ${confirmedSlot}.`,
    "success"
  );
});

// أزرار العودة بين المراحل
document.getElementById("backToCourses").addEventListener("click", () => {
  hideMessage();
  showStep(1);
});

document.getElementById("backToLecturers").addEventListener("click", () => {
  hideMessage();
  showStep(2);
});

document.getElementById("backToDays").addEventListener("click", () => {
  hideMessage();
  renderDays(); // تحديث عدد الفترات المتاحة بعد أي حجز جديد
  showStep(3);
});

// تشغيل التطبيق عند التحميل
renderCourses();
showStep(1);
