-- Qurix tables. Run with: python -m app.setup_db  (safe to run again, it never deletes anything)

CREATE TABLE IF NOT EXISTS products (
  id          VARCHAR(64)   NOT NULL PRIMARY KEY,         -- short unique name; don't change it, carts remember it
  position    INT           NOT NULL AUTO_INCREMENT UNIQUE, -- highest = newest in the shop; filled in by itself
  name        VARCHAR(120)  NOT NULL,
  category    VARCHAR(60)   NOT NULL,
  description VARCHAR(255)  NULL,
  price       DECIMAL(10,2) NULL,                         -- LKR; empty shows "Ask for price"
  in_stock    BOOLEAN       NOT NULL DEFAULT TRUE,
  badge       VARCHAR(20)   NULL,
  image_url   VARCHAR(255)  NULL,
  rating      DECIMAL(2,1)  NULL,                         -- real customer ratings only
  reviews     INT UNSIGNED  NULL,
  active      BOOLEAN       NOT NULL DEFAULT TRUE,        -- FALSE hides the product without deleting it
  created_at  TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK (price IS NULL OR price > 0)
) CHARACTER SET utf8mb4;

CREATE TABLE IF NOT EXISTS orders (
  id            INT           NOT NULL AUTO_INCREMENT PRIMARY KEY,
  code          CHAR(9)       NOT NULL UNIQUE,            -- what the customer sees, e.g. QO-7K3M9P
  customer_name VARCHAR(100)  NOT NULL,
  phone         VARCHAR(20)   NOT NULL,
  delivery      ENUM('pickup','courier') NOT NULL,
  address       VARCHAR(500)  NULL,
  note          VARCHAR(1000) NULL,
  subtotal      DECIMAL(12,2) NOT NULL,                   -- before delivery and discount
  status        ENUM('new','confirmed','in_production','ready','delivered','cancelled') NOT NULL DEFAULT 'new',
  created_at    TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP
) CHARACTER SET utf8mb4;

-- Name and price are copied here, so changing a product never changes an old order
CREATE TABLE IF NOT EXISTS order_items (
  id         INT           NOT NULL AUTO_INCREMENT PRIMARY KEY,
  order_id   INT           NOT NULL,
  product_id VARCHAR(64)   NOT NULL,
  name       VARCHAR(120)  NOT NULL,
  unit_price DECIMAL(10,2) NOT NULL,
  qty        INT UNSIGNED  NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
) CHARACTER SET utf8mb4;

CREATE TABLE IF NOT EXISTS quotes (
  id            INT           NOT NULL AUTO_INCREMENT PRIMARY KEY,
  code          CHAR(9)       NOT NULL UNIQUE,            -- e.g. QR-4T8WXN
  customer_name VARCHAR(100)  NOT NULL,
  phone         VARCHAR(20)   NOT NULL,
  service       VARCHAR(40)   NOT NULL,
  quantity      INT UNSIGNED  NOT NULL,
  material      VARCHAR(40)   NULL,                       -- these four are for 3D printing only
  colour        VARCHAR(40)   NULL,
  quality       VARCHAR(40)   NULL,
  finishing     BOOLEAN       NULL,
  notes         VARCHAR(2000) NULL,
  status        ENUM('new','quoted','accepted','declined') NOT NULL DEFAULT 'new',
  created_at    TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP
) CHARACTER SET utf8mb4;

-- The files themselves are in backend/uploads/, under stored_name
CREATE TABLE IF NOT EXISTS quote_files (
  id            INT          NOT NULL AUTO_INCREMENT PRIMARY KEY,
  quote_id      INT          NOT NULL,
  original_name VARCHAR(255) NOT NULL,
  stored_name   VARCHAR(80)  NOT NULL,
  size_bytes    BIGINT UNSIGNED NOT NULL,
  FOREIGN KEY (quote_id) REFERENCES quotes(id) ON DELETE CASCADE
) CHARACTER SET utf8mb4;
