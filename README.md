Sistem Informasi Henkaten & Problem Produksi — aplikasi multi-divisi (multi-tenant).
Tiap divisi punya data problem, daftar line, dan daftar PIC perbaikan sendiri.

## Panduan Admin Divisi

**Peran:** admin bisa input/edit problem seperti operator, plus mengelola daftar
line & PIC perbaikan divisinya dan membuat akun operator.

### Alur singkat

```mermaid
flowchart TD
    A("1 · Klik Login<br/>username + password admin") --> B("2 · Semua halaman tampil<br/>data divisimu saja")
    B --> C("3 · Buka menu Pengaturan")
    C --> D("Kelola Line dan PIC Perbaikan")
    C --> E("Buat / hapus akun Operator")
    D --> F("4 · Klik Keluar<br/>kembali ke divisi default")
    E --> F
    class A start
    class F done
    classDef start fill:#fed7aa,stroke:#c2410c
    classDef done fill:#a7f3d0,stroke:#047857
```

### Siapa bisa apa

Lapisan luar bisa semua yang ada di dalamnya.

```mermaid
flowchart TB
    subgraph DEV["Developer"]
        d1("Buat divisi<br/>Buat / hapus akun admin<br/>Pilih divisi default")
        subgraph ADM["Admin divisi — kamu"]
            a1("Kelola Line dan PIC<br/>Buat / hapus akun operator")
            subgraph OPR["Operator"]
                o1("Input dan edit data problem<br/>Dashboard · Input · Management Data")
            end
        end
    end
    style ADM fill:#fef3c7,stroke:#b45309,stroke-width:3px
    style OPR fill:#a7f3d0,stroke:#047857
    style DEV fill:#dbeafe,stroke:#1e40af
```

> Versi Excalidraw dari diagram ini ada di [`docs/admin-divisi.excalidraw`](docs/admin-divisi.excalidraw)
> — buka di [excalidraw.com](https://excalidraw.com) untuk mengedit.

### Masuk

1. Buka aplikasi, klik **Login** di kanan atas.
2. Masukkan username & password admin (dibuatkan oleh developer).
3. Setelah masuk, semua halaman (Dashboard, Input, Management Data) otomatis
   menampilkan data divisimu saja. Nama divisi terlihat di kanan atas.

### Mengelola Line & PIC Perbaikan

1. Klik ikon **⚙ (gear)** di kanan atas navbar.
2. Di bagian **Line** dan **PIC Perbaikan**: ketik nama baru lalu **Tambah**, atau
   klik **✕** pada chip untuk menghapus.
3. Perubahan langsung dipakai di dropdown halaman Input & filter Management Data.

> Menghapus line/PIC **tidak** mengubah data problem lama yang sudah memakainya —
> hanya menghilangkannya dari pilihan berikutnya.

### Membuat Akun Operator

1. Di modal pengaturan (ikon ⚙), bagian **Akun Operator**.
2. Isi **username** (unik, mis. `casting_op1`) dan **password** (min 6 karakter),
   klik **Tambah**.
3. Beri username & password itu ke operator. Mereka login lewat tombol **Login**.
4. Hapus akun operator dengan tombol **✕** di daftar.

### Keluar

Klik **Keluar** di kanan atas. Tampilan kembali ke divisi default (tanpa login).

### Hal yang TIDAK bisa admin lakukan

Membuat divisi baru, membuat/menghapus akun admin, atau mengganti divisi default —
itu wewenang developer.

---

This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
