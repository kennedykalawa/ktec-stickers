CREATE DATABASE IF NOT EXISTS sticker_shop
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE sticker_shop;

CREATE TABLE IF NOT EXISTS admins (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(64) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('super_admin', 'admin') NOT NULL DEFAULT 'admin',
  permissions JSON NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_by INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS stickers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  short_code VARCHAR(16) NOT NULL UNIQUE,
  customer_name VARCHAR(100) NULL,
  customer_phone VARCHAR(32) NULL,
  size_tier ENUM('small', 'medium', 'half_a4', 'a4') NOT NULL,
  width_mm INT NOT NULL,
  height_mm INT NOT NULL,
  quantity INT NOT NULL DEFAULT 1,
  unit_price DECIMAL(10, 2) NOT NULL,
  total_price DECIMAL(10, 2) NOT NULL,
  finish ENUM('glossy', 'matte', 'transparent') NOT NULL DEFAULT 'glossy',
