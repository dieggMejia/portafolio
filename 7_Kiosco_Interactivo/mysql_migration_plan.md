# 🗄️ Plan de Migración a MySQL - Sistema de Kiosco UEES

Como DBA, he diseñado esta estrategia para escalar el sistema hacia una arquitectura persistente y concurrente utilizando **MySQL 8.0+**.

---

## 🏗️ 1. Script de Estructura (Schema)

Se han optimizado los tipos de datos y se han definido índices estratégicos para garantizar consultas de sub-segundo en tablas de alto crecimiento.

```sql
CREATE DATABASE IF NOT EXISTS library_kiosk CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE library_kiosk;

-- 1. Tabla de Áreas/Salas
CREATE TABLE areas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    parent_area VARCHAR(100),
    capacity INT DEFAULT 20,
    is_active BOOLEAN DEFAULT TRUE,
    INDEX idx_area_name (name)
) ENGINE=InnoDB;

-- 2. Logs de Acceso (Optimizado para búsquedas por CIP y Tiempo)
CREATE TABLE access_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    student_cip VARCHAR(20) NOT NULL,
    student_name VARCHAR(150) NOT NULL,
    career VARCHAR(100),
    area_id INT NOT NULL,
    entry_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    exit_time DATETIME NULL,
    FOREIGN KEY (area_id) REFERENCES areas(id) ON DELETE CASCADE,
    INDEX idx_student_cip (student_cip),
    INDEX idx_entry_time (entry_time)
) ENGINE=InnoDB;

-- 3. Gestión de Préstamos de Equipos
CREATE TABLE loans (
    id INT AUTO_INCREMENT PRIMARY KEY,
    student_cip VARCHAR(20) NOT NULL,
    student_name VARCHAR(150) NOT NULL,
    career VARCHAR(100),
    item_type VARCHAR(50) NOT NULL,
    inventory_code VARCHAR(50),
    status ENUM('ACTIVO', 'DEVUELTO', 'VENCIDO') DEFAULT 'ACTIVO',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    return_time DATETIME NULL,
    INDEX idx_loan_cip (student_cip),
    INDEX idx_loan_status (status),
    INDEX idx_inventory (inventory_code)
) ENGINE=InnoDB;

-- 4. Recursos Sincronizados (Koha Integration)
CREATE TABLE kiosk_resources (
    id INT AUTO_INCREMENT PRIMARY KEY,
    koha_itemnumber VARCHAR(50) UNIQUE NOT NULL,
    resource_type VARCHAR(30) NOT NULL,
    display_name VARCHAR(100) NOT NULL,
    is_available BOOLEAN DEFAULT TRUE,
    is_blocked BOOLEAN DEFAULT FALSE,
    loan_expiry DATETIME NULL,
    last_sync DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_resource_type (resource_type)
) ENGINE=InnoDB;
```

---

## 🔌 2. Configuración de Conexión (Node.js)

Para maximizar el rendimiento, utilizaremos un **Connection Pool**. Esto evita la sobrecarga de abrir y cerrar conexiones en cada petición.

### Opción A: Usando Prisma (Recomendado para el proyecto actual)
Solo requiere actualizar el `.env`:
```env
DATABASE_URL="mysql://kiosk_user:contraseña_segura@localhost:3306/library_kiosk"
```

### Opción B: Raw Connection Pool (mysql2)
```javascript
const mysql = require('mysql2/promise');

const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: 'library_kiosk',
    waitForConnections: true,
    connectionLimit: 10, // Ajustar según concurrencia esperada
    queueLimit: 0
});

module.exports = pool;
```

---

## 🔄 3. Lógica de Migración

Para mover los datos de SQLite a MySQL sin pérdida de información:

1.  **Exportación**: Usar el comando `.dump` de SQLite para generar un archivo SQL comprimido.
2.  **Limpieza**: Los dialectos de SQLite y MySQL difieren. Es necesario remover las comillas dobles `"` y cambiarlas por backticks `` ` ``.
3.  **Importación**:
    ```bash
    # Usando una herramienta como 'sqlite3-to-mysql' o un script manual en Python
    pip install sqlite3-to-mysql
    sqlite3-to-mysql -f ./server/prisma/dev.db -t access_logs areas loans -u kiosk_user -p -d library_kiosk
    ```

---

## 🛡️ 4. Seguridad y Privilegios

Siguiendo el principio de **Mínimo Privilegio**, crearemos un usuario dedicado que no pueda borrar la base de datos completa.

```sql
-- Crear usuario dedicado
CREATE USER 'kiosk_app'@'localhost' IDENTIFIED BY 'PASSWORD_AQUI';

-- Otorgar solo permisos DML (Data Manipulation Language)
GRANT SELECT, INSERT, UPDATE, DELETE ON library_kiosk.* TO 'kiosk_app'@'localhost';

-- Aplicar cambios
FLUSH PRIVILEGES;
```

---

## 🚀 5. Instrucciones de Servidor

### En Linux (Ubuntu)
```bash
sudo apt update
sudo apt install mysql-server -y
sudo mysql_secure_installation
# Entrar a MySQL
sudo mysql -u root -p < esquema.sql
```

### En Windows
1. Descargar **MySQL Installer** desde el sitio oficial.
2. Elegir "Server Only".
3. Durante la configuración, seleccionar "Strong Password Encryption".
4. Abrir **MySQL Command Line Client** y ejecutar el script de esquema.

---
**Nota de DBA:** MySQL permitirá manejar reportes pesados y miles de registros mensuales de ingreso sin degradar el tiempo de respuesta del Kiosco.
