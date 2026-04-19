-- TrustWork schema.sql
-- Run this against your MySQL 8 database before starting the server.

CREATE DATABASE IF NOT EXISTS trustwork;
USE trustwork;

-- Users
CREATE TABLE users (
  id          CHAR(36)     PRIMARY KEY DEFAULT (UUID()),
  name        VARCHAR(100) NOT NULL,
  email       VARCHAR(150) NOT NULL UNIQUE,
  password    VARCHAR(255) NOT NULL,
  role        ENUM('client','freelancer') NOT NULL,
  created_at  TIMESTAMP    DEFAULT CURRENT_TIMESTAMP
);

-- Projects
CREATE TABLE projects (
  id             CHAR(36)        PRIMARY KEY DEFAULT (UUID()),
  client_id      CHAR(36)        NOT NULL,
  freelancer_id  CHAR(36)        NOT NULL,
  title          VARCHAR(200)    NOT NULL,
  description    TEXT            NOT NULL,
  total_amount   DECIMAL(12,2)   NOT NULL,
  status         ENUM('DRAFT','ACTIVE','COMPLETED','CANCELLED') DEFAULT 'DRAFT',
  created_at     TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (client_id) REFERENCES users(id),
  FOREIGN KEY (freelancer_id) REFERENCES users(id)
);

-- Milestones — the heart of the system
CREATE TABLE milestones (
  id              CHAR(36)       PRIMARY KEY DEFAULT (UUID()),
  project_id      CHAR(36)       NOT NULL,
  title           VARCHAR(200)   NOT NULL,
  description     TEXT,
  amount          DECIMAL(12,2)  NOT NULL,
  status          ENUM('CREATED','ESCROWED','SUBMITTED','APPROVED','RELEASED','DISPUTED') DEFAULT 'CREATED',
  deliverable_url VARCHAR(500),
  submission_note TEXT,
  submitted_at    TIMESTAMP      NULL,
  approved_at     TIMESTAMP      NULL,
  auto_release_at TIMESTAMP      NULL,
  sequence_order  TINYINT        NOT NULL DEFAULT 1,
  created_at      TIMESTAMP      DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (project_id) REFERENCES projects(id)
);

-- Transactions — idempotency lives here
CREATE TABLE transactions (
  id               CHAR(36)       PRIMARY KEY DEFAULT (UUID()),
  milestone_id     CHAR(36)       NOT NULL,
  type             ENUM('ESCROW','RELEASE','AUTO_RELEASE','DISPUTE_RELEASE') NOT NULL,
  amount           DECIMAL(12,2)  NOT NULL,
  idempotency_key  VARCHAR(255)   NOT NULL UNIQUE,
  status           ENUM('PENDING','SUCCESS','FAILED') DEFAULT 'PENDING',
  created_at       TIMESTAMP      DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (milestone_id) REFERENCES milestones(id)
);

-- Disputes
CREATE TABLE disputes (
  id              CHAR(36)   PRIMARY KEY DEFAULT (UUID()),
  milestone_id    CHAR(36)   NOT NULL,
  raised_by       CHAR(36)   NOT NULL,
  reason          TEXT       NOT NULL,
  freelancer_note TEXT,
  status          ENUM('OPEN','RESOLVED') DEFAULT 'OPEN',
  resolution      ENUM('RELEASED','CANCELLED') NULL,
  auto_resolve_at TIMESTAMP  NULL,
  resolved_at     TIMESTAMP  NULL,
  created_at      TIMESTAMP  DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (milestone_id) REFERENCES milestones(id),
  FOREIGN KEY (raised_by) REFERENCES users(id)
);

-- Audit ledger — every state change is written here, immutably
CREATE TABLE ledger_entries (
  id           CHAR(36)     PRIMARY KEY DEFAULT (UUID()),
  project_id   CHAR(36)     NOT NULL,
  milestone_id CHAR(36)     NULL,
  actor_id     CHAR(36)     NULL,
  action       VARCHAR(100) NOT NULL,
  meta         JSON,
  created_at   TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (project_id) REFERENCES projects(id)
);

-- Refresh tokens
CREATE TABLE refresh_tokens (
  id         CHAR(36)     PRIMARY KEY DEFAULT (UUID()),
  user_id    CHAR(36)     NOT NULL UNIQUE,
  token_hash VARCHAR(255) NOT NULL,
  expires_at TIMESTAMP    NOT NULL,
  created_at TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);
