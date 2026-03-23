// ---------- MODELO Y ALMACENAMIENTO ----------
let employees = [];        // { id, name, photoDataURL, registrationDate }
let timeRecords = [];      // { recordId, employeeId, type, timestamp, formattedDate }

// Variables para captura de foto
let currentPhotoDataURL = null;
let videoStream = null;
const video = document.getElementById('videoCam');
const photoPreviewDiv = document.getElementById('photoPreviewArea');

// Elementos DOM
const empNameInput = document.getElementById('empName');
const takePhotoBtn = document.getElementById('takePhotoBtn');
const resetPhotoBtn = document.getElementById('resetPhotoBtn');
const registerEmployeeBtn = document.getElementById('registerEmployeeBtn');
const employeeSelect = document.getElementById('employeeSelect');
const checkInBtn = document.getElementById('checkInBtn');
const checkOutBtn = document.getElementById('checkOutBtn');
const registerMsgDiv = document.getElementById('registerMsg');
const timeMsgDiv = document.getElementById('timeMsg');
const employeesTbody = document.getElementById('employeesTbody');
const recordsTbody = document.getElementById('recordsTbody');
const clearAllEmployeesBtn = document.getElementById('clearAllEmployeesBtn');
const clearAllRecordsBtn = document.getElementById('clearAllRecordsBtn');

// Funciones auxiliares: guardar y cargar datos desde localStorage
function saveEmployeesToLocal() {
  localStorage.setItem('laboral_employees', JSON.stringify(employees));
}

function saveRecordsToLocal() {
  localStorage.setItem('laboral_timeRecords', JSON.stringify(timeRecords));
}

function loadData() {
  const storedEmps = localStorage.getItem('laboral_employees');
  if (storedEmps) {
    employees = JSON.parse(storedEmps);
  } else {
    employees = [];
  }

  const storedRecords = localStorage.getItem('laboral_timeRecords');
  if (storedRecords) {
    timeRecords = JSON.parse(storedRecords);
  } else {
    timeRecords = [];
  }
}

// Guardar ambos
function persistAll() {
  saveEmployeesToLocal();
  saveRecordsToLocal();
}

// Generar nuevo ID para empleado (incremental único)
function generateNewEmployeeId() {
  if (employees.length === 0) return 1;
  const maxId = Math.max(...employees.map(emp => emp.id));
  return maxId + 1;
}

// Generar ID para registro horario
function generateNewRecordId() {
  if (timeRecords.length === 0) return 1;
  const maxRecId = Math.max(...timeRecords.map(rec => rec.recordId));
  return maxRecId + 1;
}

// Registrar entrada o salida (type = "entrada" o "salida")
function addTimeRecord(employeeId, type) {
  const employee = employees.find(emp => emp.id === employeeId);
  if (!employee) {
    showMessage(timeMsgDiv, `❌ Error: No existe empleado con ID ${employeeId}`, true);
    return false;
  }
  const now = new Date();
  const formatted = now.toLocaleString('es-ES', { hour12: false });
  const newRecord = {
    recordId: generateNewRecordId(),
    employeeId: employeeId,
    type: type,     // "entrada" o "salida"
    timestamp: now.toISOString(),
    formattedDate: formatted
  };
  timeRecords.push(newRecord);
  persistAll();
  renderAllTablesAndSelect();
  showMessage(timeMsgDiv, `✅ ${type === "entrada" ? "Entrada" : "Salida"} registrada para ${employee.name} (ID ${employeeId}) a las ${formatted}`, false);
  return true;
}

// Registrar nuevo empleado con foto
function registerEmployee() {
  const name = empNameInput.value.trim();
  if (name === "") {
    showMessage(registerMsgDiv, "⚠️ Debes escribir el nombre del empleado", true);
    return;
  }
  if (!currentPhotoDataURL) {
    showMessage(registerMsgDiv, "📸 Debes tomar una foto antes de registrar al empleado", true);
    return;
  }

  const newId = generateNewEmployeeId();
  const nowDate = new Date().toLocaleString('es-ES');
  const newEmployee = {
    id: newId,
    name: name,
    photoDataURL: currentPhotoDataURL,
    registrationDate: nowDate
  };
  employees.push(newEmployee);
  persistAll();
  // Limpiar formulario de registro pero mantener la cámara activa
  empNameInput.value = "";
  // Reiniciar la foto capturada (pero no el video)
  currentPhotoDataURL = null;
  updatePhotoPreview(null);
  showMessage(registerMsgDiv, `🎉 Empleado registrado exitosamente! ID asignado: ${newId} - Nombre: ${name}`, false);
  // Refrescar toda la interfaz
  renderAllTablesAndSelect();
  // Opcional: limpiar mensaje después de 3 segundos
  setTimeout(() => {
    if (registerMsgDiv.innerText.includes("exitosamente")) registerMsgDiv.style.display = "none";
  }, 3000);
}

// Mostrar mensaje en un contenedor específico
function showMessage(element, text, isError = false) {
  element.innerText = text;
  element.style.display = "block";
  element.className = `message ${isError ? 'error-msg' : ''}`;
  setTimeout(() => {
    if (element.innerText === text) {
      element.style.display = "none";
    }
  }, 3500);
}

// Renderizar tabla de empleados, select y registros
function renderEmployeesTable() {
  if (!employeesTbody) return;
  if (employees.length === 0) {
    employeesTbody.innerHTML = '<tr><td colspan="4">📭 No hay empleados registrados. Usa el formulario.</td></tr>';
    return;
  }
  let html = '';
  employees.forEach(emp => {
    html += `
        <tr>
          <td><strong>${emp.id}</strong></td>
          <td>${escapeHtml(emp.name)}</td>
          <td><img src="${emp.photoDataURL}" class="employee-thumb" alt="foto"></td>
          <td>${emp.registrationDate}</td>
        </tr>
    `;
  });
  employeesTbody.innerHTML = html;
}

function renderTimeRecordsTable() {
  if (!recordsTbody) return;
  if (timeRecords.length === 0) {
    recordsTbody.innerHTML = '<tr><td colspan="5">⏳ Aún no hay registros de entrada/salida</td></tr>';
    return;
  }
  // Ordenar por timestamp descendente (más reciente primero)
  const sorted = [...timeRecords].sort((a,b) => new Date(b.timestamp) - new Date(a.timestamp));
  let html = '';
  sorted.forEach(rec => {
    const employee = employees.find(emp => emp.id === rec.employeeId);
    const empName = employee ? employee.name : `ID ${rec.employeeId} (eliminado)`;
    const typeLabel = rec.type === "entrada" ? "🟢 ENTRADA" : "🔴 SALIDA";
    html += `
        <tr>
          <td>${rec.recordId}</td>
          <td>${rec.employeeId}</td>
          <td>${escapeHtml(empName)}</td>
          <td><span class="badge">${typeLabel}</span></td>
          <td>${rec.formattedDate}</td>
        </tr>
    `;
  });
  recordsTbody.innerHTML = html;
}

function populateEmployeeSelect() {
  if (!employeeSelect) return;
  let options = '<option value="">-- Selecciona un empleado (ID) --</option>';
  employees.forEach(emp => {
    options += `<option value="${emp.id}">ID ${emp.id} - ${escapeHtml(emp.name)}</option>`;
  });
  employeeSelect.innerHTML = options;
}

function renderAllTablesAndSelect() {
  renderEmployeesTable();
  renderTimeRecordsTable();
  populateEmployeeSelect();
}

// Escape básico para XSS
function escapeHtml(str) {
  if (!str) return '';
  return str.replace(/[&<>]/g, function(m) {
    if (m === '&') return '&amp;';
    if (m === '<') return '&lt;';
    if (m === '>') return '&gt;';
    return m;
  }).replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g, function(c) {
    return c;
  });
}

// ----- MANEJO DE CÁMARA Y FOTO -----
async function initCamera() {
  try {
    if (videoStream) {
      videoStream.getTracks().forEach(track => track.stop());
    }
    const stream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
    videoStream = stream;
    video.srcObject = stream;
    await video.play();
  } catch (err) {
    console.error("Error al acceder a la cámara:", err);
    photoPreviewDiv.innerHTML = '<span class="placeholder-text error">⚠️ No se pudo acceder a la cámara. Permite los permisos.</span>';
  }
}

// Tomar foto actual del video
function capturePhoto() {
  if (!video || !video.videoWidth || video.videoWidth === 0) {
    alert("La cámara no está lista aún. Espera un momento o revisa permisos.");
    return;
  }
  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  const dataURL = canvas.toDataURL('image/jpeg', 0.85);
  currentPhotoDataURL = dataURL;
  updatePhotoPreview(dataURL);
}

function resetPhoto() {
  currentPhotoDataURL = null;
  updatePhotoPreview(null);
}

function updatePhotoPreview(dataURL) {
  if (dataURL) {
    photoPreviewDiv.innerHTML = `<img src="${dataURL}" alt="Foto capturada" class="preview-img">`;
  } else {
    photoPreviewDiv.innerHTML = '<span class="placeholder-text">📸 Sin foto capturada. Presiona "Tomar foto"</span>';
  }
}

// Eliminar todos los empleados
function deleteAllEmployees() {
  if (employees.length === 0) {
    alert("No hay empleados para eliminar.");
    return;
  }
  const confirmAction = confirm("⚠️ ¿BORRAR TODOS LOS EMPLEADOS? Esto eliminará también sus fotos. Los registros de horario se mantendrán pero mostrarán empleados eliminados. ¿Continuar?");
  if (confirmAction) {
    employees = [];
    persistAll();
    renderAllTablesAndSelect();
    showMessage(registerMsgDiv, "🗑️ Todos los empleados han sido eliminados.", false);
  }
}

function deleteAllTimeRecords() {
  if (timeRecords.length === 0) {
    alert("No hay registros de horario para eliminar.");
    return;
  }
  const confirmAction = confirm("¿Seguro que quieres limpiar TODO el historial de entradas/salidas?");
  if (confirmAction) {
    timeRecords = [];
    persistAll();
    renderAllTablesAndSelect();
    showMessage(timeMsgDiv, "Historial de registros borrado completamente.", false);
  }
}

// Eventos de registro horario
function handleCheckIn() {
  const selectedVal = employeeSelect.value;
  if (!selectedVal) {
    showMessage(timeMsgDiv, "⚠️ Por favor selecciona un empleado de la lista", true);
    return;
  }
  const empId = parseInt(selectedVal, 10);
  addTimeRecord(empId, "entrada");
}

function handleCheckOut() {
  const selectedVal = employeeSelect.value;
  if (!selectedVal) {
    showMessage(timeMsgDiv, "⚠️ Selecciona un empleado para registrar salida", true);
    return;
  }
  const empId = parseInt(selectedVal, 10);
  addTimeRecord(empId, "salida");
}

// ----- INICIALIZACIÓN -----
async function setup() {
  loadData();
  renderAllTablesAndSelect();
  await initCamera();
  // Eventos
  takePhotoBtn.addEventListener('click', capturePhoto);
  resetPhotoBtn.addEventListener('click', resetPhoto);
  registerEmployeeBtn.addEventListener('click', registerEmployee);
  checkInBtn.addEventListener('click', handleCheckIn);
  checkOutBtn.addEventListener('click', handleCheckOut);
  clearAllEmployeesBtn.addEventListener('click', deleteAllEmployees);
  clearAllRecordsBtn.addEventListener('click', deleteAllTimeRecords);

  // Ocultar mensajes al inicio
  registerMsgDiv.style.display = "none";
  timeMsgDiv.style.display = "none";

  // Si no hay foto inicial, mostrar placeholder
  updatePhotoPreview(null);
}

// Al recargar o cerrar, liberar la cámara (buena práctica)
window.addEventListener('beforeunload', () => {
  if (videoStream) {
    videoStream.getTracks().forEach(track => track.stop());
  }
});

setup();