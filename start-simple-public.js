// Versión simple usando localtunnel (más fácil de usar)
const { spawn } = require('child_process');
const express = require('express');
const fs = require('fs').promises;
const path = require('path');
const cors = require('cors');
const os = require('os');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data.json');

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

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.static(__dirname));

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

app.get('/api/server-info', (req, res) => {
    const localIP = getLocalIP();
    const host = req.get('host') || '';
    const isPublic = host.includes('loca.lt') || 
                     host.includes('localtunnel') ||
                     host.includes('trycloudflare.com') || 
                     host.includes('ngrok.io');
    
    res.json({
        localIP: localIP,
        port: PORT,
        guestUrl: `http://${localIP}:${PORT}?mode=guest`,
        publicUrl: isPublic ? `https://${host}` : null
    });
});

app.listen(PORT, async () => {
    const localIP = getLocalIP();
    console.log('\n========================================');
    console.log('🚀 Servidor iniciado');
    console.log('========================================');
    console.log(`📱 Local:  http://localhost:${PORT}`);
    console.log(`🌐 Red:    http://${localIP}:${PORT}`);
    console.log('========================================\n');
    
    await initializeDataFile();
    
    console.log('🌍 Creando túnel público con localtunnel...\n');
    console.log('⏳ Esto puede tardar unos segundos...\n');
    
    const tunnel = spawn('npx', ['-y', 'localtunnel', '--port', PORT.toString()], {
        shell: true,
        stdio: 'inherit'
    });

    tunnel.on('close', (code) => {
        if (code !== 0) {
            console.log('\n⚠️  Error con localtunnel');
            console.log('💡 Alternativas:\n');
            console.log('   1. ngrok: npx ngrok http 3000');
            console.log('   2. cloudflared: npx cloudflared tunnel --url http://localhost:3000\n');
        }
    });
});


