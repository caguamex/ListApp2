// Estado de la aplicación
let currentMode = 'owner'; // 'owner' o 'guest'
let items = [];
let currentEditingIndex = null;
let isGuestLink = false; // Si se accedió por enlace de invitado
let serverInfo = null; // Información del servidor (IP de red)
let showInitialScreen = true; // Controlar si mostrar pantalla inicial

// API base URL
// const API_URL = window.location.origin;
const API_URL = ''; // usar rutas relativas: fetch(API_URL + '/api/items') => '/api/items'

// Inicialización
document.addEventListener('DOMContentLoaded', async () => {
    // Verificar parámetros de URL
    const urlParams = new URLSearchParams(window.location.search);
    const modeParam = urlParams.get('mode');
    
    if (modeParam === 'guest') {
        currentMode = 'guest';
        isGuestLink = true;
        // Ocultar selector de modo para invitados
        document.querySelector('.mode-selector').style.display = 'none';
        showInitialScreen = true; // Invitados siempre empiezan con pantalla inicial
    }
    
    // Obtener información del servidor (IP de red)
    await loadServerInfo();
    
    await loadData();
    setupEventListeners();
    updateUIForMode();
    
    // Mostrar pantalla inicial solo para invitados
    if (currentMode === 'guest') {
        showInitialScreenWithPhoto1();
    } else {
        showList();
    }
});

// Cargar información del servidor
async function loadServerInfo() {
    try {
        const response = await fetch(`${API_URL}/api/server-info`);
        if (response.ok) {
            serverInfo = await response.json();
        }
    } catch (error) {
        console.error('Error cargando información del servidor:', error);
    }
}

// Cargar datos del servidor
async function loadData() {
    try {
        const response = await fetch(`${API_URL}/api/items`);
        if (response.ok) {
            items = await response.json();
            // Migrar datos antiguos si es necesario
            items = items.map(item => {
                if (item.text !== undefined && item.nombre === undefined) {
                    return {
                        number: item.number,
                        nombre: item.text || '',
                        pagado: item.pagado !== undefined ? item.pagado : false,
                        foto1: item.foto1 || null,
                        foto2: item.foto2 || null
                    };
                }
                return {
                    number: item.number,
                    nombre: item.nombre || '',
                    pagado: item.pagado !== undefined ? item.pagado : false,
                    foto1: item.foto1 || null,
                    foto2: item.foto2 || null
                };
            });
        } else {
            // Si no hay datos, inicializar con items vacíos
            items = Array.from({ length: 100 }, (_, i) => ({
                number: String(i).padStart(2, '0'),
                nombre: '',
                pagado: false,
                foto1: null,
                foto2: null
            }));
        }
    } catch (error) {
        console.error('Error cargando datos:', error);
        // Inicializar con items vacíos si hay error
        items = Array.from({ length: 100 }, (_, i) => ({
            number: String(i).padStart(2, '0'),
            nombre: '',
            pagado: false,
            foto1: null,
            foto2: null
        }));
    }
}

// Guardar datos en el servidor
async function saveData() {
    try {
        await fetch(`${API_URL}/api/items`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(items)
        });
    } catch (error) {
        console.error('Error guardando datos:', error);
    }
}

// Configurar event listeners
function setupEventListeners() {
    // Botones de modo (solo si no es enlace de invitado)
    if (!isGuestLink) {
        document.getElementById('ownerBtn').addEventListener('click', () => switchMode('owner'));
        document.getElementById('guestBtn').addEventListener('click', () => switchMode('guest'));
    }
    
    // Botón de compartir enlace de invitado
    const shareBtn = document.getElementById('shareBtn');
    if (shareBtn) {
        shareBtn.addEventListener('click', copyGuestLink);
    }

    // Botón "Quiero un boleto"
    document.getElementById('wantTicketBtn').addEventListener('click', () => {
        showList();
    });

    // Modal
    document.querySelector('.close').addEventListener('click', closeModal);
    document.getElementById('cancelBtn').addEventListener('click', closeModal);
    document.getElementById('saveBtn').addEventListener('click', saveItem);
    document.getElementById('pagadoCheckbox').addEventListener('change', handlePagadoChange);

    // Cerrar modal al hacer clic fuera
    window.addEventListener('click', (e) => {
        const modal = document.getElementById('editModal');
        if (e.target === modal) {
            closeModal();
        }
    });
}

// Cambiar modo
function switchMode(mode) {
    currentMode = mode;
    document.getElementById('ownerBtn').classList.toggle('active', mode === 'owner');
    document.getElementById('guestBtn').classList.toggle('active', mode === 'guest');
    renderTable();
    updateUIForMode();
}

// Actualizar UI según el modo
function updateUIForMode() {
    if (isGuestLink) {
        // Si es enlace de invitado, mostrar indicador
        const header = document.querySelector('header h1');
        header.innerHTML = 'Lista 00-99 <span style="font-size: 0.6em; display: block; margin-top: 10px; opacity: 0.9;">(Modo Invitado)</span>';
    }
}

// Mostrar pantalla inicial con foto 1
function showInitialScreenWithPhoto1() {
    // Buscar la primera foto1 disponible en los items
    let photo1Url = null;
    for (let item of items) {
        if (item.foto1) {
            photo1Url = item.foto1;
            break;
        }
    }
    
    const initialScreen = document.getElementById('initialScreen');
    const listContainer = document.getElementById('listContainer');
    const initialPhoto = document.getElementById('initialPhoto');
    
    if (photo1Url) {
        initialPhoto.src = photo1Url;
        initialPhoto.style.display = 'block';
    } else {
        initialPhoto.style.display = 'none';
    }
    
    initialScreen.style.display = 'flex';
    listContainer.style.display = 'none';
}

// Mostrar lista
function showList() {
    const initialScreen = document.getElementById('initialScreen');
    const listContainer = document.getElementById('listContainer');
    
    initialScreen.style.display = 'none';
    listContainer.style.display = 'block';
    renderTable();
}

// Renderizar tabla
function renderTable() {
    const container = document.getElementById('listContainer');
    container.innerHTML = '';

    // Crear tabla
    const table = document.createElement('table');
    table.className = 'data-table';
    
    // Encabezados
    const thead = document.createElement('thead');
    thead.innerHTML = `
        <tr>
            <th>Número</th>
            <th>Nombre del Participante</th>
            <th>Pagado</th>
        </tr>
    `;
    table.appendChild(thead);

    // Cuerpo de la tabla
    const tbody = document.createElement('tbody');
    
    items.forEach((item, index) => {
        const row = document.createElement('tr');
        const isEmpty = !item.nombre;
        const canEdit = currentMode === 'owner' || (currentMode === 'guest' && isEmpty);
        
        if (isEmpty) {
            row.classList.add('empty-row');
        }
        
        if (item.nombre) {
            row.classList.add('has-name');
        }

        row.innerHTML = `
            <td class="number-cell">${item.number}</td>
            <td class="name-cell ${isEmpty ? 'empty' : ''}">${item.nombre || ''}</td>
            <td class="status-cell">
                <span class="status-badge ${item.pagado ? 'pagado' : 'no-pagado'}">
                    ${item.pagado ? 'Pagado' : 'No Pagado'}
                </span>
            </td>
        `;

        if (canEdit) {
            row.style.cursor = 'pointer';
            row.addEventListener('click', () => openEditModal(index));
        } else {
            row.style.cursor = 'default';
        }

        tbody.appendChild(row);
    });

    table.appendChild(tbody);
    container.appendChild(table);
}

// Abrir modal de edición
function openEditModal(index) {
    currentEditingIndex = index;
    const item = items[index];
    
    document.getElementById('modalNumber').textContent = item.number;
    document.getElementById('editNombre').value = item.nombre || '';
    document.getElementById('editNombre').disabled = currentMode === 'guest' && item.nombre ? true : false;
    document.getElementById('pagadoCheckbox').checked = item.pagado || false;
    document.getElementById('pagadoCheckbox').disabled = currentMode === 'guest';

    document.getElementById('editModal').style.display = 'block';
}

// Cerrar modal
function closeModal() {
    document.getElementById('editModal').style.display = 'none';
    currentEditingIndex = null;
}

// Manejar cambio de estado pagado
function handlePagadoChange(e) {
    if (currentEditingIndex !== null) {
        items[currentEditingIndex].pagado = e.target.checked;
    }
}

// Guardar item
async function saveItem() {
    if (currentEditingIndex === null) return;

    const nombre = document.getElementById('editNombre').value;
    const pagado = document.getElementById('pagadoCheckbox').checked;

    const wasEmpty = !items[currentEditingIndex].nombre;
    const isNowFilled = nombre.trim() !== '';

    items[currentEditingIndex].nombre = nombre;
    items[currentEditingIndex].pagado = pagado;

    await saveData();
    renderTable();
    closeModal();
    
    // Si es invitado y llenó un espacio vacío, mostrar opción de método de pago
    if (currentMode === 'guest' && wasEmpty && isNowFilled) {
        showPaymentMethodOption();
    }
}

// Mostrar opción de método de pago
function showPaymentMethodOption() {
    const imagesPlaceholder = document.getElementById('imagesPlaceholder');
    
    imagesPlaceholder.innerHTML = `
        <div class="payment-option">
            <h3>✅ ¡Registro completado!</h3>
            <p>Tu nombre ha sido registrado exitosamente.</p>
            <button id="showPaymentBtn" class="payment-option-btn">💳 Este es el método de pago</button>
        </div>
    `;
    
    // Agregar event listener al botón
    document.getElementById('showPaymentBtn').addEventListener('click', showPaymentMethod);
}

// Mostrar método de pago (foto 2)
function showPaymentMethod() {
    // Buscar la primera foto2 disponible
    let photo2Url = null;
    for (let item of items) {
        if (item.foto2) {
            photo2Url = item.foto2;
            break;
        }
    }
    
    if (photo2Url) {
        const paymentPanel = document.getElementById('paymentMethodPanel');
        const imagesPlaceholder = document.getElementById('imagesPlaceholder');
        const paymentPhoto = document.getElementById('paymentPhoto');
        
        paymentPhoto.src = photo2Url;
        paymentPhoto.style.display = 'block';
        paymentPhoto.style.maxWidth = '100%';
        paymentPhoto.style.height = 'auto';
        paymentPhoto.style.borderRadius = '10px';
        paymentPhoto.style.boxShadow = '0 4px 8px rgba(0,0,0,0.2)';
        
        imagesPlaceholder.style.display = 'none';
        paymentPanel.style.display = 'block';
    }
}

// Copiar enlace de invitado
async function copyGuestLink() {
    let guestUrl;
    
    // Intentar obtener información actualizada del servidor
    try {
        const response = await fetch(`${API_URL}/api/server-info`);
        if (response.ok) {
            const info = await response.json();
            // Preferir URL pública si está disponible
            if (info.publicUrl) {
                guestUrl = `${info.publicUrl}?mode=guest`;
            } else {
                guestUrl = info.guestUrl || `${window.location.origin}${window.location.pathname}?mode=guest`;
            }
        } else {
            guestUrl = `${window.location.origin}${window.location.pathname}?mode=guest`;
        }
    } catch {
        // Si hay error, usar la URL actual
        guestUrl = `${window.location.origin}${window.location.pathname}?mode=guest`;
    }
    
    // Copiar al portapapeles
    navigator.clipboard.writeText(guestUrl).then(() => {
        const btn = document.getElementById('shareBtn');
        const originalText = btn.textContent;
        btn.textContent = '¡Enlace copiado!';
        btn.style.background = '#27ae60';
        
        setTimeout(() => {
            btn.textContent = originalText;
            btn.style.background = '';
        }, 2000);
    }).catch(err => {
        // Fallback para navegadores que no soportan clipboard API
        const textarea = document.createElement('textarea');
        textarea.value = guestUrl;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        try {
            document.execCommand('copy');
            const btn = document.getElementById('shareBtn');
            const originalText = btn.textContent;
            btn.textContent = '¡Enlace copiado!';
            btn.style.background = '#27ae60';
            setTimeout(() => {
                btn.textContent = originalText;
                btn.style.background = '';
            }, 2000);
        } catch (err) {
            alert('No se pudo copiar el enlace. Enlace: ' + guestUrl);
        }
        document.body.removeChild(textarea);
    });
}

/* ---------- IndexedDB helpers y enqueue + saveTransfer ---------- */
function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('lista-db', 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('outbox')) db.createObjectStore('outbox', { autoIncrement: true });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function enqueueOutbox(data) {
  return openDB().then(db => new Promise((resolve, reject) => {
    const tx = db.transaction('outbox', 'readwrite');
    tx.objectStore('outbox').add(data);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  }));
}

async function saveTransfer(data) {
  try {
    await enqueueOutbox(data);
    if ('serviceWorker' in navigator && 'SyncManager' in window) {
      const reg = await navigator.serviceWorker.ready;
      await reg.sync.register('sync-transfers');
      console.log('Sync registrado');
    } else {
      try {
        await fetch('/api/transfers', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        });
        console.log('Enviado inmediatamente (fallback).');
      } catch (err) {
        console.log('No hay red; quedó en outbox.');
      }
    }
  } catch (err) {
    console.error('Error saving transfer:', err);
  }
}

/* Asociar al botón "VER DATOS DE TRANSFERENCIA": encola y muestra modal */
document.addEventListener('DOMContentLoaded', function() {
  const transferBtn = document.getElementById('showTransferDataBtn');
  if (transferBtn) {
    transferBtn.addEventListener('click', async () => {
      const demo = { tipo: 'transferencia', fecha: Date.now(), referencia: 'visualizacion' };
      await saveTransfer(demo);
      const modal = document.getElementById('modalTransfer');
      if (modal) modal.style.display = 'flex';
    });
  }
});
