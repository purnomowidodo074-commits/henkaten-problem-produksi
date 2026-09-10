# Planning: Multi-tenant (per divisi)

Status: SELESAI & LIVE (2026-09-10). https://4r592pqi.insforge.site

Deploy dilakukan manual via `npx @insforge/cli deployments deploy .` (CLI di-login
ulang pakai `login --device`). GitHub Action masih gagal karena secret
`INSFORGE_USER_API_KEY` (uak_) expired — untuk deploy via push nanti: generate uak_
baru di dashboard InsForge -> `gh secret set INSFORGE_USER_API_KEY`.

Sudah beres:
- kode di main; deploy live & terverifikasi (anon lihat Casting/215, /dev gated, login developer OK)
- env deployment: SESSION_SECRET, DEVELOPER_USERNAME, DEVELOPER_PASSWORD
- migration + pembersihan data uji di DB live (DB InsForge cuma 1, dev=prod)

Sisa (dikerjakan pemilik app):
- ganti DEVELOPER_USERNAME/PASSWORD agar mudah diingat (`deployments env set` lalu
  `deployments deploy .` ulang — env var kepakai saat deploy)
- login `/login` sebagai developer -> panel `/dev` -> buat divisi + akun admin Casting

eslint: warning gaya `react-hooks/set-state-in-effect` yang sudah ada di kode lama
(pola `fetch()` di `useEffect`) — tidak memblokir build/deploy.

## Latar belakang

App sekarang single-tenant, dipakai divisi **Casting**. Tujuan: satu app dipakai
banyak divisi dengan data terisolasi per divisi ("yokoten" ke divisi lain).

Kondisi awal:

- Next.js 16 + InsForge (1 project, deploy via GitHub Action ke project id `a89a8c87-f634-48ab-a8c3-a0e107f4fdd9`).
- 2 tabel: `problems`, `settings_options` (opsi dropdown `line` & `pic`, dibedakan kolom `type`).
- Tidak ada login user. Yang ada: `AuthModal` (password hardcoded `leader123`/`maint123` untuk edit status/keterangan) dan `SettingsModal` (cek `ADMIN_USERNAME`/`ADMIN_PASSWORD` env var untuk kelola line & pic).
- Semua akses DB lewat 1 admin client (service key) di API routes. Siapa pun yang punya URL bisa input/edit/hapus.

## Prinsip

Satu database, satu deploy InsForge (seperti sekarang). Isolasi lewat kolom
`division_id`. Auth buatan sendiri, minimal, **tanpa RLS**, **tanpa dependency
baru** (pakai `node:crypto`).

## Peran

| Peran | Login | Bisa apa |
|---|---|---|
| Anonim | — | Operator penuh di divisi **default** (Casting): dashboard, input, edit, hapus problem. Edit status tetap via `AuthModal` lama (`leader123`/`maint123`). |
| Operator | username + password | Sama seperti anonim, tapi untuk divisinya sendiri. |
| Admin divisi | username + password | Operator + kelola line/pic divisinya + tambah/hapus akun operator divisinya. |
| Developer | env var | Buat/hapus divisi, set divisi default, buat/hapus akun admin tiap divisi. |

Admin superset dari operator (admin bisa semua yang operator bisa).

## Keputusan (hasil grilling)

1. **Model tenant:** 1 DB + kolom `division_id`. Bukan 1 project InsForge per divisi.
2. **Config kolom:** tidak ada. Semua divisi identik (line & pic). Developer hanya kelola divisi + akun admin.
3. **Auth:** buatan sendiri, minimal. Tabel `divisions` + `users`, cookie httpOnly bertanda-tangan. Tanpa RLS, tanpa signup publik.
4. **Cakupan login:** app tidak seluruhnya wajib login. Ada divisi default yang tampil tanpa login.
5. **Akun per divisi non-default:** 2 peran (admin + operator). Admin divisi bisa menambah akun operator.
6. **Developer:** kredensial di env var (`DEVELOPER_USERNAME` / `DEVELOPER_PASSWORD`). Satu developer.
7. **Katalog opsi:** hanya `line` & `pic`. `jenisProblem` tetap AV/PE/RQ hardcoded. `status` tetap hardcoded (dipakai logika dashboard).
8. **Config kolom per divisi:** tidak ada UI. Developer hanya buat divisi + buat/kelola akun admin.
9. **Akses anonim di divisi default:** operator penuh (lihat + input + edit + hapus). `AuthModal` dipertahankan apa adanya.
10. **Divisi default:** kolom `divisions.is_default` (tepat 1), awalnya Casting, developer bisa pindah.
11. **Data lama:** backfill semua baris `problems` & `settings_options` ke divisi Casting.
12. **Form login:** username unik global + password. Tidak ada dropdown pilih divisi — akun sudah tahu divisi & peran-nya.
13. **Login terpadu:** satu form `/login` untuk semua peran (operator/admin/developer). Form password bawaan di `SettingsModal` dihapus.

## Perubahan database (1 migration) — SUDAH DITERAPKAN

`migrations/20260910131010_multitenant-divisions-users.sql`, di-apply 2026-09-10.

Penamaan kolom: quoted camelCase (`"divisionId"`, `"isDefault"`, `"passwordHash"`)
mengikuti konvensi schema yang sudah ada (`"jenisProblem"`, `"picPerbaikan"`).
Tabel user dinamai **`app_users`** (bukan `users`) untuk hindari rancu dg `auth.users` InsForge.

- **`divisions`** (baru): `id`, `name`, `slug` unik, `"isDefault"` boolean (partial-unique index sehingga tepat 1 bernilai `true`), `"createdAt"`. Seed: `Casting`, `isDefault = true` (id=1).
- **`app_users`** (baru): `id`, `username` unik global, `"passwordHash"` (scrypt), `role` (`admin` | `operator`), `"divisionId"` FK `divisions(id)` ON DELETE CASCADE, `"createdAt"`.
- **`problems`**: tambah `"divisionId"` -> backfill 215 baris ke Casting -> `NOT NULL` + index.
- **`settings_options`**: tambah `"divisionId"` -> backfill 11 baris -> `NOT NULL`; ganti `UNIQUE(type, value)` -> `UNIQUE("divisionId", type, value)`.
- Tidak ada akun yang di-seed lewat SQL. Setelah deploy: developer login -> buat akun admin Casting -> admin Casting lanjut kelola line & pic.
- `prisma/schema.prisma` (SQLite, sudah stale & tidak dipakai runtime) tidak disentuh.

## Kode baru

- `lib/auth.ts`
  - `hashPassword` / `verifyPassword` -- `crypto.scrypt`.
  - cookie JSON bertanda-tangan HMAC-SHA256 (`SESSION_SECRET`), httpOnly, `SameSite=Lax`.
  - `getSession()` -- baca cookie di server component / route handler.
  - `getActiveDivisionId()` -- `session.divisionId` atau id divisi `is_default`.
  - `requireRole(...)` -- guard di route handler / layout.
- `app/login/page.tsx` + `POST /api/auth/login` + `POST /api/auth/logout`. Satu form semua peran.
- `app/dev/*` + `/api/dev/divisions*`, `/api/dev/divisions/[id]/admins` -- area developer (list/buat/hapus divisi, set default, kelola akun admin per divisi).
- `/api/admin/operators` -- admin kelola akun operator divisinya (list/buat/hapus).

## Kode yang diubah

- `app/api/problems/route.ts` & `app/api/problems/[id]/route.ts` -- semua query di-scope `division_id`; insert set `division_id`; PUT/DELETE verifikasi row milik divisi aktif.
- `app/api/options/route.ts` -- GET filter divisi; POST/DELETE ganti cek env `ADMIN_*` -> cek session role admin, scope divisi.
- `app/api/options/auth/route.ts` -- dihapus (digantikan `/login`).
- `app/page.tsx` -- query dashboard di-scope divisi aktif.
- `components/SettingsModal.tsx` -- buang form password; kalau bukan admin -> arahkan `/login`; kalau admin -> langsung kelola line/pic + section akun operator, scoped ke divisi session.
- `components/Navbar.tsx` -- tampilkan konteks divisi + tombol Login/Logout.
- `lib/useOptions.ts` -- hapus fallback `DEFAULT_LINES` / `DEFAULT_PICS` (atau biarkan sebagai last-resort).
- `.env.example` -- tambah `SESSION_SECRET`, `DEVELOPER_USERNAME`, `DEVELOPER_PASSWORD`; hapus `ADMIN_USERNAME` / `ADMIN_PASSWORD`.

## Keputusan implementasi

- **Tanpa `middleware.ts`.** Guard via `requireRole()` di ~6 route handler + layout `/dev`. Menghindari isu edge-runtime di hosting InsForge.
- Password hash: `crypto.scrypt`. Cookie: HMAC-SHA256, httpOnly, `SameSite=Lax`.
- Baca skill InsForge sebelum menyentuh migration/DB.

## Bukan bagian dari pekerjaan ini

RLS, config kolom per divisi, subdomain, switcher divisi di dalam app,
self-signup, reset password (admin/dev hapus + buat ulang), audit log,
`AuthModal` `leader123` / `maint123` (dibiarkan apa adanya).

## Risiko / catatan

- Divisi default tetap bisa ditulis siapa saja tanpa login (sesuai Keputusan 9) -- risiko diterima.
- `settings_options` unique constraint lama harus di-drop sebelum yang baru dibuat.
- Isu hosting InsForge dihindari dengan tidak memakai middleware.

## Urutan implementasi

1. Migration DB (`divisions`, `users`, `division_id`, backfill, constraint).
2. `lib/auth.ts`.
3. `/api/auth/login` + `/api/auth/logout` + `app/login`.
4. Scope `division_id` di `/api/problems*`, `/api/options`, `app/page.tsx`.
5. `SettingsModal` -> auth via session, section akun operator, `/api/admin/operators`.
6. `app/dev/*` + `/api/dev/*`.
7. `Navbar` konteks divisi + Login/Logout.
8. `.env.example`, hapus `/api/options/auth`, bersihkan `useOptions` fallback.
9. Deploy -> developer buat divisi + akun admin Casting.
