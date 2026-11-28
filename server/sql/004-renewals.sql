CREATE TABLE IF NOT EXISTS business_renewals (
 organization_id INT UNSIGNED PRIMARY KEY,
 subscription_id VARCHAR(100) NOT NULL UNIQUE,
 gateway_plan_id VARCHAR(100) NOT NULL,
 plan_key VARCHAR(30) NOT NULL,
 currency CHAR(3) NOT NULL,
 amount INT UNSIGNED NOT NULL,
 status VARCHAR(30) NOT NULL DEFAULT 'created',
 consent_at DATETIME NOT NULL,
 cancel_scheduled BOOLEAN NOT NULL DEFAULT FALSE,
 FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE
);
