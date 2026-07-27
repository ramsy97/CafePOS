# PRD - CafePOS System

## 1. Ringkasan Produk

**CafePOS** adalah Point of Sales & management system untuk kafe/restoran kecil. Sistem ini mencakup pemesanan meja, display dapur, pembayaran, manajemen stok bahan baku, loyalitas pelanggan, dan dashboard owner — semua dalam satu aplikasi web berbasis Next.js.

| Item | Detail |
|------|--------|
| **Platform** | Web (Responsive: Mobile + Desktop) |
| **Tech Stack** | Next.js 16, React 19, TypeScript, Zustand 5 (state + persist), Tailwind CSS 4, Framer Motion, Recharts, jsPDF |
| **Target User** | Kafe kecil-menengah dengan 1-10 meja |
| **Status** | MVP Feature-Complete — single-device, single-store, in-memory with localStorage persistence. Mencakup POS, Kitchen Display, Inventory, Owner Dashboard (dengan Manage Menu + Export CSV/PDF), Customer Self-Order, dan Booking. |
| **Theme** | Dark mode default, light mode secondary (toggle di navbar) |

---

## 2. Role & Pengguna

| Role | Akses Halaman | Tugas Utama |
|------|---------------|-------------|
| **CASHIER** | `/cashier` | Membuat pesanan, memproses pembayaran, mencetak struk |
| **WAITER** | `/waiter` | Mengelola meja, menambah item pesanan, mengatur status meja (minta bayar, bersihkan) |
| **KITCHEN** | `/kitchen` | Melihat pesanan masuk, mengupdate status masak (Process → Ready → Served) |
| **INVENTORY** | `/inventory` | Mengelola stok bahan baku, mencatat mutasi stok |
| **OWNER** | `/owner` | Dashboard analitik (pendapatan, jam sibuk, menu terlaris), kelola pengguna |
| **CUSTOMER** | `/customer` | Lihat menu, self-ordering (cart → kirim ke dapur), reservasi, tracking, loyalty |

---

## 3. Fitur per Role

### 3.1 CASHIER (`/cashier`)
- **Menu Grid**: Lihat semua produk (dengan filter kategori & search)
- **Cart**: Tambah/hapus item, atur quantity, catatan per item
- **Pilih Meja**: Dropdown daftar meja yang tersedia (`AVAILABLE`) atau Takeaway
- **Kirim ke Dapur**: Buat order → status `PENDING`, meja → `OCCUPIED`
- **Tab Bayar**: Lihat pesanan siap bayar (READY/SERVED/WAITING_PAYMENT)
- **Payment Modal**: Pilih metode (Tunai/QRIS/Kartu/E-Wallet), hitung kembalian, cetak struk
- **Loyalty Points**: Otomatis tambah poin tiap transaksi

### 3.2 WAITER (`/waiter`)
- **Table Grid**: Lihat semua meja dengan status (Tersedia/Terisi/Bayar/Bersih/Reservasi)
- **Pesan**: Buat pesanan baru untuk meja `AVAILABLE`
- **Tambah Item**: Tambah item ke order aktif meja `OCCUPIED`
- **Minta Bayar**: Ubah meja `OCCUPIED` → `WAITING_PAYMENT`
- **Bersihkan**: Ubah meja `WAITING_PAYMENT` → `CLEANING`
- **Selesai**: Ubah meja `CLEANING` → `AVAILABLE`
- **Batal**: Ubah meja `RESERVED` → `AVAILABLE`

### 3.3 KITCHEN (`/kitchen`)
- **Order Cards**: Lihat pesanan masuk realtime
- **Progress**: Terima → `PROCESSING`, Selesai → `READY`, Sajikan → `SERVED`
- **Audio Chime**: Notifikasi suara saat pesanan baru masuk
- **Timer**: Waktu tunggu per pesanan (kuning >10m, merah >15m)

### 3.4 INVENTORY (`/inventory`)
- **Daftar Bahan**: Lihat semua ingredient dengan stok, unit, minimum stok
- **Mutasi Stok**: Catat stok masuk/keluar/waste/production
- **Low Stock Warning**: Bahan dengan stok ≤ minimum stok

### 3.5 OWNER (`/owner`)
- **Dashboard**: Pendapatan hari ini, total transaksi, profit, margin, low stock count
- **Charts**: Tren penjualan 7 hari (line), breakdown kategori (pie), jam sibuk (bar)
- **Best Sellers**: 5 menu terlaris dengan progress bar & revenue
- **Tabel Tab** (Orders / Menu / Staff):
  - **Orders**: Order terbaru (nomor, items, amount, status, waktu) dengan tab
  - **Menu**: Kelola menu — toggle available/unavailable, edit, hapus
  - **Staff**: Daftar user non-CUSTOMER (name, role, status)
- **Manage Menu**:
  - **Tambah Menu**: Modal form — nama, deskripsi, harga, kategori, upload foto (base64), toggle available
  - **Edit Menu**: Klik pensil → modal terisi data lama
  - **Toggle Availability**: Klik badge Available/Unavailable langsung berubah
  - Foto upload via FileReader → base64 → persist di localStorage
  - Menu baru langsung muncul di Cashier, Customer, dan Waiter (baca dari store yang sama)
- **Export** (dropdown):
  - **CSV**: Excel XML Spreadsheet (.xls) — blue header, zebra stripes, number formatting, column widths
  - **PDF**: jsPDF — stat cards, Best Selling Items table, Recent Orders table, auto page break

### 3.6 CUSTOMER (`/customer`)
- **Menu View**: Lihat semua menu (filter kategori + search), gambar produk real (Unsplash) dengan fallback emoji kategori
- **Self-Ordering**: Tambah produk ke cart, langsung kirim ke dapur + bayar (prepaid)
- **Cart Panel**: Bottom sheet — lihat item, atur quantity, hapus, total harga
- **Payment Modal**: Pilih metode (QRIS/Cash/Card/E-Wallet), QRIS QR code display, konfirmasi
- **Receipt/Struk**: Modal struk setelah bayar — Cetak (window.print) + Tutup (clear cart)
- **Order Confirmation**: Notifikasi sukses + nomor order setelah kirim
- **Reservasi**: Buat booking meja (pilih meja, tanggal, jam, jumlah tamu)
- **Order Tracking**: Lacak status pesanan via nomor order
- **Loyalty**: Lihat poin, tier member, redeem reward

---

## 4. Alur Status

### 4.1 Status Meja (`TableStatus`)

```
AVAILABLE ──(order dibuat)──▶ OCCUPIED
OCCUPIED ──(waiter: Minta Bayar)──▶ WAITING_PAYMENT
WAITING_PAYMENT ──(cashier: Bayar)──▶ AVAILABLE
OCCUPIED ──(order di-cancel, tidak ada order aktif lain)──▶ AVAILABLE
AVAILABLE ──(customer: Reservasi)──▶ RESERVED
RESERVED ──(waiter: Batal)──▶ AVAILABLE
WAITING_PAYMENT ──(waiter: Bersihkan)──▶ CLEANING
CLEANING ──(waiter: Selesai)──▶ AVAILABLE
```

### 4.2 Status Pesanan (`OrderStatus`)

```
PENDING ──(kitchen: Terima)──▶ PROCESSING
PROCESSING ──(kitchen: Siap)──▶ READY
READY ──(kitchen: Sajikan)──▶ SERVED
SERVED ──(cashier: Bayar)──▶ COMPLETED
READY ──(kitchen: Sajikan, prepaid)──▶ COMPLETED  (prepaid: langsung COMPLETED + meja AVAILABLE)
PENDING ──(cancel)──▶ CANCELLED
PROCESSING ──(cancel)──▶ CANCELLED
```

### 4.3 Flow Pembayaran

```
Pilih Order (READY/SERVED/WAITING_PAYMENT) → Pilih Metode →
  Tunai   → Input jumlah → Hitung kembalian → Konfirmasi
  QRIS    → Tampilkan QR → (scan) → Konfirmasi
  Kartu   → Input No/Exp/CVV → Konfirmasi
  E-Wallet → Pilih provider → Konfirmasi
→ completePayment() → Payment COMPLETED → Order COMPLETED → Meja AVAILABLE
```

---

## 5. Arsitektur Teknis

### 5.1 Stack

| Layer | Teknologi |
|-------|-----------|
| Framework | Next.js 16 (App Router) |
| UI Library | React 19 |
| State Management | Zustand 5 (persist: localStorage) |
| Styling | Tailwind CSS 4 |
| Animation | Framer Motion |
| Database ORM | Prisma (SQLite) |
| Icons | Lucide React |
| Charts | Recharts |

### 5.2 State Management (Zustand)

Semua state aplikasi dikelola dalam satu store (`src/lib/store.ts`):
- **Data**: `users`, `categories`, `products`, `ingredients`, `recipes`, `tables`, `orders`, `payments`, `stockMovements`, `bookings`, `cart`, `selectedTableId`, `loyaltyPoints`
- **Persist**: Semua data field di-persist ke localStorage (`cafepos-storage`) via Zustand 5 `persist` middleware
- **Merge**: Custom `merge` function — revive date fields (`createdAt`, `updatedAt`, `date`), deduplikasi `stockMovements` (detect duplicate ID → assign new ID dengan counter suffix), isi `image` produk dari `demoProducts` jika kosong
- **Version**: `version: 1` — jika struktur store berubah di masa depan, `migrate` function akan menangani transformasi data lama
- **Sync**: Cross-tab sync via `StorageEvent` listener di dashboard layout
- **Product Actions** (ditambahkan untuk Manage Menu):
  - `addProduct(product)` — tambah produk baru ke array `products`
  - `updateProduct(id, data)` — update partial fields (nama, harga, gambar, dll)
  - `toggleProductAvailability(id)` — toggle `isAvailable` (tampil/sembunyi dari menu)
- **Stock Movement**:
  - `addMovementAndUpdateStock(ingredientId, newStock, movement)` — atomic: update stok + buat movement dalam satu `set()` call
  - ID movement pakai counter (`sm-${Date.now()}-${counter}`) untuk hindari duplicate key collision

### 5.3 Seed Data

Aplikasi berjalan dengan data demo yang di-load saat pertama kali:
- 10 meja dengan berbagai status (AVAILABLE, OCCUPIED, WAITING_PAYMENT, RESERVED, CLEANING)
- 10 produk dengan resep bahan baku, masing-masing dilengkapi gambar real dari Unsplash
- 10 bahan baku (ingredients)
- 6 user (masing-masing role)
- Data analitik statis (hardcoded)
- Produk memiliki field `image?: string` untuk URL gambar (fallback ke emoji kategori jika gagal load)

---

## 6. Aturan Bisnis

### 6.1 Aturan Meja
- Meja hanya bisa dipilih di dropdown cashier jika status `AVAILABLE`
- `createOrder()` mengubah meja jadi `OCCUPIED` hanya jika `selectedTableId` valid
- `completePayment()` mengubah meja jadi `AVAILABLE` (setelah bayar)
- Jika order di-cancel dan tidak ada order aktif lain untuk meja tersebut, meja kembali `AVAILABLE`
- Waiter bertanggung jawab atas siklus: `OCCUPIED → WAITING_PAYMENT → CLEANING → AVAILABLE`

### 6.2 Aturan Stok
- Saat pembayaran sukses, stok bahan dikurangi sesuai resep produk
- Stok tidak boleh negatif (di-clamp ke 0)
- Notifikasi low stock jika stok ≤ minimum stock

### 6.3 Aturan Pembayaran
- Cash: harus input jumlah ≥ total, hitung kembalian otomatis
- QRIS: tampilkan QR code statis (belum integrasi payment gateway)
- Kartu: input manual No/Exp/CVV (belum integrasi payment gateway)
- Setelah payment: poin loyalitas otomatis ditambahkan (1 poin per 1000 IDR)

### 6.4 Aturan Pesanan
- Order bisa di-cancel hanya saat status `PENDING` atau `PROCESSING`
- Kitchen bisa memproses dari `PENDING → PROCESSING → READY → SERVED`
- Pembayaran hanya bisa untuk order dengan status `READY`, `SERVED`, atau meja `WAITING_PAYMENT`

---

## 7. Halaman & Routing

| Path | File | Role | Deskripsi |
|------|------|------|-----------|
| `/` | `page.tsx` | Semua | Landing page — pilih role |
| `/cashier` | `cashier/page.tsx` | CASHIER | POS Terminal |
| `/waiter` | `waiter/page.tsx` | WAITER | Tables & Orders |
| `/kitchen` | `kitchen/page.tsx` | KITCHEN | Kitchen Display |
| `/inventory` | `inventory/page.tsx` | INVENTORY | Inventory Management |
| `/owner` | `owner/page.tsx` | OWNER | Dashboard & Analytics |
| `/customer` | `customer/page.tsx` | CUSTOMER | QR Menu & Booking |

---

## 8. Data Model

### Entity Relationship

```
User ─── hasMany ─── Order
Table ─── hasMany ─── Order
Table ─── hasMany ─── Booking
Category ─── hasMany ─── Product
Product ─── hasMany ─── Recipe ─── belongsTo ─── Ingredient
Order ─── hasMany ─── OrderItem ─── belongsTo ─── Product
Order ─── hasOne ─── Payment
Ingredient ─── hasMany ─── StockMovement
```

### Key Fields per Entity

| Entity | Key Fields |
|--------|------------|
| **User** | id, name, email, password, role, isActive |
| **Table** | id, number, name, status (enum), seats |
| **Product** | id, name, description, price, image (URL/base64), categoryId, isAvailable |
| **Category** | id, name, icon |
| **Ingredient** | id, name, unit, stock, minimumStock, costPerUnit |
| **Recipe** | productId, ingredientId, quantity |
| **Order** | id, orderNumber, tableId, status, totalAmount |
| **OrderItem** | orderId, productId, quantity, price, notes |
| **Payment** | id, orderId, amount, method, status, reference |
| **StockMovement** | ingredientId, type, quantity, notes |
| **Booking** | tableId, name, phone, date, time, guests, status |

---

## 9. Batasan & Catatan

### Saat Ini (MVP)
- **Single store**: Semua state dalam satu Zustand store (belum ada backend API)
- **localStorage**: Data tidak hilang saat refresh, tapi hilang jika localStorage dihapus. Kapasitas terbatas (~5-10MB), foto base64 besar bisa penuh
- **Single device**: Belum ada autentikasi/login (pilih role dari dropdown)
- **Demo data**: Tidak ada koneksi ke database (seed data in-memory)
- **No real payment gateway**: QRIS, Kartu, E-Wallet hanya simulasi UI
- **No multi-user concurrency**: Tidak ada conflict resolution antar user
- **Gambar produk**: Upload foto via base64 (FileReader) — tidak scalable untuk banyak gambar resolusi tinggi
- **Theme**: Dark mode default, preferensi tidak persist antar session (reset ke dark tiap refresh)

### Ke Depan
- [ ] Backend API (Next.js API routes atau server terpisah)
- [ ] Database PostgreSQL (production) + SQLite (dev)
- [ ] Autentikasi & otorisasi
- [ ] Real-time multi-device (WebSocket)
- [ ] Integrasi payment gateway
- [ ] Manajemen diskon & promo
- [ ] Laporan keuangan & export
- [ ] Multi-outlet support
