CREATE TABLE IF NOT EXISTS business_billing (
 organization_id INT UNSIGNED PRIMARY KEY,
 trial_started_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 trial_ends_at DATETIME NOT NULL,
 plan_key VARCHAR(30) NULL,
 paid_until DATETIME NULL,
 FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS billing_orders (
 order_id VARCHAR(100) PRIMARY KEY,
 organization_id INT UNSIGNED NOT NULL,
 plan_key VARCHAR(30) NOT NULL,
 currency CHAR(3) NOT NULL,
 amount INT UNSIGNED NOT NULL,
 payment_id VARCHAR(100) NULL UNIQUE,
 status ENUM('created','paid') NOT NULL DEFAULT 'created',
 created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE
);
