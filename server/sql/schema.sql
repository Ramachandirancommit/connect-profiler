CREATE TABLE IF NOT EXISTS profiles (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  slug VARCHAR(100) NOT NULL,
  display_name VARCHAR(150) NOT NULL DEFAULT 'Your Name',
  headline VARCHAR(255) NOT NULL DEFAULT 'Your professional headline',
  location VARCHAR(160) NOT NULL DEFAULT '',
  visibility ENUM('private','public') NOT NULL DEFAULT 'private',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id), UNIQUE KEY uq_profiles_slug (slug)
);
CREATE TABLE IF NOT EXISTS profile_sections (
  profile_id INT UNSIGNED NOT NULL,
  section_key VARCHAR(60) NOT NULL,
  content JSON NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (profile_id, section_key),
  CONSTRAINT fk_profile_sections_profile FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
);
-- For local development create a restricted DB account using MySQL administration:
-- CREATE USER 'profile_app'@'localhost' IDENTIFIED BY 'change_this_password';
-- GRANT SELECT, INSERT, UPDATE, DELETE ON employee_profile.* TO 'profile_app'@'localhost';
