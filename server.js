const express = require('express');
const fs = require('fs').promises;
const path = require('path');
const cors = require('cors');
const os = require('os');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data.json');

// Función para obtener la IP local
function getLocalIP() {
    const interfaces = os.networkInterfaces();
    for (const name of Object.keys(interfaces)) {
        for (const iface of interfaces[name]) {
            if (iface.family === 'IPv4' && !iface.internal) {
                return iface.address;
            }
        }
    }
    return 'localhost';
}

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.static(__dirname));

// Inicializar archivo de datos si no existe
async function initializeDataFile() {
    try {
        await fs.access(DATA_FILE);
    } catch {
        // Crear datos iniciales
        const initialData = Array.from({ length: 100 }, (_, i) => ({
            number: String(i).padStart(2, '0'),
            nombre: '',
            pagado: false,
            foto1: null,
            foto2: null
        }));
        await fs.writeFile(DATA_FILE, JSON.stringify(initialData, null, 2));
    }
}

// GET /api/items - Obtener todos los items
app.get('/api/items', async (req, res) => {
    try {
        await initializeDataFile();
        const data = await fs.readFile(DATA_FILE, 'utf8');
        res.json(JSON.parse(data));
    } catch (error) {
        console.error('Error leyendo datos:', error);
        res.status(500).json({ error: 'Error al leer los datos' });
    }
});

// POST /api/items - Guardar todos los items
app.post('/api/items', async (req, res) => {
    try {
        const items = req.body;
        await fs.writeFile(DATA_FILE, JSON.stringify(items, null, 2));
        res.json({ success: true });
    } catch (error) {
        console.error('Error guardando datos:', error);
        res.status(500).json({ error: 'Error al guardar los datos' });
    }
});

// GET /api/server-info - Obtener información del servidor (IP de red)
app.get('/api/server-info', (req, res) => {
    const localIP = getLocalIP();
    // Detectar si estamos en un túnel público (cloudflare, ngrok, etc.)
    const host = req.get('host') || '';
    const isPublic = host.includes('trycloudflare.com') || 
                     host.includes('ngrok.io') || 
                     host.includes('localtunnel') ||
                     host.includes('serveo.net');
    
    res.json({
        localIP: localIP,
        port: PORT,
        guestUrl: `http://${localIP}:${PORT}?mode=guest`,
        publicUrl: isPublic ? `https://${host}` : null
    });
});

// Iniciar servidor
app.listen(PORT, () => {
    const localIP = getLocalIP();
    console.log('\n========================================');
    console.log('🚀 Servidor iniciado correctamente');
    console.log('========================================');
    console.log(`📱 Acceso local:    http://localhost:${PORT}`);
    console.log(`🌐 Acceso en red:   http://${localIP}:${PORT}`);
    console.log(`🔗 Enlace invitado: http://${localIP}:${PORT}?mode=guest`);
    console.log('========================================\n');
    initializeDataFile();
});

