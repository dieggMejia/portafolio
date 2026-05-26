-- ============================================================
--  SETUP BASE DE DATOS - Kiosco Biblioteca UEES
--  Ejecutar en MySQL antes de correr el sistema por primera vez
--  Comando: mysql -u root -p < setup_mysql.sql
-- ============================================================

CREATE DATABASE IF NOT EXISTS library_kiosk CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE USER IF NOT EXISTS 'kiosk_user'@'localhost' IDENTIFIED BY 'CAMBIA_ESTA_PASSWORD';
GRANT ALL PRIVILEGES ON library_kiosk.* TO 'kiosk_user'@'localhost';
FLUSH PRIVILEGES;

USE library_kiosk;

CREATE TABLE IF NOT EXISTS Area (
  id INT NOT NULL AUTO_INCREMENT,
  name VARCHAR(255) NOT NULL,
  parentArea VARCHAR(255),
  capacity INT NOT NULL DEFAULT 20,
  isActive BOOLEAN NOT NULL DEFAULT true,
  PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS AccessLog (
  id INT NOT NULL AUTO_INCREMENT,
  studentCip VARCHAR(255) NOT NULL,
  studentName VARCHAR(255) NOT NULL,
  career VARCHAR(255) NOT NULL,
  areaId INT NOT NULL,
  entryTime DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  exitTime DATETIME,
  PRIMARY KEY (id),
  INDEX idx_studentCip (studentCip),
  INDEX idx_areaId (areaId),
  INDEX idx_entryTime (entryTime),
  FOREIGN KEY (areaId) REFERENCES Area(id)
);

CREATE TABLE IF NOT EXISTS Loan (
  id INT NOT NULL AUTO_INCREMENT,
  studentCip VARCHAR(255) NOT NULL,
  studentName VARCHAR(255) NOT NULL,
  career VARCHAR(255) NOT NULL,
  itemType VARCHAR(255) NOT NULL,
  inventoryCode VARCHAR(255),
  status VARCHAR(255) NOT NULL DEFAULT 'ACTIVO',
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  returnTime DATETIME,
  PRIMARY KEY (id),
  INDEX idx_studentCip (studentCip),
  INDEX idx_createdAt (createdAt),
  INDEX idx_inventoryCode (inventoryCode),
  INDEX idx_status (status)
);

CREATE TABLE IF NOT EXISTS KioskResource (
  id INT NOT NULL AUTO_INCREMENT,
  kohaItemnumber VARCHAR(255) NOT NULL,
  resourceType VARCHAR(255) NOT NULL,
  displayName VARCHAR(255) NOT NULL,
  isAvailable BOOLEAN NOT NULL DEFAULT true,
  isBlocked BOOLEAN NOT NULL DEFAULT false,
  loanExpiry DATETIME,
  lastSync DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE INDEX idx_kohaItemnumber (kohaItemnumber),
  INDEX idx_resourceType (resourceType)
);

-- Áreas por defecto
INSERT IGNORE INTO Area (id, name, capacity) VALUES
  (1, 'Biblioteca General', 100),
  (2, 'Sala de Lectura', 40),
  (3, 'Sala de Cómputo', 30);

SELECT 'Base de datos configurada correctamente.' AS resultado;
