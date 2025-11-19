const express = require('express');
const fs = require('fs').promises;
const path = require('path');
const cors = require('cors');
const os = require('os');
const { spawn } = require('child_process');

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
        const initialData = Array.from({ length: 100 }, (_, i) => ({
            number: String(i).padStart(2, '0'),
            nombre: '',
            pagado: false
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

// GET /api/server-info - Obtener información del servidor
app.get('/api/server-info', (req, res) => {
    const localIP = getLocalIP();
    res.json({
        localIP: localIP,
        port: PORT,
        guestUrl: `http://${localIP}:${PORT}?mode=guest`,
        publicUrl: process.env.PUBLIC_URL || null
    });
});

// Iniciar servidor
app.listen(PORT, async () => {
    const localIP = getLocalIP();
    console.log('\n========================================');
    console.log('🚀 Servidor iniciado correctamente');
    console.log('========================================');
    console.log(`📱 Acceso local:    http://localhost:${PORT}`);
    console.log(`🌐 Acceso en red:   http://${localIP}:${PORT}`);
    console.log(`🔗 Enlace invitado: http://${localIP}:${PORT}?mode=guest`);
    console.log('========================================\n');
    
    await initializeDataFile();
    
    // Intentar crear túnel público con localhost.run
    console.log('🌍 Intentando crear túnel público...\n');
    createPublicTunnel();
});

// Crear túnel público usando localhost.run
function createPublicTunnel() {
    // Usar ssh para crear túnel con localhost.run (gratis, sin instalación)
    const ssh = spawn('ssh', [
        '-R', '80:localhost:3000',
        '-o', 'StrictHostKeyChecking=no',
        '-o', 'UserKnownHostsFile=/dev/null',
        'serveo.net'
    ]);

    ssh.stdout.on('data', (data) => {
        const output = data.toString();
        console.log(output);
        
        // Buscar la URL pública en la salida
        const urlMatch = output.match(/https?:\/\/[^\s]+/);
        if (urlMatch) {
            const publicUrl = urlMatch[0];
            process.env.PUBLIC_URL = publicUrl;
            console.log('\n========================================');
            console.log('✅ TÚNEL PÚBLICO CREADO');
            console.log('========================================');
            console.log(`🌍 URL Pública:     ${publicUrl}`);
            console.log(`🔗 Enlace Invitado: ${publicUrl}?mode=guest`);
            console.log('========================================\n');
            console.log('⚠️  Comparte esta URL para acceso desde cualquier dispositivo\n');
        }
    });

    ssh.stderr.on('data', (data) => {
        const error = data.toString();
        if (!error.includes('Warning: Permanently added')) {
            console.error('Error en túnel:', error);
            console.log('\n💡 Alternativa: Usa ngrok o localhost.run manualmente');
            console.log('   ngrok: npx ngrok http 3000');
            console.log('   localhost.run: ssh -R 80:localhost:3000 serveo.net\n');
        }
    });

    ssh.on('close', (code) => {
        if (code !== 0) {
            console.log('\n⚠️  No se pudo crear túnel automático');
            console.log('💡 Usa una de estas alternativas:\n');
            console.log('   1. ngrok:');
            console.log('      npx ngrok http 3000\n');
            console.log('   2. localhost.run:');
            console.log('      ssh -R 80:localhost:3000 serveo.net\n');
            console.log('   3. cloudflared:');
            console.log('      npx cloudflared tunnel --url http://localhost:3000\n');
        }
    });
}


