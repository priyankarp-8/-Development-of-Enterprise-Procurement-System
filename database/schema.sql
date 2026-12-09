-- ============================================================================
--  Enterprise Procurement System - MySQL 8 schema
--  Optional: the application creates/updates these tables itself (ddl-auto=update).
--  Run this file manually if you prefer to create the database yourself,
--  or for production (profile "prod" uses ddl-auto=none).
-- ============================================================================
CREATE DATABASE IF NOT EXISTS procurement_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE procurement_db;

-- ---------------------------------------------------------------- Module 1: master data
CREATE TABLE IF NOT EXISTS departments (
    id            BIGINT AUTO_INCREMENT PRIMARY KEY,
    name          VARCHAR(100)  NOT NULL,
    code          VARCHAR(20)   NOT NULL,
    budget_limit  DECIMAL(15,2) NOT NULL DEFAULT 0,
    CONSTRAINT uk_departments_name UNIQUE (name),
    CONSTRAINT uk_departments_code UNIQUE (code)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS categories (
    id           BIGINT AUTO_INCREMENT PRIMARY KEY,
    name         VARCHAR(100) NOT NULL,
    description  VARCHAR(255),
    active       BOOLEAN      NOT NULL DEFAULT TRUE,
    CONSTRAINT uk_categories_name UNIQUE (name)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS users (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    name            VARCHAR(100) NOT NULL,
    email           VARCHAR(150) NOT NULL,
    password        VARCHAR(255) NOT NULL,
    role            VARCHAR(20)  NOT NULL,             -- CUSTOMER | ADMIN | SUPPLIER
    department_id   BIGINT NULL,
    approval_level  INT NULL,                          -- admins only: 1 Manager, 2 Finance, 3 Director
    phone           VARCHAR(20),
    status          VARCHAR(20)  NOT NULL DEFAULT 'ACTIVE',
    created_at      DATETIME(6)  NOT NULL,
    CONSTRAINT uk_users_email UNIQUE (email),
    CONSTRAINT fk_users_department FOREIGN KEY (department_id) REFERENCES departments(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS suppliers (
    id            BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id       BIGINT       NOT NULL,
    company_name  VARCHAR(150) NOT NULL,
    tax_id        VARCHAR(50),
    phone         VARCHAR(20),
    address       VARCHAR(500),
    status        VARCHAR(20)  NOT NULL DEFAULT 'PENDING',   -- PENDING | APPROVED | REJECTED | SUSPENDED
    validated_by  BIGINT NULL,
    validated_at  DATETIME(6) NULL,
    rating        DECIMAL(3,2) NOT NULL DEFAULT 0,
    created_at    DATETIME(6)  NOT NULL,
    CONSTRAINT uk_suppliers_user UNIQUE (user_id),
    CONSTRAINT fk_suppliers_user      FOREIGN KEY (user_id)      REFERENCES users(id),
    CONSTRAINT fk_suppliers_validator FOREIGN KEY (validated_by) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS supplier_categories (
    supplier_id  BIGINT NOT NULL,
    category_id  BIGINT NOT NULL,
    PRIMARY KEY (supplier_id, category_id),
    CONSTRAINT fk_supcat_supplier FOREIGN KEY (supplier_id) REFERENCES suppliers(id) ON DELETE CASCADE,
    CONSTRAINT fk_supcat_category FOREIGN KEY (category_id) REFERENCES categories(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS supplier_documents (
    id                 BIGINT AUTO_INCREMENT PRIMARY KEY,
    supplier_id        BIGINT       NOT NULL,
    doc_type           VARCHAR(100) NOT NULL,
    doc_number         VARCHAR(100),
    expiry_date        DATE NULL,
    compliance_status  VARCHAR(20)  NOT NULL DEFAULT 'PENDING_REVIEW',  -- PENDING_REVIEW | VALID | EXPIRING | EXPIRED
    uploaded_at        DATETIME(6)  NOT NULL,
    CONSTRAINT fk_supdoc_supplier FOREIGN KEY (supplier_id) REFERENCES suppliers(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS approval_hierarchies (
    id             BIGINT AUTO_INCREMENT PRIMARY KEY,
    department_id  BIGINT        NOT NULL,
    level_no       INT           NOT NULL,
    min_amount     DECIMAL(15,2) NOT NULL,
    max_amount     DECIMAL(15,2) NOT NULL,
    approver_id    BIGINT        NOT NULL,
    CONSTRAINT uk_hierarchy_dept_level UNIQUE (department_id, level_no),
    CONSTRAINT fk_hier_department FOREIGN KEY (department_id) REFERENCES departments(id),
    CONSTRAINT fk_hier_approver   FOREIGN KEY (approver_id)   REFERENCES users(id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------- Module 2: workflow
CREATE TABLE IF NOT EXISTS purchase_requisitions (
    id             BIGINT AUTO_INCREMENT PRIMARY KEY,
    pr_number      VARCHAR(30)   NOT NULL,
    requester_id   BIGINT        NOT NULL,
    department_id  BIGINT        NOT NULL,
    category_id    BIGINT        NOT NULL,
    title          VARCHAR(200)  NOT NULL,
    justification  TEXT,
    total_amount   DECIMAL(15,2) NOT NULL DEFAULT 0,
    priority       VARCHAR(20)   NOT NULL DEFAULT 'MEDIUM',   -- LOW | MEDIUM | HIGH | URGENT
    status         VARCHAR(20)   NOT NULL DEFAULT 'DRAFT',    -- DRAFT | SUBMITTED | IN_APPROVAL | APPROVED | REJECTED | RETURNED | PO_CREATED | CANCELLED
    current_level  INT           NOT NULL DEFAULT 0,
    required_by    DATE NULL,
    created_at     DATETIME(6)   NOT NULL,
    updated_at     DATETIME(6)   NOT NULL,
    CONSTRAINT uk_pr_number UNIQUE (pr_number),
    CONSTRAINT fk_pr_requester  FOREIGN KEY (requester_id)  REFERENCES users(id),
    CONSTRAINT fk_pr_department FOREIGN KEY (department_id) REFERENCES departments(id),
    CONSTRAINT fk_pr_category   FOREIGN KEY (category_id)   REFERENCES categories(id)
) ENGINE=InnoDB;
CREATE INDEX idx_pr_status    ON purchase_requisitions(status);
CREATE INDEX idx_pr_requester ON purchase_requisitions(requester_id);

CREATE TABLE IF NOT EXISTS requisition_items (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    requisition_id  BIGINT        NOT NULL,
    item_name       VARCHAR(200)  NOT NULL,
    description     VARCHAR(500),
    quantity        INT           NOT NULL,
    unit            VARCHAR(30)   NOT NULL DEFAULT 'pcs',
    est_unit_price  DECIMAL(15,2) NOT NULL,
    CONSTRAINT fk_ritem_requisition FOREIGN KEY (requisition_id) REFERENCES purchase_requisitions(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS approval_actions (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    requisition_id  BIGINT      NOT NULL,
    level_no        INT         NOT NULL,
    approver_id     BIGINT      NOT NULL,
    action          VARCHAR(20) NOT NULL,                     -- APPROVED | REJECTED | RETURNED
    comments        VARCHAR(500),
    acted_at        DATETIME(6) NOT NULL,
    CONSTRAINT fk_aa_requisition FOREIGN KEY (requisition_id) REFERENCES purchase_requisitions(id) ON DELETE CASCADE,
    CONSTRAINT fk_aa_approver    FOREIGN KEY (approver_id)    REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS workflow_exceptions (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    requisition_id  BIGINT       NOT NULL,
    type            VARCHAR(20)  NOT NULL,                    -- STUCK | NO_APPROVER | REJECTED | OVER_BUDGET
    description     VARCHAR(500) NOT NULL,
    status          VARCHAR(20)  NOT NULL DEFAULT 'OPEN',     -- OPEN | RESOLVED
    resolved_by     BIGINT NULL,
    created_at      DATETIME(6)  NOT NULL,
    resolved_at     DATETIME(6)  NULL,
    CONSTRAINT fk_wx_requisition FOREIGN KEY (requisition_id) REFERENCES purchase_requisitions(id) ON DELETE CASCADE,
    CONSTRAINT fk_wx_resolver    FOREIGN KEY (resolved_by)    REFERENCES users(id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------- Module 3: purchase orders
CREATE TABLE IF NOT EXISTS purchase_orders (
    id                BIGINT AUTO_INCREMENT PRIMARY KEY,
    po_number         VARCHAR(30)   NOT NULL,
    requisition_id    BIGINT        NOT NULL,
    supplier_id       BIGINT        NOT NULL,
    total_amount      DECIMAL(15,2) NOT NULL,
    status            VARCHAR(20)   NOT NULL DEFAULT 'CREATED', -- CREATED | ACKNOWLEDGED | IN_PROGRESS | SHIPPED | DELIVERED | CLOSED | REJECTED | CANCELLED
    expected_delivery DATE NULL,
    actual_delivery   DATE NULL,
    terms             TEXT,
    created_by        BIGINT        NOT NULL,
    created_at        DATETIME(6)   NOT NULL,
    updated_at        DATETIME(6)   NOT NULL,
    CONSTRAINT uk_po_number      UNIQUE (po_number),
    CONSTRAINT uk_po_requisition UNIQUE (requisition_id),
    CONSTRAINT fk_po_requisition FOREIGN KEY (requisition_id) REFERENCES purchase_requisitions(id),
    CONSTRAINT fk_po_supplier    FOREIGN KEY (supplier_id)    REFERENCES suppliers(id),
    CONSTRAINT fk_po_creator     FOREIGN KEY (created_by)     REFERENCES users(id)
) ENGINE=InnoDB;
CREATE INDEX idx_po_status   ON purchase_orders(status);
CREATE INDEX idx_po_supplier ON purchase_orders(supplier_id);

CREATE TABLE IF NOT EXISTS po_items (
    id            BIGINT AUTO_INCREMENT PRIMARY KEY,
    po_id         BIGINT        NOT NULL,
    item_name     VARCHAR(200)  NOT NULL,
    quantity      INT           NOT NULL,
    unit_price    DECIMAL(15,2) NOT NULL,
    received_qty  INT           NOT NULL DEFAULT 0,
    CONSTRAINT fk_poitem_po FOREIGN KEY (po_id) REFERENCES purchase_orders(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS po_status_history (
    id           BIGINT AUTO_INCREMENT PRIMARY KEY,
    po_id        BIGINT      NOT NULL,
    from_status  VARCHAR(20) NULL,
    to_status    VARCHAR(20) NOT NULL,
    changed_by   BIGINT      NOT NULL,
    note         VARCHAR(500),
    changed_at   DATETIME(6) NOT NULL,
    CONSTRAINT fk_pohist_po   FOREIGN KEY (po_id)      REFERENCES purchase_orders(id) ON DELETE CASCADE,
    CONSTRAINT fk_pohist_user FOREIGN KEY (changed_by) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS fulfillment_updates (
    id           BIGINT AUTO_INCREMENT PRIMARY KEY,
    po_id        BIGINT      NOT NULL,
    shipped_qty  INT         NOT NULL,
    tracking_no  VARCHAR(100),
    note         VARCHAR(500),
    updated_by   BIGINT      NOT NULL,
    updated_at   DATETIME(6) NOT NULL,
    CONSTRAINT fk_fulfil_po   FOREIGN KEY (po_id)      REFERENCES purchase_orders(id) ON DELETE CASCADE,
    CONSTRAINT fk_fulfil_user FOREIGN KEY (updated_by) REFERENCES users(id)
) ENGINE=InnoDB;

-- supplier_performance references purchase_orders, so it is created after it
CREATE TABLE IF NOT EXISTS supplier_performance (
    id             BIGINT AUTO_INCREMENT PRIMARY KEY,
    supplier_id    BIGINT      NOT NULL,
    po_id          BIGINT NULL,
    on_time        BOOLEAN     NOT NULL,
    quality_score  INT         NOT NULL,                      -- 1 (poor) .. 5 (excellent)
    remarks        VARCHAR(500),
    recorded_at    DATETIME(6) NOT NULL,
    CONSTRAINT fk_perf_supplier FOREIGN KEY (supplier_id) REFERENCES suppliers(id) ON DELETE CASCADE,
    CONSTRAINT fk_perf_po       FOREIGN KEY (po_id)       REFERENCES purchase_orders(id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------- Module 5: security & integration
CREATE TABLE IF NOT EXISTS audit_logs (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id     BIGINT NULL,
    action      VARCHAR(50) NOT NULL,
    entity      VARCHAR(100),
    entity_id   BIGINT NULL,
    details     TEXT,
    ip          VARCHAR(64),
    created_at  DATETIME(6) NOT NULL,
    CONSTRAINT fk_audit_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;
CREATE INDEX idx_audit_created ON audit_logs(created_at);

CREATE TABLE IF NOT EXISTS api_clients (
    id            BIGINT AUTO_INCREMENT PRIMARY KEY,
    name          VARCHAR(100) NOT NULL,
    api_key_hash  VARCHAR(64)  NOT NULL,
    active        BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at    DATETIME(6)  NOT NULL,
    CONSTRAINT uk_api_clients_name UNIQUE (name),
    CONSTRAINT uk_api_clients_hash UNIQUE (api_key_hash)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS notifications (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id     BIGINT       NOT NULL,
    message     VARCHAR(500) NOT NULL,
    is_read     BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at  DATETIME(6)  NOT NULL,
    CONSTRAINT fk_notif_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;
