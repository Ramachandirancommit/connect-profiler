CREATE TABLE IF NOT EXISTS users (
 id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 email VARCHAR(254) NOT NULL UNIQUE, full_name VARCHAR(150) NOT NULL, phone VARCHAR(30) NOT NULL DEFAULT '',
 password_hash VARCHAR(255) NOT NULL, role ENUM('employee','recruiter','admin') NOT NULL,
 email_verified BOOLEAN NOT NULL DEFAULT FALSE, mfa_secret VARCHAR(80) NULL,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS employee_accounts (
 user_id INT UNSIGNED PRIMARY KEY, profile_id INT UNSIGNED NOT NULL UNIQUE,
 summary JSON NOT NULL, onboarding_step INT NOT NULL DEFAULT 0, onboarding_complete BOOLEAN NOT NULL DEFAULT FALSE,
 discoverable BOOLEAN NOT NULL DEFAULT FALSE, consent_at DATETIME NULL,
 FOREIGN KEY(user_id) REFERENCES users(id), FOREIGN KEY(profile_id) REFERENCES profiles(id)
);
CREATE TABLE IF NOT EXISTS sessions (
 token_hash CHAR(64) PRIMARY KEY, user_id INT UNSIGNED NOT NULL, csrf_token CHAR(64) NOT NULL,
 expires_at DATETIME NOT NULL, INDEX(expires_at), FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS auth_tokens (
 token_hash CHAR(64) PRIMARY KEY, user_id INT UNSIGNED NOT NULL, purpose ENUM('verify','reset') NOT NULL,
 expires_at DATETIME NOT NULL, FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS organizations (
 id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, user_id INT UNSIGNED NOT NULL UNIQUE,
 name VARCHAR(200) NOT NULL DEFAULT '', industry VARCHAR(150) NOT NULL DEFAULT '', location VARCHAR(160) NOT NULL DEFAULT '',
 size VARCHAR(80) NOT NULL DEFAULT '', website VARCHAR(500) NOT NULL DEFAULT '', description TEXT NOT NULL,
 status ENUM('draft','pending','approved','changes_requested') NOT NULL DEFAULT 'draft', review_note TEXT,
 FOREIGN KEY(user_id) REFERENCES users(id)
);
CREATE TABLE IF NOT EXISTS jobs (
 id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, organization_id INT UNSIGNED NOT NULL,
 title VARCHAR(200) NOT NULL, location VARCHAR(160) NOT NULL, skills VARCHAR(1000) NOT NULL,
 description TEXT NOT NULL, status ENUM('draft','published','archived') NOT NULL DEFAULT 'draft',
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY(organization_id) REFERENCES organizations(id), INDEX(organization_id,status)
);
CREATE TABLE IF NOT EXISTS pipeline (
 id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, organization_id INT UNSIGNED NOT NULL, candidate_id INT UNSIGNED NOT NULL,
 job_id INT UNSIGNED NOT NULL, stage ENUM('screening','shortlisted','interview','selected','rejected','offered','hired') NOT NULL DEFAULT 'screening',
 notes TEXT NOT NULL, updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 UNIQUE KEY candidate_job(organization_id,candidate_id,job_id), FOREIGN KEY(organization_id) REFERENCES organizations(id),
 FOREIGN KEY(candidate_id) REFERENCES users(id), FOREIGN KEY(job_id) REFERENCES jobs(id)
);
CREATE TABLE IF NOT EXISTS interviews (
 id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, organization_id INT UNSIGNED NOT NULL, pipeline_id INT UNSIGNED NOT NULL,
 scheduled_at DATETIME NOT NULL, meeting_url VARCHAR(500) NOT NULL DEFAULT '', feedback TEXT NOT NULL,
 status ENUM('scheduled','completed','cancelled') NOT NULL DEFAULT 'scheduled',
 FOREIGN KEY(organization_id) REFERENCES organizations(id), FOREIGN KEY(pipeline_id) REFERENCES pipeline(id)
);
CREATE TABLE IF NOT EXISTS offers (
 id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, organization_id INT UNSIGNED NOT NULL, pipeline_id INT UNSIGNED NOT NULL,
 details TEXT NOT NULL, status ENUM('draft','sent','accepted','declined','withdrawn') NOT NULL DEFAULT 'draft',
 FOREIGN KEY(organization_id) REFERENCES organizations(id), FOREIGN KEY(pipeline_id) REFERENCES pipeline(id)
);
CREATE TABLE IF NOT EXISTS notifications (
 id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, user_id INT UNSIGNED NOT NULL, message VARCHAR(1000) NOT NULL,
 read_at DATETIME NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY(user_id) REFERENCES users(id), INDEX(user_id,read_at)
);
CREATE TABLE IF NOT EXISTS contact_enquiries (
 id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, name VARCHAR(150) NOT NULL, email VARCHAR(254) NOT NULL,
 message TEXT NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS audit_logs (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, user_id INT UNSIGNED NULL, action VARCHAR(100) NOT NULL,
 entity_id VARCHAR(100) NOT NULL DEFAULT '', created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, INDEX(user_id,created_at)
);
CREATE TABLE IF NOT EXISTS deletion_requests (
 user_id INT UNSIGNED PRIMARY KEY, requested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 status ENUM('pending','completed') NOT NULL DEFAULT 'pending', FOREIGN KEY(user_id) REFERENCES users(id)
);
CREATE TABLE IF NOT EXISTS mail_outbox (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY, recipient VARCHAR(254) NOT NULL,
 subject VARCHAR(200) NOT NULL, body TEXT NOT NULL, attempts INT NOT NULL DEFAULT 0,
 next_attempt_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, locked_at DATETIME NULL,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, INDEX(next_attempt_at,locked_at)
);

CREATE TABLE IF NOT EXISTS profile_access (
 owner_id INT UNSIGNED NOT NULL,
 viewer_email VARCHAR(254) NOT NULL,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(owner_id,viewer_email),
 FOREIGN KEY(owner_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS business_profiles (
 organization_id INT UNSIGNED PRIMARY KEY, details JSON NOT NULL,
 updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 FOREIGN KEY(organization_id) REFERENCES organizations(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS business_job_details (
 job_id INT UNSIGNED PRIMARY KEY, details JSON NOT NULL,
 FOREIGN KEY(job_id) REFERENCES jobs(id) ON DELETE CASCADE
);
