# 🚀 Guía Técnica de Despliegue: Sistema de Kiosco de Biblioteca

Esta guía detalla los pasos para el despliegue y ejecución del sistema de kiosco automatizado desde cero. El sistema utiliza una arquitectura desacoplada con un frontend en React (Vite) y un backend en Node.js (Express) con base de datos SQLite.

## 📋 1. Requerimientos del Sistema

### Core Tecnológico
- **Node.js**: v18.0.0 o superior (Recomendado v20 LTS).
- **npm**: v9.0.0 o superior.
- **Base de Datos**: SQLite 3 (autogestionada vía Prisma).
- **Navegador**: Chrome / Edge (para el kiosco y auto-login de Koha).

### Dependencias de Red
- Acceso HTTPS al servidor de Koha (puerto 801 típicamente).
- Acceso HTTPS a la API de la Universidad (`sis.uees.edu.sv`).
- Acceso a APIs de Google (Calendar) para gestión de salas.

---

## ⚙️ 2. Configuración del Entorno (.env)

Cree un archivo `.env` en el directorio `/server`. Copie y adapte las siguientes variables:

```env
PORT=3001
DATABASE_URL="file:./dev.db"

# API Universidad
UNIVERSITY_API_URL=https://sis.uees.edu.sv/auth-biblioteca.php
UNIVERSITY_API_USER=su_usuario_api
UNIVERSITY_API_KEY=su_llave_api

# Integración Koha (Staff Interface)
KOHA_INTRANET_URL=https://biblioteca.uees.edu.sv:801
KOHA_STAFF_USER=Kioscoad
KOHA_STAFF_PASS=Kioscoad

# Google Calendar
GCAL_PRIMARY_ID=bibliouees.central@gmail.com
```
> [!IMPORTANT]
> El archivo `server/src/services/google-auth.json` debe estar presente para habilitar la consulta de salas en tiempo real.

---

## 🛠️ 3. Instalación Paso a Paso

### En Windows (PowerShell)
```powershell
# 1. Clonar o copiar el proyecto
cd library-access-app

# 2. Instalar dependencias del Cliente
npm install

# 3. Instalar dependencias del Servidor
cd server
npm install

# 4. Inicializar Base de Datos (Prisma)
npx prisma generate
npx prisma db push
```

### En Linux (Ubuntu/Debian)
```bash
# 1. Preparar entorno
sudo apt update && sudo apt install nodejs npm -y

# 2. Instalar dependencias (Frontend y Backend)
npm install
cd server && npm install

# 3. Preparar DB
npx prisma generate
npx prisma db push
```

---

## 🚀 4. Ejecución

### Modo Desarrollo
Para depuración y cambios en tiempo real:
- **Frontend**: `npm run dev` (puerto 5173).
- **Backend**: `cd server && npm run dev` (puerto 3001).

### Modo Producción (PM2)
Se recomienda **PM2** para mantener el servidor vivo y manejar reinicios automáticos.

```bash
# Instalar PM2 globalmente
npm install -g pm2

# Iniciar servidor backend
cd server
pm2 start src/app.js --name "kiosk-api"

# Construir y servir frontend
cd ..
npm run build
# El contenido de /dist debe ser servido por Nginx o Apache
```

---

## 🔧 5. Troubleshooting (Solución de Errores)

### 1. Error de SSL: `SEC_E_CERT_EXPIRED`
**Síntoma:** No se pueden validar estudiantes de la universidad.  
**Causa:** El certificado del servidor `sis.uees.edu.sv` ha expirado.  
**Solución:** En `universityApi.js`, asegurar el uso de `https.Agent({ rejectUnauthorized: false })`.

### 2. Puerto 3001 ya ocupado
**Síntoma:** El servidor backend falla al iniciar.  
**Solución:** 
- Windows: `netstat -ano | findstr :3001` y luego `taskkill /F /PID <PID>`.
- Linux: `sudo fuser -k 3001/tcp`.

### 3. Fallo de Conexión con Koha
**Síntoma:** Préstamos o devoluciones fallan con "Error de comunicación".  
**Solución:** 
- Verificar que el servidor tenga acceso al puerto 801 de la IP de Koha.
- Confirmar que el usuario `Kioscoad` tenga permisos de circulación en Koha.

---
**Generado por el Equipo de DevOps - UEES Library Project**
