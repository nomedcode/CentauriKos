SET NAMES utf8mb4;

CREATE TABLE users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  role ENUM('owner','seeker','admin') NOT NULL,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  phone VARCHAR(30) NULL,
  avatar VARCHAR(255) NULL,
  password_hash VARCHAR(255) NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  bank_name VARCHAR(80) NULL,
  bank_account_no VARCHAR(40) NULL,
  bank_account_name VARCHAR(120) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE kos (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  owner_id INT UNSIGNED NOT NULL,
  name VARCHAR(150) NOT NULL,
  type ENUM('putra','putri','campur') NOT NULL,
  description TEXT NULL,
  rules TEXT NULL,
  address VARCHAR(255) NOT NULL,
  province VARCHAR(100) NULL,
  city VARCHAR(100) NOT NULL,
  district VARCHAR(100) NULL,
  village VARCHAR(100) NULL,
  postal_code VARCHAR(10) NULL,
  region_code VARCHAR(13) NULL,
  status ENUM('active','inactive','suspended') NOT NULL DEFAULT 'active',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_kos_city (city),
  INDEX idx_kos_type (type),
  INDEX idx_kos_status (status),
  CONSTRAINT fk_kos_owner FOREIGN KEY (owner_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE kos_photos (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  kos_id INT UNSIGNED NOT NULL,
  path VARCHAR(255) NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  CONSTRAINT fk_photo_kos FOREIGN KEY (kos_id) REFERENCES kos(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE facilities (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(80) NOT NULL UNIQUE,
  icon VARCHAR(60) NOT NULL DEFAULT 'check_circle'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE kos_facilities (
  kos_id INT UNSIGNED NOT NULL,
  facility_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (kos_id, facility_id),
  CONSTRAINT fk_kf_kos FOREIGN KEY (kos_id) REFERENCES kos(id) ON DELETE CASCADE,
  CONSTRAINT fk_kf_facility FOREIGN KEY (facility_id) REFERENCES facilities(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE room_types (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  kos_id INT UNSIGNED NOT NULL,
  name VARCHAR(100) NOT NULL,
  size VARCHAR(40) NULL,
  description TEXT NULL,
  price_monthly INT UNSIGNED NOT NULL,
  total_units INT UNSIGNED NOT NULL DEFAULT 1,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  INDEX idx_room_kos (kos_id),
  CONSTRAINT fk_room_kos FOREIGN KEY (kos_id) REFERENCES kos(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE bookings (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(32) NOT NULL UNIQUE,
  seeker_id INT UNSIGNED NOT NULL,
  kos_id INT UNSIGNED NOT NULL,
  room_type_id INT UNSIGNED NOT NULL,
  start_date DATE NOT NULL,
  months TINYINT UNSIGNED NOT NULL,
  end_date DATE NOT NULL,
  price_monthly INT UNSIGNED NOT NULL,
  subtotal INT UNSIGNED NOT NULL,
  fee_percent DECIMAL(5,2) NOT NULL,
  platform_fee INT UNSIGNED NOT NULL,
  total INT UNSIGNED NOT NULL,
  status ENUM('pending','awaiting_payment','paid','rejected','cancelled','expired') NOT NULL DEFAULT 'pending',
  note TEXT NULL,
  reject_reason TEXT NULL,
  approved_at DATETIME NULL,
  payment_due_at DATETIME NULL,
  paid_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_booking_status (status),
  INDEX idx_booking_room (room_type_id, status),
  CONSTRAINT fk_booking_seeker FOREIGN KEY (seeker_id) REFERENCES users(id),
  CONSTRAINT fk_booking_kos FOREIGN KEY (kos_id) REFERENCES kos(id),
  CONSTRAINT fk_booking_room FOREIGN KEY (room_type_id) REFERENCES room_types(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE payments (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  booking_id INT UNSIGNED NOT NULL,
  partner_reference_no VARCHAR(64) NOT NULL UNIQUE,
  reference_no VARCHAR(64) NULL,
  qr_content TEXT NULL,
  amount INT UNSIGNED NOT NULL,
  status ENUM('pending','paid','failed','expired') NOT NULL DEFAULT 'pending',
  expires_at DATETIME NOT NULL,
  paid_at DATETIME NULL,
  payer_name VARCHAR(120) NULL,
  issuer_name VARCHAR(120) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_payment_ref (reference_no),
  CONSTRAINT fk_payment_booking FOREIGN KEY (booking_id) REFERENCES bookings(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE reviews (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  booking_id INT UNSIGNED NOT NULL UNIQUE,
  kos_id INT UNSIGNED NOT NULL,
  seeker_id INT UNSIGNED NOT NULL,
  rating TINYINT UNSIGNED NOT NULL,
  comment TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_review_kos (kos_id),
  CONSTRAINT fk_review_booking FOREIGN KEY (booking_id) REFERENCES bookings(id),
  CONSTRAINT fk_review_kos FOREIGN KEY (kos_id) REFERENCES kos(id) ON DELETE CASCADE,
  CONSTRAINT fk_review_seeker FOREIGN KEY (seeker_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE favorites (
  user_id INT UNSIGNED NOT NULL,
  kos_id INT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, kos_id),
  CONSTRAINT fk_fav_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_fav_kos FOREIGN KEY (kos_id) REFERENCES kos(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE withdrawals (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  owner_id INT UNSIGNED NOT NULL,
  amount INT UNSIGNED NOT NULL,
  bank_name VARCHAR(80) NOT NULL,
  bank_account_no VARCHAR(40) NOT NULL,
  bank_account_name VARCHAR(120) NOT NULL,
  status ENUM('requested','paid','rejected') NOT NULL DEFAULT 'requested',
  admin_note TEXT NULL,
  transfer_ref VARCHAR(100) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  processed_at DATETIME NULL,
  INDEX idx_withdrawal_status (status),
  CONSTRAINT fk_withdrawal_owner FOREIGN KEY (owner_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE newsletter_subscribers (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(190) NOT NULL UNIQUE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE settings (
  `key` VARCHAR(60) PRIMARY KEY,
  value VARCHAR(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO settings (`key`, value) VALUES
  ('platform_fee_percent', '2.5'),
  ('payment_window_hours', '24'),
  ('min_withdrawal', '50000');

INSERT INTO facilities (name, icon) VALUES
  ('WiFi', 'wifi'),
  ('AC', 'ac_unit'),
  ('Kamar Mandi Dalam', 'bathtub'),
  ('Kasur', 'bed'),
  ('Lemari', 'checkroom'),
  ('Meja', 'desk'),
  ('Air Panas', 'hot_tub'),
  ('Parkir Motor', 'two_wheeler'),
  ('Parkir Mobil', 'directions_car'),
  ('Dapur Bersama', 'kitchen'),
  ('Laundry', 'local_laundry_service'),
  ('CCTV', 'videocam'),
  ('TV', 'tv'),
  ('Kloset Duduk', 'wc'),
  ('Shower', 'shower'),
  ('Jendela', 'window'),
  ('Kursi', 'chair'),
  ('Kipas Angin', 'air'),
  ('Cleaning Service', 'cleaning_services'),
  ('Kulkas', 'kitchen');
