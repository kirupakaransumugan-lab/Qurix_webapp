-- Qurix tables. Run with: python -m app.setup_db  (safe to run again, it never deletes anything)

CREATE TABLE IF NOT EXISTS products (
  id          VARCHAR(64)   NOT NULL PRIMARY KEY,         -- short unique name; don't change it, carts remember it
  position    INT           NOT NULL AUTO_INCREMENT UNIQUE, -- highest = newest in the shop; filled in by itself
  name        VARCHAR(120)  NOT NULL,
  category    VARCHAR(60)   NOT NULL,
  description VARCHAR(255)  NULL,
  price       DECIMAL(10,2) NULL,                         -- LKR; empty shows "Ask for price"
  offer_price DECIMAL(10,2) NULL,                         -- empty = no offer of its own; always below price
  offer_ends  DATE          NULL,                         -- last day of that offer; empty = until it's turned off
  in_stock    BOOLEAN       NOT NULL DEFAULT TRUE,
  badge       VARCHAR(20)   NULL,
  image_url   VARCHAR(255)  NULL,
  rating      DECIMAL(2,1)  NULL,                         -- real customer ratings only
  reviews     INT UNSIGNED  NULL,
  active      BOOLEAN       NOT NULL DEFAULT TRUE,        -- FALSE hides the product without deleting it
  created_at  TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK (price IS NULL OR price > 0)
) CHARACTER SET utf8mb4;

-- Extra photos (up to 2, after the main one in products.image_url) and videos (up to 2) of a product
CREATE TABLE IF NOT EXISTS product_media (
  id          INT UNSIGNED  NOT NULL AUTO_INCREMENT PRIMARY KEY,
  product_id  VARCHAR(64)   NOT NULL,
  kind        ENUM('photo','video') NOT NULL,
  file        VARCHAR(64)   NOT NULL,                     -- random name in uploads/products or uploads/product-videos
  created_at  TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY (product_id),
  FOREIGN KEY (product_id) REFERENCES products(id)
) CHARACTER SET utf8mb4;

CREATE TABLE IF NOT EXISTS users (
  id                INT          NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name              VARCHAR(100) NOT NULL,
  email             VARCHAR(254) NOT NULL UNIQUE,              -- always lower case
  password_hash     VARCHAR(255) NOT NULL,                      -- Google-only accounts get a random one nobody knows
  email_verified_at DATETIME     NULL,                          -- UTC; set once a code sent to the email was typed in, or Google confirmed it
  google_sub        VARCHAR(255) NULL UNIQUE,                   -- Google's own id for the person, once they used "Continue with Google"
  role              ENUM('user','admin','staff') NOT NULL DEFAULT 'user',   -- staff = a second admin, see staff_permissions
  terms_accepted_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
) CHARACTER SET utf8mb4;

-- What each second admin may do. The names are in app/access.py
CREATE TABLE IF NOT EXISTS staff_permissions (
  user_id    INT         NOT NULL,
  permission VARCHAR(40) NOT NULL,
  PRIMARY KEY (user_id, permission),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) CHARACTER SET utf8mb4;

CREATE TABLE IF NOT EXISTS orders (
  id            INT           NOT NULL AUTO_INCREMENT PRIMARY KEY,
  code          CHAR(9)       NOT NULL UNIQUE,            -- what the customer sees, e.g. QO-7K3M9P
  user_id       INT           NULL,                       -- the account it was sent from; empty if not logged in
  customer_name VARCHAR(100)  NOT NULL,
  phone         VARCHAR(20)   NOT NULL,
  delivery      ENUM('pickup','courier') NOT NULL,
  address       VARCHAR(500)  NULL,
  note          VARCHAR(1000) NULL,
  subtotal      DECIMAL(12,2) NOT NULL,                   -- before delivery and discount
  status        ENUM('new','confirmed','in_production','ready','delivered','cancelled') NOT NULL DEFAULT 'new',
  created_at    TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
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
  user_id       INT           NULL,                       -- the account it was sent from; empty if not logged in
  customer_name VARCHAR(100)  NOT NULL,
  phone         VARCHAR(20)   NOT NULL,
  service       VARCHAR(40)   NOT NULL,
  quantity      INT UNSIGNED  NOT NULL,
  material      VARCHAR(40)   NULL,                       -- these four are for 3D printing only
  colour        VARCHAR(40)   NULL,
  quality       VARCHAR(40)   NULL,
  finishing     BOOLEAN       NULL,
  notes         VARCHAR(2000) NULL,
  budget        DECIMAL(12,2) NULL,                       -- LKR, the customer's own budget; empty = not given
  price         DECIMAL(12,2) NULL,                       -- LKR, set by an admin
  status        ENUM('new','quoted','accepted','declined','in_production','ready','completed') NOT NULL DEFAULT 'new',
  created_at    TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) CHARACTER SET utf8mb4;

-- Which services customers can ask for. python -m app.setup_db fills this in
CREATE TABLE IF NOT EXISTS services (
  name   VARCHAR(40) NOT NULL PRIMARY KEY,
  active BOOLEAN     NOT NULL DEFAULT TRUE
) CHARACTER SET utf8mb4;

-- Customers an admin added by hand. Everyone who orders or registers is in the admin panel anyway
CREATE TABLE IF NOT EXISTS customers (
  id         INT           NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name       VARCHAR(100)  NOT NULL,
  phone      VARCHAR(20)   NOT NULL,
  email      VARCHAR(254)  NULL,
  note       VARCHAR(1000) NULL,
  created_at TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP
) CHARACTER SET utf8mb4;

-- % off a whole category (or every product when category is empty) between two dates, e.g. a festive sale
CREATE TABLE IF NOT EXISTS category_offers (
  id         INT          NOT NULL AUTO_INCREMENT PRIMARY KEY,
  label      VARCHAR(60)  NOT NULL,                         -- shown to customers, e.g. "Avurudu offer"
  category   VARCHAR(60)  NULL,
  percent    TINYINT UNSIGNED NOT NULL,                     -- 1 to 90
  starts_on  DATE         NOT NULL,
  ends_on    DATE         NOT NULL,                         -- the last day it runs, in Sri Lanka time
  active     BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
) CHARACTER SET utf8mb4;

-- What happened, for "Recent activity" in the admin panel
CREATE TABLE IF NOT EXISTS activity (
  id         INT          NOT NULL AUTO_INCREMENT PRIMARY KEY,
  kind       ENUM('order','quote','update','customer','billing','access') NOT NULL,
  code       CHAR(9)      NULL,                              -- the order or quote it is about
  message    VARCHAR(255) NOT NULL,
  actor_id   INT          NULL,                              -- the admin who did it; empty for customers
  created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE SET NULL
) CHARACTER SET utf8mb4;

-- Bills. Never edited or deleted, only cancelled with a reason
CREATE TABLE IF NOT EXISTS invoices (
  id            INT           NOT NULL AUTO_INCREMENT PRIMARY KEY,
  number        INT           NOT NULL UNIQUE,            -- 1, 2, 3... shown as INV-00001
  job_code      CHAR(9)       NULL,                       -- the order or quote it is for, empty for other work
  customer_name VARCHAR(100)  NOT NULL,
  phone         VARCHAR(20)   NOT NULL,
  address       VARCHAR(500)  NULL,
  note          VARCHAR(500)  NULL,                       -- printed on the bill
  subtotal      DECIMAL(12,2) NOT NULL,
  delivery      DECIMAL(12,2) NOT NULL DEFAULT 0,
  discount      DECIMAL(12,2) NOT NULL DEFAULT 0,
  total         DECIMAL(12,2) NOT NULL,                   -- subtotal + delivery - discount
  due_on        DATE          NULL,
  created_by    INT           NULL,
  created_at    TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  cancelled_at  TIMESTAMP     NULL,
  cancelled_by  INT           NULL,
  cancel_reason VARCHAR(200)  NULL,
  INDEX (job_code),
  CHECK (total > 0),
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (cancelled_by) REFERENCES users(id) ON DELETE SET NULL
) CHARACTER SET utf8mb4;

CREATE TABLE IF NOT EXISTS invoice_items (
  id         INT           NOT NULL AUTO_INCREMENT PRIMARY KEY,
  invoice_id INT           NOT NULL,
  name       VARCHAR(120)  NOT NULL,
  qty        INT UNSIGNED  NOT NULL,
  unit_price DECIMAL(12,2) NOT NULL,
  FOREIGN KEY (invoice_id) REFERENCES invoices(id)
) CHARACTER SET utf8mb4;

CREATE TABLE IF NOT EXISTS payments (
  id            INT           NOT NULL AUTO_INCREMENT PRIMARY KEY,
  invoice_id    INT           NOT NULL,
  request_key   VARCHAR(64)   NOT NULL UNIQUE,            -- stops a double click from saving it twice
  amount        DECIMAL(12,2) NOT NULL,
  method        ENUM('cash','bank','card','other') NOT NULL,
  reference     VARCHAR(100)  NULL,
  paid_on       DATE          NOT NULL,
  created_by    INT           NULL,
  created_at    TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  cancelled_at  TIMESTAMP     NULL,
  cancelled_by  INT           NULL,
  cancel_reason VARCHAR(200)  NULL,
  CHECK (amount > 0),
  FOREIGN KEY (invoice_id) REFERENCES invoices(id),
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (cancelled_by) REFERENCES users(id) ON DELETE SET NULL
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

-- Who is logged in. Only a hash of each token is kept, so a copy of this table can't be used to log in
CREATE TABLE IF NOT EXISTS sessions (
  token_hash CHAR(64)  NOT NULL PRIMARY KEY,
  user_id    INT       NOT NULL,
  expires_at DATETIME  NOT NULL,                               -- UTC
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) CHARACTER SET utf8mb4;

-- A 6-digit code sent by email: to finish a login, a new account, a Google login for admins, or a new password.
-- The browser holds the challenge in a cookie; only hashes are kept, so a copy of this table can't be used.
CREATE TABLE IF NOT EXISTS login_codes (
  id             INT          NOT NULL AUTO_INCREMENT PRIMARY KEY,
  challenge_hash CHAR(64)     NOT NULL UNIQUE,
  code_hash      CHAR(64)     NOT NULL,                        -- sha256 of the challenge and the code together
  purpose        ENUM('login','register','google','reset') NOT NULL,
  user_id        INT          NULL,                            -- empty for a new account, made only once the code is right
  email          VARCHAR(254) NOT NULL,
  name           VARCHAR(100) NULL,                            -- new accounts only
  password_hash  VARCHAR(255) NULL,                            -- new accounts only
  attempts       TINYINT      NOT NULL DEFAULT 0,
  sends          TINYINT      NOT NULL DEFAULT 1,
  sent_at        DATETIME     NOT NULL,                        -- UTC, the last time this code was emailed
  expires_at     DATETIME     NOT NULL,                        -- UTC
  used_at        DATETIME     NULL,                            -- kept for a day, so the limits per email still count it
  created_at     DATETIME     NOT NULL,                        -- UTC
  INDEX (email, created_at),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) CHARACTER SET utf8mb4;

-- Browsers a customer ticked "Remember this browser" on. Admins are never remembered.
CREATE TABLE IF NOT EXISTS trusted_browsers (
  token_hash CHAR(64)  NOT NULL PRIMARY KEY,
  user_id    INT       NOT NULL,
  expires_at DATETIME  NOT NULL,                               -- UTC
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) CHARACTER SET utf8mb4;
