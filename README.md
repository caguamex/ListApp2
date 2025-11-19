# Lista 00-99

Aplicación web para gestionar una lista enumerada del 00-99 con dos modos de acceso: dueño e invitado.

## Características

- ✅ Lista completa del 00-99 (100 elementos)
- ✅ Modo Dueño: puede editar todos los elementos y agregar 2 imágenes por item
- ✅ Modo Invitado: solo puede rellenar celdas vacías
- ✅ Diseño de dos columnas: lista a la izquierda, imágenes a la derecha
- ✅ Funcionalidad de búsqueda
- ✅ Soporte para 2 imágenes por elemento (solo modo dueño)
- ✅ Panel derecho que muestra imágenes al seleccionar un item
- ✅ Persistencia de datos en servidor
- ✅ Modo daemon: servidor sigue funcionando aunque cierres la terminal

## Instalación

1. Instala las dependencias:
```bash
npm install
```

2. Inicia el servidor:
```bash
npm start
```

3. Abre tu navegador en: `http://localhost:3000`

## Uso

### Modo Dueño
- Puede editar cualquier elemento de la lista
- Puede añadir, modificar o eliminar texto
- Puede añadir o eliminar fotos
- Tiene acceso completo a todas las funcionalidades

### Modo Invitado
- Solo puede editar elementos que estén vacíos (sin texto ni foto)
- Puede añadir texto y fotos a elementos vacíos
- No puede modificar elementos que ya tienen contenido

## Tecnologías

- Frontend: HTML5, CSS3, JavaScript (Vanilla)
- Backend: Node.js con Express
- Almacenamiento: JSON file

## Acceso Público (Desde cualquier dispositivo)

### Opción 1: Modo Daemon (Recomendado - No se cierra al cerrar terminal)

Para hacer la web accesible desde cualquier dispositivo y que siga funcionando aunque cierres la terminal:

```bash
npm run daemon
```

Esto iniciará el servidor en modo daemon que seguirá funcionando aunque cierres la terminal. Verás una URL pública que puedes compartir con cualquiera.

**Para detener el servidor daemon:**
```bash
# Buscar el proceso
Get-Process -Name node | Where-Object { $_.Path -like '*LISTA*' }

# Detenerlo (reemplaza PID con el número del proceso)
Stop-Process -Id <PID> -Force
```

### Opción 2: Modo Público Normal

Para hacer la web accesible desde cualquier dispositivo (se cierra al cerrar terminal):

```bash
npm run public
```

Esto iniciará el servidor y creará automáticamente un túnel público usando cloudflared. Verás una URL pública que puedes compartir con cualquiera.

### Opción 3: Acceso en Red Local

Para acceder solo desde dispositivos en la misma red:

```bash
npm start
```

El servidor mostrará automáticamente tu IP local. Accede desde otro dispositivo usando esa IP.

### Compartir enlace de invitado

- **Desde la aplicación**: Haz clic en el botón "📋 Compartir Enlace Invitado" en el header
- El enlace se copiará automáticamente al portapapeles
- Si usas modo público, el enlace funcionará desde cualquier lugar del mundo

### Características del Modo Invitado

Cuando alguien accede con el enlace de invitado (`?mode=guest`):
- Se activa automáticamente el modo invitado
- Solo puede editar elementos vacíos (sin nombre)
- No puede cambiar de modo
- El selector de modo se oculta automáticamente
- No puede modificar el estado "Pagado"

## Estructura del proyecto

```
LISTA/
├── index.html      # Página principal
├── styles.css      # Estilos
├── app.js          # Lógica del frontend
├── server.js       # Servidor Express
├── package.json    # Dependencias
└── data.json       # Datos (se crea automáticamente)
```

