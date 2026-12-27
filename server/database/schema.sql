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
  order_type ENUM('normal', 'bulk') NOT NULL DEFAULT 'normal',
  organization_name VARCHAR(120) NULL,
  discount_percent INT NOT NULL DEFAULT 0,
  notes TEXT NULL,
  image_path VARCHAR(255) NOT NULL,
  canvas_json JSON NULL,
  status ENUM('saved', 'sent_whatsapp', 'paid', 'printed') NOT NULL DEFAULT 'saved',
  whatsapp_sent_at DATETIME NULL,
  deleted_at DATETIME NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_stickers_status (status),
  INDEX idx_stickers_deleted (deleted_at),
  INDEX idx_stickers_created_at (created_at)
);

CREATE TABLE IF NOT EXISTS print_sheets (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(120) NOT NULL,
  paper_size ENUM('a4') NOT NULL DEFAULT 'a4',
  layout_json JSON NOT NULL,
  status ENUM('draft', 'printed') NOT NULL DEFAULT 'draft',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS pricing_tiers (
  id VARCHAR(32) PRIMARY KEY,
  label VARCHAR(64) NOT NULL,
  width_mm INT NOT NULL,
  height_mm INT NOT NULL,
  unit_price_kes DECIMAL(10, 2) NOT NULL,
  sort_order INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS pricing_finishes (
  id VARCHAR(32) PRIMARY KEY,
  label VARCHAR(64) NOT NULL,
  extra_per_unit_kes DECIMAL(10, 2) NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS pricing_settings (
  id INT PRIMARY KEY DEFAULT 1,
  normal_moq INT NOT NULL DEFAULT 3,
  bulk_moq INT NOT NULL DEFAULT 50,
  bulk_discount_50 INT NOT NULL DEFAULT 10,
  bulk_discount_100 INT NOT NULL DEFAULT 15,
  bulk_discount_250 INT NOT NULL DEFAULT 25
);

CREATE TABLE IF NOT EXISTS catalog_stickers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(100) NOT NULL,
  category VARCHAR(48) NOT NULL DEFAULT 'Trending',
  image_path VARCHAR(255) NOT NULL,
  default_size_tier ENUM('small', 'medium', 'half_a4', 'a4') NOT NULL DEFAULT 'small',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS stored_images (
  id VARCHAR(40) PRIMARY KEY,
  mime_type VARCHAR(64) NOT NULL,
  data MEDIUMBLOB NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  actor_id INT NULL,
  actor_username VARCHAR(64) NOT NULL,
  action VARCHAR(64) NOT NULL,
  target VARCHAR(128) NULL,
  details_json JSON NULL,
  ip_address VARCHAR(64) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_audit_action (action),
  INDEX idx_audit_created (created_at)
);

CREATE TABLE IF NOT EXISTS visitor_events (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  session_id VARCHAR(64) NULL,
  ip_address VARCHAR(64) NULL,
  user_agent VARCHAR(255) NULL,
  page VARCHAR(64) NOT NULL,
  action VARCHAR(64) NOT NULL,
  details_json JSON NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_visitor_action (action),
  INDEX idx_visitor_created (created_at)
);
