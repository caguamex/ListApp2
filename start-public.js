// Script simple para iniciar con túnel público usando cloudflared (más confiable)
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
    res.json({
        localIP: localIP,
        port: PORT,
        guestUrl: `http://${localIP}:${PORT}?mode=guest`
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
    
    // Intentar usar cloudflared (más confiable)
    console.log('🌍 Creando túnel público con cloudflared...\n');
    
    const cloudflared = spawn('npx', ['-y', 'cloudflared', 'tunnel', '--url', `http://localhost:${PORT}`], {
        shell: true
    });

    cloudflared.stdout.on('data', (data) => {
        const output = data.toString();
        process.stdout.write(output);
        
        const urlMatch = output.match(/https?:\/\/[a-z0-9-]+\.trycloudflare\.com/);
        if (urlMatch) {
            const publicUrl = urlMatch[0];
            console.log('\n========================================');
            console.log('✅ TÚNEL PÚBLICO CREADO');
            console.log('========================================');
            console.log(`🌍 URL Pública:     ${publicUrl}`);
            console.log(`🔗 Enlace Invitado: ${publicUrl}?mode=guest`);
            console.log('========================================\n');
            console.log('✅ Comparte esta URL para acceso desde cualquier dispositivo\n');
        }
    });

    cloudflared.stderr.on('data', (data) => {
        process.stderr.write(data);
    });

    cloudflared.on('close', (code) => {
        if (code !== 0) {
            console.log('\n⚠️  Error con cloudflared. Usa una alternativa:\n');
            console.log('   npx localtunnel --port 3000');
            console.log('   o instala ngrok: npx ngrok http 3000\n');
        }
    });
});


