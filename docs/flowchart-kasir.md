# Alur Sistem Kasir CafePOS

## Flowchart Utama — End to End

```mermaid
flowchart TD
    %% ===== START =====
    START([Mulai]) --> ROLE{Pilih Role}
    ROLE -->|CASHIER| C[/cashier\]
    ROLE -->|WAITER| W[/waiter\]
    ROLE -->|KITCHEN| K[/kitchen\]
    ROLE -->|INVENTORY| I[/inventory\]
    ROLE -->|OWNER| O[/owner\]
    ROLE -->|CUSTOMER| CU[/customer\]

    %% ===== CASHIER FLOW =====
    C --> C1{"Tab: Pesan atau Bayar?"}

    %% -- Alur Pesan --
    C1 -->|Pesan| C2[Pilih Kategori / Cari Menu]
    C2 --> C3[Klik Produk → Tambah ke Cart]
    C3 --> C4{Tambah lagi?}
    C4 -->|Ya| C2
    C4 -->|Tidak| C5[Pilih Meja dari Dropdown]
    C5 --> C6[Klik: Kirim ke Dapur]
    C6 --> C7{createOrder}
    C7 -->|selectedTableId valid| C8[Order PENDING, Meja → OCCUPIED]
    C7 -->|Takeaway| C9[Order PENDING, tanpa meja]
    C8 --> C10[Cart dikosongkan, success anim]
    C9 --> C10
    C10 --> C1

    %% -- Alur Bayar --
    C1 -->|Bayar| C11[Tab: Bayar]
    C11 --> C12[Lihat daftar pesanan siap bayar]
    C12 --> C13[Klik: Bayar]
    C13 --> C14[Pilih Metode Pembayaran]
    C14 -->|Tunai| C15[Input jumlah uang]
    C15 --> C16[Hitung kembalian]
    C14 -->|QRIS| C17[Tampilkan QR Code]
    C14 -->|Kartu| C18[Input No/Exp/CVV]
    C14 -->|E-Wallet| C19[Pilih provider]
    C16 --> C20[Konfirmasi]
    C17 --> C20
    C18 --> C20
    C19 --> C20
    C20 --> C21{completePayment}
    C21 --> C22[Payment COMPLETED]
    C22 --> C23[Kurangi stok bahan via Resep]
    C23 --> C24[Catat StockMovement: PRODUCTION]
    C24 --> C25[Tambah loyalty points]
    C25 --> C26[Order → COMPLETED]
    C26 --> C27[Meja → AVAILABLE]
    C27 --> C28[Tampilkan struk → Cetak / Tutup]
    C28 --> C1

    %% ===== KITCHEN FLOW =====
    K --> K1[Lihat pesanan PENDING]
    K1 --> K2[Audio Chime untuk pesanan baru]
    K2 --> K3[Klik: Terima → PROCESSING]
    K3 --> K4[Klik: Siap → READY]
    K4 --> K5[Klik: Sajikan → SERVED]
    K5 --> K6{Pesanan lain?}
    K6 -->|Ya| K1
    K6 -->|Tidak| K

    %% ===== WAITER FLOW =====
    W --> W1[Lihat Grid Meja]
    W1 --> W2[Klik meja → detail panel]
    W2 --> W3{Status Meja?}

    W3 -->|AVAILABLE| W4[Tampilkan tombol: Pesan]
    W4 --> W5[Buka dialog → pilih menu]
    W5 --> W6[Klik: Kirim Pesanan]
    W6 --> W7[addToCart → setSelectedTable → createOrder]
    W7 --> W8[Meja → OCCUPIED, Order → PENDING]
    W8 --> W1

    W3 -->|OCCUPIED| W9[Tampilkan tombol: Tambah & Bayar]
    W9 --> W10[Tambah item] --> W6
    W9 --> W11[Klik: Bayar → Meja WAITING_PAYMENT]
    W11 --> W1

    W3 -->|WAITING_PAYMENT| W12[Tampilkan tombol: Bersihkan]
    W12 --> W13[Klik: Bersihkan → Meja CLEANING]
    W13 --> W1

    W3 -->|CLEANING| W14[Tampilkan tombol: Selesai]
    W14 --> W15[Klik: Selesai → Meja AVAILABLE]
    W15 --> W1

    W3 -->|RESERVED| W16[Tampilkan tombol: Batal]
    W16 --> W17[Klik: Batal → Meja AVAILABLE]
    W17 --> W1

    %% ===== INVENTORY FLOW =====
    I --> I1[Lihat daftar bahan baku]
    I1 --> I2[Lihat stok, minimum stok, cost]
    I2 --> I3[Filter: bahan low stock]
    I3 --> I4[Tambah mutasi stok: IN / OUT / WASTE]
    I4 --> I1

    %% ===== OWNER FLOW =====
    O --> O1[Lihat Dashboard]
    O1 --> O2[Revenue hari ini & total]
    O2 --> O3[Chart: tren penjualan 7 hari]
    O3 --> O4[Chart: breakdown kategori]
    O4 --> O5[Chart: jam sibuk]
    O5 --> O6[Top 5 best selling items]
    O6 --> O7[Total profit]
    O7 --> O8[Manajemen pengguna]
    O8 --> O1

    %% ===== CUSTOMER FLOW =====
    CU --> CU1[Lihat menu all categories]
    CU1 --> CU2[Buat reservasi]
    CU2 --> CU3[Pilih meja → isi data]
    CU3 --> CU4[Booking dibuat → Meja RESERVED]
    CU4 --> CU1

    %% Styling
    style C fill:#2563eb,color:#fff
    style C7 fill:#f59e0b,color:#000
    style C21 fill:#10b981,color:#fff
    style K fill:#dc2626,color:#fff
    style W fill:#8b5cf6,color:#fff
    style I fill:#0891b2,color:#fff
    style O fill:#059669,color:#fff
    style CU fill:#d97706,color:#fff
```

---

## State Diagram — Status Meja

```mermaid
stateDiagram-v2
    [*] --> AVAILABLE : Initial

    %% Dari AVAILABLE
    AVAILABLE --> OCCUPIED : Cashier/Waiter buat order
    AVAILABLE --> RESERVED : Customer booking
    AVAILABLE --> CLEANING : Waiter: Bersihkan (manual)

    %% Dari OCCUPIED
    OCCUPIED --> AVAILABLE : Semua order di meja selesai/dibatalkan
    OCCUPIED --> WAITING_PAYMENT : Waiter klik Bayar

    %% Dari WAITING_PAYMENT
    WAITING_PAYMENT --> AVAILABLE : Cashier selesaikan pembayaran
    WAITING_PAYMENT --> CLEANING : Waiter: Bersihkan (setelah bayar lewat waiter)

    %% Dari RESERVED
    RESERVED --> OCCUPIED : Customer datang, order dibuat
    RESERVED --> AVAILABLE : Waiter: Batal reservasi

    %% Dari CLEANING
    CLEANING --> AVAILABLE : Waiter: Selesai bersih

    note right of OCCUPIED : Masih ada order aktif (PENDING/PROCESSING/READY/SERVED)
    note right of WAITING_PAYMENT : Menunggu cashier proses pembayaran
    note right of CLEANING : Meja sedang dibersihkan, belum bisa dipakai
```

**Aturan penting — OCCUPIED → AVAILABLE:**

```
Order di-cancel (CANCELLED) 
  → cek: apakah masih ada order aktif lain di meja yang sama?
    → Ya: tetap OCCUPIED
    → Tidak: AVAILABLE

Semua order di meja selesai (COMPLETED via payment)
  → Meja tetap OCCUPIED sampai waiter ubah status
```

---

## State Diagram — Status Pesanan

```mermaid
stateDiagram-v2
    [*] --> PENDING : Kirim ke Dapur

    PENDING --> PROCESSING : Kitchen: Terima
    PROCESSING --> READY : Kitchen: Siap
    READY --> SERVED : Kitchen: Sajikan
    SERVED --> COMPLETED : Cashier: Bayar

    PENDING --> CANCELLED : Waiter/Cashier batalkan
    PROCESSING --> CANCELLED : Waiter/Cashier batalkan

    note right of PENDING : Muncul di Kitchen Display + Audio Chime
    note right of PROCESSING : Timer berjalan
    note right of READY : Muncul di tab Bayar kasir
    note right of SERVED : Muncul di tab Bayar kasir + menunggu bayar
    note right of COMPLETED : Stok dikurangi, poin ditambahkan
```

---

## Sequence Diagram — Lengkap

```mermaid
sequenceDiagram
    participant C as Cashier
    participant S as Zustand Store
    participant K as Kitchen
    participant W as Waiter

    Note over C,W: ===== 1. MEMBUAT PESANAN =====
    C->>C: Pilih produk → addToCart()
    C->>S: setSelectedTable(tableId)
    C->>S: createOrder()
    activate S
    S->>S: Buat Order (status: PENDING)
    S->>S: Meja: AVAILABLE → OCCUPIED
    S->>S: Kosongkan cart, reset selectedTableId
    S-->>C: Return Order object
    deactivate S

    Note over C,W: ===== 2. DAPUR MEMPROSES =====
    K->>S: updateOrderStatus(PROCESSING)
    K->>S: updateOrderStatus(READY)
    K->>S: updateOrderStatus(SERVED)

    Note over C,W: ===== 3. WAITER KELOLA MEJA =====
    W->>S: updateTableStatus(WAITING_PAYMENT)
    Note right of W: Waiter lihat meja OCCUPIED → klik Bayar

    Note over C,W: ===== 4. PEMBAYARAN =====
    C->>S: completePayment(orderId, method)
    activate S
    S->>S: Create Payment record (COMPLETED)
    S->>S: Deduct ingredient stock via Recipes
    S->>S: Create StockMovement (PRODUCTION)
    S->>S: Add loyalty points
    S->>S: Order: SERVED → COMPLETED
    S->>S: Meja: WAITING_PAYMENT → AVAILABLE
    S-->>C: State updated
    deactivate S
    C->>C: Tampilkan struk → Cetak

    Note over C,W: ===== 5. WAITER BERSIHKAN =====
    W->>S: updateTableStatus(CLEANING)
    W->>S: updateTableStatus(AVAILABLE)
```

---

## Tabel Ringkasan — Siapa Melakukan Apa

| Langkah | Actor | Aksi | Efek pada Store |
|---------|-------|------|-----------------|
| 1 | Cashier | Pilih menu → tambah cart | `cart[]` terisi |
| 2 | Cashier | Pilih meja | `selectedTableId` = tableId |
| 3 | Cashier | Klik "Kirim ke Dapur" | Order **PENDING**, Meja **OCCUPIED** |
| 4 | Kitchen | Terima | Order **PROCESSING** |
| 5 | Kitchen | Selesai masak | Order **READY** |
| 6 | Kitchen | Sajikan | Order **SERVED** |
| 7 | Waiter | (di meja OCCUPIED) Klik "Bayar" | Meja **WAITING_PAYMENT** |
| 8 | Cashier | Pilih order → pilih metode bayar | Payment **COMPLETED**, Order **COMPLETED**, Meja **AVAILABLE**, Stok terkurang |
| 9 | Waiter | (di meja WAITING_PAYMENT) Klik "Bersihkan" | Meja **CLEANING** |
| 10 | Waiter | (di meja CLEANING) Klik "Selesai" | Meja **AVAILABLE** |

---

## Catatan Penting

### 1. Alur Table Status setelah Fix
```
createOrder() dipanggil:
  ✅ selectedTableId terisi → Meja jadi OCCUPIED
  ✅ selectedTableId null (Takeaway) → Tidak ada perubahan meja
  ❌ selectedTableId tidak valid → Tidak ada perubahan (aman)
```

### 2. Zustand Persist Config
Semua data di-persist ke localStorage (`cafepos-storage`):
- `partialize`: Semua field data termasuk `tables` disimpan eksplisit
- `merge`: Fungsi kustom yang revive dates + include `tables` saat load
- `storage`: localStorage (synchronous)

### 3. Cross-tab sync
Dashboard layout memiliki `useStorageSync()` yang listen `StorageEvent` untuk sync state antar tab browser.
