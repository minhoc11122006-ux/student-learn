const BASE_URL = "http://localhost:5087/"; // ⚠️ Đổi thành BASE_URL API thực tế của m nếu cần

let currentStudents = [];

document.addEventListener("DOMContentLoaded", () => {
  fetchAllStudents();

  // Nút Thêm sinh viên mới
  const addBtn = document.querySelector(".btn-primary");
  if (addBtn) {
    addBtn.onclick = openAddModal;
  }

  // Đóng Modal & Submit Form
  document
    .getElementById("closeModalBtn")
    ?.addEventListener("click", closeModal);
  document
    .getElementById("cancelModalBtn")
    ?.addEventListener("click", closeModal);
  document
    .getElementById("studentForm")
    ?.addEventListener("submit", handleFormSubmit);

  // Ô Tìm kiếm
  const searchInput = document.querySelector(".search-input-wrapper input");
  if (searchInput) {
    let timeout = null;
    searchInput.addEventListener("input", (e) => {
      clearTimeout(timeout);
      timeout = setTimeout(() => {
        searchStudents(e.target.value.trim());
      }, 300);
    });
  }

  // Select Trạng thái
  const statusSelect = document.querySelector(".custom-select");
  if (statusSelect) {
    statusSelect.addEventListener("change", (e) => {
      const val = e.target.value;
      let statusKeyword = "";
      if (val === "studying") statusKeyword = "Đang học";
      else if (val === "graduated") statusKeyword = "Đã tốt nghiệp";
      else if (val === "reserved") statusKeyword = "Bảo lưu";

      filterByStatus(statusKeyword);
    });
  }

  setupSortButtons();
  setupMajorFilterButtons();
});

// ==========================================
// API CALLS
// ==========================================

async function fetchAllStudents() {
  try {
    const response = await fetch(`${BASE_URL}Student/list-all`);
    if (!response.ok) throw new Error("Không thể tải danh sách");
    const data = await response.json();
    currentStudents = data;
    renderStudentTable(currentStudents);
  } catch (error) {
    console.error("Lỗi khi lấy danh sách:", error);
  }
}

async function searchStudents(keyword) {
  if (!keyword) {
    fetchAllStudents();
    return;
  }
  try {
    const response = await fetch(
      `${BASE_URL}Student/search?keyword=${encodeURIComponent(keyword)}`,
    );
    const data = await response.json();
    currentStudents = data;
    renderStudentTable(currentStudents);
  } catch (error) {
    console.error("Lỗi tìm kiếm:", error);
  }
}

async function filterByStatus(statusKeyword) {
  if (!statusKeyword) {
    fetchAllStudents();
    return;
  }
  try {
    const response = await fetch(
      `${BASE_URL}Student/search_by_status?keyword=${encodeURIComponent(statusKeyword)}`,
    );
    const data = await response.json();
    currentStudents = data;
    renderStudentTable(currentStudents);
  } catch (error) {
    console.error("Lỗi lọc theo trạng thái:", error);
  }
}

async function filterByMajor(majorKeyword) {
  if (!majorKeyword || majorKeyword.includes("Tất cả")) {
    fetchAllStudents();
    return;
  }
  try {
    const response = await fetch(
      `${BASE_URL}Student/search_by_major?keyword=${encodeURIComponent(majorKeyword)}`,
    );
    const data = await response.json();
    currentStudents = data;
    renderStudentTable(currentStudents);
  } catch (error) {
    console.error("Lỗi lọc theo chuyên ngành:", error);
  }
}

async function addStudent(studentData) {
  try {
    const response = await fetch(`${BASE_URL}Student/add`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(studentData),
    });
    if (response.ok) {
      showToast("Thêm sinh viên thành công!", "success");
      fetchAllStudents();
    } else {
      showToast("Thêm thất bại!", "error");
    }
  } catch (error) {
    showToast("Lỗi kết nối máy chủ!", "error");
  }
}

async function updateStudent(id, studentData) {
  try {
    const response = await fetch(`${BASE_URL}Student/update?id=${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(studentData),
    });
    if (response.ok) {
      showToast("Cập nhật thành công!", "success");
      fetchAllStudents();
    } else {
      showToast("Cập nhật thất bại!", "error");
    }
  } catch (error) {
    showToast("Lỗi cập nhật!", "error");
  }
}

function deletestudent(id) {
  debugger;
  showConfirm(
    "Xác nhận xóa",
    "Bạn có chắc chắn muốn xóa sinh viên này không?",
    async () => {
      try {
        const response = await fetch(`${BASE_URL}Student/byid?id=${id}`, {
          method: "DELETE",
        });
        if (response.ok) {
          showToast("Xóa sinh viên thành công!", "success");
          fetchAllStudents();
        } else {
          showToast("Xóa thất bại!", "error");
        }
      } catch (error) {
        showToast("Lỗi kết nối khi xóa!", "error");
      }
    },
  );
}

async function sortStudents(type) {
  let endpoint = "";
  if (type === "name") endpoint = "Student/sort-up-by-name";
  else if (type === "gpa") endpoint = "Student/sort-up-by-gpa";
  else if (type === "code") endpoint = "Student/sort-up-by-studentcode";

  try {
    const response = await fetch(`${BASE_URL}${endpoint}`);
    const data = await response.json();
    currentStudents = data;
    renderStudentTable(currentStudents);
  } catch (error) {
    console.error("Lỗi sắp xếp:", error);
  }
}

// ==========================================
// RENDER BẢNG - TỰ ĐỘNG BẮT TẤT CẢ TÊN FIELD CÓ THỂ CÓ
// ==========================================
function renderStudentTable(students) {
  const tbody = document.querySelector(".student-table tbody");
  const countElement = document.querySelector(".results-count strong");

  if (countElement) countElement.textContent = students ? students.length : 0;
  if (!tbody) return;

  tbody.innerHTML = "";

  if (!students || students.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding: 2rem; color: #71717A;">Không tìm thấy sinh viên nào</td></tr>`;
    return;
  }

  students.forEach((student) => {
    const firstLetter = student.name.charAt(0).toUpperCase();

    // Chuẩn hóa Trạng thái
    let statusClass = "studying";
    let statusText = "Đang học";
    const statusVal = String(student.status || "").toLowerCase();

    if (statusVal.includes("tốt nghiệp") || statusVal === "graduated") {
      statusClass = "graduated";
      statusText = "Đã tốt nghiệp";
    } else if (statusVal.includes("bảo lưu") || statusVal === "reserved") {
      statusClass = "reserved";
      statusText = "Bảo lưu";
    }

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>
        <div class="student-info">
          <div class="avatar-circle">${firstLetter}</div>
          <div class="student-detail">
            <span class="student-name">${student.name}</span>
            <div class="sub-info">
              <span class="student-code">${student.studentcode}</span>
              <span class="dot">•</span>
              <span>${student.gender}</span>
            </div>
          </div>
        </div>
      </td>
      <td>
        <div class="major-info">
          <span class="major-name">${student.major}</span>
          <span class="dob">📅 ${student.birthday}</span>
        </div>
      </td>
      <td>
        <span class="gpa-badge ${parseFloat(student.gpa) >= 8.0 ? "high" : "normal"}">${student.gpa || "0.0"}</span>
      </td>
      <td>
        <span class="status-badge ${statusClass}">${statusText}</span>
      </td>
      <td>
        <div class="contact-info">
          <span>✉ ${student.email}</span>
          <span>📞 ${student.tel}</span>
        </div>
      </td>
      <td>
        <div class="action-buttons">
          <button class="action-btn edit" onclick="handleEditClick(${student.id})">✏️</button>
          <button class="action-btn delete" onclick="deletestudent(${student.id})">🗑️</button>
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

// ==========================================
// MODAL HANDLERS
// ==========================================

function openAddModal() {
  const modal = document.getElementById("studentModal");
  if (!modal) return;
  document.getElementById("modalTitle").textContent = "Thêm sinh viên mới";
  document.getElementById("studentForm").reset();
  document.getElementById("studentId").value = "";
  modal.classList.add("active");
}

function handleEditClick(id) {
  const student = currentStudents.find((s) => s.id === id);
  if (!student) return;

  const modal = document.getElementById("studentModal");
  if (!modal) return;

  document.getElementById("modalTitle").textContent = "Sửa thông tin sinh viên";

  document.getElementById("studentId").value = student.id;
  document.getElementById("studentName").value = student.name || "";
  document.getElementById("studentCode").value = student.studentcode || "";
  document.getElementById("gender").value = student.gender || "Nam";
  document.getElementById("dob").value = student.birthday || "";
  document.getElementById("major").value = student.major || "";
  document.getElementById("gpa").value = student.gpa || "";
  document.getElementById("status").value = student.status || "Đang học";
  document.getElementById("email").value = student.email || "";
  document.getElementById("phone").value = student.tel || "";

  modal.classList.add("active");
}

function closeModal() {
  const modal = document.getElementById("studentModal");
  if (modal) modal.classList.remove("active");
}

function handleFormSubmit(e) {
  e.preventDefault();

  const id = document.getElementById("studentId").value;
  const studentData = {
    name: document.getElementById("studentName").value,
    studentcode: document.getElementById("studentCode").value,
    gender: document.getElementById("gender").value,
    birthday: document.getElementById("dob").value,
    major: document.getElementById("major").value,
    gpa: parseFloat(document.getElementById("gpa").value) || 0,
    status: document.getElementById("status").value,
    email: document.getElementById("email").value,
    tel: document.getElementById("phone").value,
  };

  if (id) {
    updateStudent(id, studentData);
  } else {
    addStudent(studentData);
  }

  closeModal();
}

// ==========================================
// TOAST & CONFIRM UTILS
// ==========================================

function showToast(message, type = "success") {
  const container = document.getElementById("toastContainer");
  if (!container) return;

  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  let icon = type === "error" ? "❌" : "✅";

  toast.innerHTML = `<span class="toast-icon">${icon}</span><span>${message}</span>`;
  container.appendChild(toast);

  setTimeout(() => toast.classList.add("show"), 10);
  setTimeout(() => {
    toast.classList.remove("show");
    setTimeout(() => toast.remove(), 350);
  }, 3000);
}

function showConfirm(title, message, onConfirm) {
  const modal = document.getElementById("confirmModal");
  if (!modal) return;

  document.getElementById("confirmTitle").textContent = title;

  document.getElementById("confirmMessage").textContent = message;
  modal.classList.add("active");

  const okBtn = document.getElementById("confirmOkBtn");
  const cancelBtn = document.getElementById("confirmCancelBtn");

  const handleOk = () => {
    onConfirm();
    cleanup();
  };
  const handleCancel = () => {
    cleanup();
  };
  const cleanup = () => {
    modal.classList.remove("active");
    okBtn.removeEventListener("click", handleOk);
    cancelBtn.removeEventListener("click", handleCancel);
  };

  okBtn.addEventListener("click", handleOk);
  cancelBtn.addEventListener("click", handleCancel);
}

function setupSortButtons() {
  const sortBtns = document.querySelectorAll(".sort-btn");
  sortBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      sortBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const text = btn.textContent.trim();
      if (text.includes("Mã SV")) sortStudents("code");
      else if (text.includes("Tên SV")) sortStudents("name");
      else if (text.includes("Điểm GPA")) sortStudents("gpa");
    });
  });
}

function setupMajorFilterButtons() {
  const specBtns = document.querySelectorAll(".spec-btn");
  specBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      specBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const majorName = btn.querySelector("span").textContent.trim();
      filterByMajor(majorName);
    });
  });
}
