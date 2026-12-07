import bcrypt from 'bcryptjs';
import { getPool } from './db';

const globalForInit = globalThis;

const TABLE_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(60) NOT NULL UNIQUE,
    email VARCHAR(120) NOT NULL UNIQUE,
    full_name VARCHAR(120) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('superadmin', 'admin', 'staff') NOT NULL DEFAULT 'staff',
    phone VARCHAR(40) DEFAULT NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS store_settings (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    store_name VARCHAR(120) NOT NULL DEFAULT 'MasterCleaner',
    tagline VARCHAR(180) DEFAULT 'Solusi Produk Pembersih Berkualitas',
    phone VARCHAR(40) DEFAULT '0812-0000-0000',
    email VARCHAR(120) DEFAULT 'admin@mastercleaner.id',
    address TEXT,
    receipt_footer TEXT,
    tax_rate DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    low_stock_threshold INT NOT NULL DEFAULT 5,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS wallets (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    type ENUM('cash', 'bank', 'ewallet') NOT NULL DEFAULT 'cash',
    account_number VARCHAR(80) DEFAULT NULL,
    initial_balance DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    current_balance DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS accounts (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    code VARCHAR(20) NOT NULL UNIQUE,
    name VARCHAR(120) NOT NULL,
    type ENUM('asset', 'liability', 'equity', 'revenue', 'cogs', 'expense') NOT NULL,
    is_system TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS customers (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    phone VARCHAR(40) DEFAULT NULL,
    email VARCHAR(120) DEFAULT NULL,
    address TEXT,
    customer_type ENUM('retail', 'reseller', 'corporate') NOT NULL DEFAULT 'retail',
    notes TEXT,
    created_by BIGINT DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS products (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    sku VARCHAR(60) NOT NULL UNIQUE,
    name VARCHAR(160) NOT NULL,
    category VARCHAR(80) NOT NULL DEFAULT 'Pembersih Umum',
    unit VARCHAR(30) NOT NULL DEFAULT 'Botol',
    cost_price DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    sell_price DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    stock INT NOT NULL DEFAULT 0,
    min_stock INT NOT NULL DEFAULT 5,
    description TEXT,
    image_url LONGTEXT DEFAULT NULL,
    is_public TINYINT(1) NOT NULL DEFAULT 1,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS stock_movements (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    product_id BIGINT NOT NULL,
    type ENUM('in', 'out', 'adjustment') NOT NULL,
    quantity INT NOT NULL,
    previous_stock INT NOT NULL DEFAULT 0,
    new_stock INT NOT NULL DEFAULT 0,
    reference_type VARCHAR(40) DEFAULT 'manual',
    reference_id BIGINT DEFAULT NULL,
    notes VARCHAR(255) DEFAULT NULL,
    created_by BIGINT DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_stock_product (product_id),
    INDEX idx_stock_created (created_at)
  )`,
  `CREATE TABLE IF NOT EXISTS sales (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    invoice_number VARCHAR(50) NOT NULL UNIQUE,
    customer_id BIGINT DEFAULT NULL,
    customer_name VARCHAR(120) NOT NULL DEFAULT 'Pelanggan Umum',
    sale_date DATETIME NOT NULL,
    subtotal DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    discount DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    shipping_cost DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    tax_amount DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    total_amount DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    total_cogs DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    paid_amount DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    change_amount DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    payment_status ENUM('paid', 'partial', 'unpaid') NOT NULL DEFAULT 'paid',
    payment_method VARCHAR(50) DEFAULT 'Tunai',
    wallet_id BIGINT DEFAULT NULL,
    notes TEXT,
    created_by BIGINT DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_sales_date (sale_date),
    INDEX idx_sales_customer (customer_id),
    INDEX idx_sales_status (payment_status)
  )`,
  `CREATE TABLE IF NOT EXISTS sale_items (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    sale_id BIGINT NOT NULL,
    product_id BIGINT DEFAULT NULL,
    product_name VARCHAR(160) NOT NULL,
    unit VARCHAR(30) NOT NULL DEFAULT 'Pcs',
    quantity INT NOT NULL,
    cost_price DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    unit_price DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    subtotal DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    INDEX idx_sale_items_sale (sale_id)
  )`,
  `CREATE TABLE IF NOT EXISTS transactions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    type ENUM('income', 'expense', 'transfer') NOT NULL,
    wallet_id BIGINT NOT NULL,
    to_wallet_id BIGINT DEFAULT NULL,
    account_id BIGINT DEFAULT NULL,
    category VARCHAR(100) NOT NULL,
    amount DECIMAL(15,2) NOT NULL,
    transaction_date DATETIME NOT NULL,
    description VARCHAR(255) DEFAULT NULL,
    receipt_image LONGTEXT,
    reference_type VARCHAR(40) DEFAULT 'manual',
    reference_id BIGINT DEFAULT NULL,
    created_by BIGINT DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_tx_date (transaction_date),
    INDEX idx_tx_type (type),
    INDEX idx_tx_wallet (wallet_id)
  )`,
  `CREATE TABLE IF NOT EXISTS journal_entries (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    entry_date DATETIME NOT NULL,
    description VARCHAR(255) NOT NULL,
    reference_type VARCHAR(40) DEFAULT 'manual',
    reference_id BIGINT DEFAULT NULL,
    created_by BIGINT DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_journal_date (entry_date)
  )`,
  `CREATE TABLE IF NOT EXISTS journal_lines (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    journal_entry_id BIGINT NOT NULL,
    account_id BIGINT NOT NULL,
    debit DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    credit DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    memo VARCHAR(255) DEFAULT NULL,
    INDEX idx_jlines_entry (journal_entry_id),
    INDEX idx_jlines_account (account_id)
  )`,
  `CREATE TABLE IF NOT EXISTS portfolios (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(160) NOT NULL,
    category VARCHAR(80) NOT NULL DEFAULT 'Hasil Pembersihan',
    description TEXT,
    image_url LONGTEXT NOT NULL,
    is_published TINYINT(1) NOT NULL DEFAULT 1,
    created_by BIGINT DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_portfolio_pub (is_published, created_at)
  )`,
];

async function runInitialization() {
  const pool = getPool();

  for (const stmt of TABLE_STATEMENTS) {
    await pool.query(stmt);
  }

  // Safe idempotent column migration for existing TiDB / MySQL databases
  const [imgCol] = await pool.query("SHOW COLUMNS FROM products LIKE 'image_url'");
  if (!imgCol || imgCol.length === 0) {
    await pool.query('ALTER TABLE products ADD COLUMN image_url LONGTEXT DEFAULT NULL AFTER description');
  }
  const [pubCol] = await pool.query("SHOW COLUMNS FROM products LIKE 'is_public'");
  if (!pubCol || pubCol.length === 0) {
    await pool.query('ALTER TABLE products ADD COLUMN is_public TINYINT(1) NOT NULL DEFAULT 1 AFTER image_url');
  }

  // Seed default admin account (admin / qwerty) if missing
  const [userRows] = await pool.query('SELECT COUNT(*) AS cnt FROM users');
  if (Number(userRows[0]?.cnt || 0) === 0) {
    const adminHash = bcrypt.hashSync('qwerty', 10);
    await pool.query(
      `INSERT IGNORE INTO users (username, email, full_name, password_hash, role, phone, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        'admin',
        'admin@mastercleaner.id',
        'Administrator MasterCleaner',
        adminHash,
        'superadmin',
        '081200000001',
        1,
      ]
    );
  }

  // Seed store settings
  const [settingRows] = await pool.query('SELECT COUNT(*) AS cnt FROM store_settings');
  if (Number(settingRows[0]?.cnt || 0) === 0) {
    await pool.query(
      `INSERT INTO store_settings (store_name, tagline, phone, email, address, receipt_footer, tax_rate, low_stock_threshold)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'MasterCleaner',
        'Solusi Produk Pembersih Berkualitas & Higienis',
        '0812-3456-7890',
        'admin@mastercleaner.id',
        'Jl. Kebersihan Utama No. 88, Indonesia',
        'Terima kasih telah berbelanja di MasterCleaner!',
        0,
        5,
      ]
    );
  }

  // Seed default wallets
  const [walletRows] = await pool.query('SELECT COUNT(*) AS cnt FROM wallets');
  if (Number(walletRows[0]?.cnt || 0) === 0) {
    await pool.query(
      `INSERT INTO wallets (name, type, account_number, initial_balance, current_balance, is_active) VALUES
       ('Kas Tunai Toko', 'cash', '-', 2500000, 2500000, 1),
       ('Bank BCA MasterCleaner', 'bank', '8820192831', 5000000, 5000000, 1),
       ('QRIS / E-Wallet', 'ewallet', 'MC-QRIS-01', 750000, 750000, 1)`
    );
  }

  // Seed Chart of Accounts
  const [accRows] = await pool.query('SELECT COUNT(*) AS cnt FROM accounts');
  if (Number(accRows[0]?.cnt || 0) === 0) {
    await pool.query(
      `INSERT IGNORE INTO accounts (code, name, type, is_system) VALUES
       ('1101', 'Kas & Bank', 'asset', 1),
       ('1102', 'Piutang Pelanggan', 'asset', 1),
       ('1103', 'Persediaan Produk Pembersih', 'asset', 1),
       ('2101', 'Utang Usaha', 'liability', 1),
       ('3101', 'Modal Usaha Pemilik', 'equity', 1),
       ('4101', 'Penjualan Produk MasterCleaner', 'revenue', 1),
       ('4102', 'Pendapatan Lain-lain', 'revenue', 1),
       ('5101', 'Harga Pokok Penjualan (HPP)', 'cogs', 1),
       ('6101', 'Bahan Baku & Kemasan', 'expense', 1),
       ('6102', 'Gaji & Upah Karyawan', 'expense', 1),
       ('6103', 'Listrik, Air & Internet', 'expense', 1),
       ('6104', 'Sewa & Operasional Toko', 'expense', 1),
       ('6105', 'Transportasi & Pengiriman', 'expense', 1),
       ('6106', 'Promosi & Marketing', 'expense', 1),
       ('6107', 'Beban Operasional Lainnya', 'expense', 1)`
    );
  }

  // Seed initial MasterCleaner products if empty
  const [prodRows] = await pool.query('SELECT COUNT(*) AS cnt FROM products');
  if (Number(prodRows[0]?.cnt || 0) === 0) {
    await pool.query(
      `INSERT IGNORE INTO products (sku, name, category, unit, cost_price, sell_price, stock, min_stock, description, is_active) VALUES
       ('MC-LNT-1L', 'MasterCleaner Pembersih Lantai Lavender 1L', 'Pembersih Lantai', 'Botol', 14000, 24000, 48, 8, 'Pembersih lantai antibakteri aroma lavender tahan lama.', 1),
       ('MC-PRG-5L', 'MasterCleaner Sabun Cuci Piring Jeruk Nipis 5L', 'Dapur & Piring', 'Jerigen', 38000, 62000, 24, 5, 'Sabun cuci piring konsentrat ekstra kesat kemasan hemat 5 liter.', 1),
       ('MC-KRK-500', 'MasterCleaner Pembersih Kerak Kamar Mandi 500ml', 'Kamar Mandi', 'Botol', 16500, 29000, 32, 6, 'Formula ampuh mengangkat kerak air dan noda membandel porselen.', 1),
       ('MC-KCA-500', 'MasterCleaner Pembersih Kaca Crystal 500ml', 'Kaca & Permukaan', 'Botol Spray', 12000, 22000, 30, 6, 'Cairan pembersih kaca bebas buram dan cepat kering.', 1),
       ('MC-KRB-1L', 'MasterCleaner Karbol Sereh Wangi 1L', 'Disinfektan', 'Botol', 15000, 26000, 40, 8, 'Karbol sereh alami pengusir serangga dan bau tidak sedap.', 1),
       ('MC-DTR-5L', 'MasterCleaner Deterjen Cair Konsentrat 5L', 'Laundry', 'Jerigen', 45000, 75000, 18, 4, 'Deterjen cair rendah busa cocok untuk mesin cuci front & top loading.', 1)`
    );
  }

  // Seed initial sample customers if empty
  const [custRows] = await pool.query('SELECT COUNT(*) AS cnt FROM customers');
  if (Number(custRows[0]?.cnt || 0) === 0) {
    await pool.query(
      `INSERT IGNORE INTO customers (name, phone, email, address, customer_type, notes) VALUES
       ('Laundry Bersih Jaya', '081344556677', 'order@bersihjaya.id', 'Jl. Merdeka No. 12', 'reseller', 'Langganan deterjen & pewangi mingguan'),
       ('Resto Dapur Nusantara', '081988776655', 'purchasing@dapurnusantara.id', 'Jl. Sudirman Kav. 5', 'corporate', 'Order rutin sabun cuci piring 5L'),
       ('Ibu Sari (Rumah Tangga)', '085211223344', '', 'Perum Taman Melati Blok C4', 'retail', 'Pelanggan retail setia')`
    );
  }
}

export async function ensureDatabaseInitialized() {
  if (!globalForInit.__mcDbInitPromise) {
    globalForInit.__mcDbInitPromise = runInitialization().catch((err) => {
      globalForInit.__mcDbInitPromise = null;
      throw err;
    });
  }
  return globalForInit.__mcDbInitPromise;
}
