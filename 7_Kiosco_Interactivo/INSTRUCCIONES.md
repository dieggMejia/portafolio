# 📚 Sistema de Registro de Biblioteca - Guía de Instalación

## Requisitos Previos

Instalar **Node.js** (v18 o superior): https://nodejs.org/

---

## Instalación paso a paso

### 1️⃣ Instalar dependencias del BACKEND

Abrir una terminal (CMD o PowerShell) dentro de la carpeta `server`:

```bash
cd server
npm install
```

### 2️⃣ Generar el cliente de Prisma

Aún dentro de la carpeta `server`:

```bash
npx prisma generate
```

### 3️⃣ Iniciar el BACKEND

```bash
npm run dev
```

Deberías ver: `🚀 Servidor corriendo en http://localhost:3001`

### 4️⃣ Instalar dependencias del FRONTEND

Abrir **otra** terminal en la carpeta raíz del proyecto:

```bash
npm install
```

### 5️⃣ Iniciar el FRONTEND

```bash
npm run dev
```

Deberías ver: `Local: http://localhost:5173/`

---

## 🖥️ Acceder al Sistema

| Vista | URL |
|-------|-----|
| **Kiosco (Registro)** | http://localhost:5173/kiosk |
| **Panel Admin** | http://localhost:5173/admin |

---

## 🔑 CIPs de Prueba

El sistema tiene **8,000 estudiantes** precargados.
Los CIPs van desde `CIP00001` hasta `CIP08000`.

Ejemplos: `CIP00010`, `CIP00050`, `CIP00100`, `CIP00500`

---

## ⚠️ Notas Importantes

- El BACKEND debe estar corriendo ANTES de usar el frontend.
- La base de datos SQLite ya está incluida (`server/prisma/dev.db`).
- No es necesario crear la base de datos, ya viene lista con todos los datos.
