CREATE DATABASE IF NOT EXISTS home_assets
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE home_assets;
SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS assets (
  id INT AUTO_INCREMENT PRIMARY KEY,
  product_name VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  purchased_by VARCHAR(255) NOT NULL,
  purchase_date DATE NOT NULL,
  purchase_value DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  maintenance_date DATE NULL,
  disposal_date DATE NULL,
  notes TEXT NULL,
  image_path VARCHAR(500) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_product_name (product_name),
  INDEX idx_purchase_date (purchase_date),
  INDEX idx_disposal_date (disposal_date),
  INDEX idx_maintenance_date (maintenance_date)
);

INSERT INTO assets (
  product_name,
  description,
  purchased_by,
  purchase_date,
  purchase_value,
  maintenance_date,
  disposal_date,
  notes,
  image_path
) VALUES
  (
    'เครื่องปรับอากาศห้องนั่งเล่น',
    'เครื่องปรับอากาศ Inverter ขนาด 18,000 BTU',
    'admin',
    '2024-02-18',
    28500.00,
    '2026-03-10',
    NULL,
    'ล้างแผ่นกรองทุกเดือน',
    NULL
  ),
  (
    'โน้ตบุ๊กทำงาน',
    'โน้ตบุ๊กสำหรับงานเอกสารและประชุมออนไลน์',
    'admin',
    '2023-08-05',
    32900.00,
    NULL,
    NULL,
    'ต่ออายุประกันแล้ว',
    NULL
  )
ON DUPLICATE KEY UPDATE product_name = product_name;
