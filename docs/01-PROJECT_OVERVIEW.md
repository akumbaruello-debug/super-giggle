# docs/00-PROJECT_CONTEXT.md

# Internal IT Ticketing System

> **Project Documentation**
> **Version:** 1.0
> **Status:** Draft (Part 1)

---

# Document Information

| Item              | Value                                          |
| ----------------- | ---------------------------------------------- |
| Project Name      | Internal IT Ticketing System                   |
| Project Type      | Internal Web Application                       |
| Company Type      | Single Company                                 |
| Primary Users     | Company Employees & IT Administrator           |
| Development Stack | Next.js + TypeScript + Tailwind CSS + Supabase |
| Database          | PostgreSQL (Supabase)                          |
| Authentication    | Supabase Auth                                  |
| Storage           | Supabase Storage                               |
| Architecture      | Client-Server                                  |
| Version           | 1.0                                            |

---

# 1. Executive Summary

Internal IT Ticketing System adalah aplikasi berbasis web yang dirancang untuk membantu perusahaan dalam mengelola permintaan bantuan (support request) kepada divisi IT secara terstruktur, terdokumentasi, dan mudah dipantau.

Sistem ini menggantikan proses pelaporan melalui media seperti WhatsApp, email, atau komunikasi langsung yang sering kali menyebabkan informasi tersebar, sulit dilacak, dan tidak memiliki riwayat penyelesaian yang jelas.

Dengan adanya sistem ini, setiap laporan akan memiliki identitas unik, status yang jelas, histori aktivitas, serta dokumentasi penyelesaian yang dapat dijadikan referensi di masa mendatang.

Versi pertama aplikasi difokuskan untuk penggunaan pada satu perusahaan dengan satu Administrator IT yang bertanggung jawab mengelola seluruh tiket, pengguna, serta divisi.

---

# 2. Project Background

Pada banyak perusahaan, proses pelaporan masalah IT masih dilakukan secara manual melalui pesan instan, telepon, atau komunikasi langsung.

Metode tersebut memiliki beberapa kelemahan:

* Laporan mudah terlewat.
* Tidak ada nomor tiket sebagai referensi.
* Sulit mengetahui status pengerjaan.
* Tidak ada histori penyelesaian.
* Sulit membuat laporan pekerjaan IT.
* Sulit mengetahui beban kerja divisi IT.
* Sulit melakukan evaluasi terhadap jenis masalah yang paling sering terjadi.

Akibatnya, baik karyawan maupun administrator IT mengalami kesulitan dalam memonitor proses penyelesaian masalah.

Internal IT Ticketing System dikembangkan untuk mengatasi permasalahan tersebut melalui sistem yang terpusat, terdokumentasi, dan mudah digunakan.

---

# 3. Problem Statement

Sebelum implementasi sistem, perusahaan menghadapi beberapa tantangan utama:

### Pencatatan Tidak Terpusat

Laporan tersebar di berbagai media sehingga sulit ditelusuri.

---

### Tidak Ada Tracking

Pelapor tidak mengetahui apakah tiket sedang diproses atau sudah selesai.

---

### Tidak Ada Riwayat

Penyelesaian masalah sebelumnya sulit dijadikan referensi.

---

### Sulit Membuat Laporan

Administrator harus menghitung data secara manual.

---

### Kurangnya Transparansi

Divisi tidak dapat mengetahui perkembangan tiket yang berkaitan dengan divisinya.

---

# 4. Project Goals

Tujuan utama pengembangan sistem adalah:

### Digitalisasi Proses

Mengubah proses pelaporan manual menjadi sistem digital yang terpusat.

---

### Monitoring

Memberikan informasi status tiket secara real-time.

---

### Dokumentasi

Menyimpan seluruh histori perubahan, komentar, progress, dan penyelesaian tiket.

---

### Efisiensi

Mengurangi waktu pencatatan dan pencarian informasi.

---

### Transparansi

Memungkinkan pengguna melihat seluruh tiket yang berasal dari divisinya, sementara Administrator memiliki akses penuh terhadap seluruh sistem.

---

### Analitik

Menyediakan statistik dasar untuk membantu evaluasi performa layanan IT.

---

# 5. Project Scope

Versi 1.0 mencakup fitur-fitur berikut.

## Authentication

* Login menggunakan email dan password.
* Tidak tersedia halaman registrasi.
* Pembuatan akun melalui email invitation oleh Admin.
* First Time Setup Wizard untuk membuat Admin pertama.

---

## Ticket Management

* Membuat tiket.
* Melihat detail tiket.
* Melihat timeline.
* Komentar.
* Progress Notes.
* Resolution Notes.
* Lampiran file.
* Foto opsional.
* Status Pending → On Progress → Done.

---

## Dashboard

### User

* Statistik tiket.
* Riwayat tiket.
* Notifikasi.

### Admin

* Statistik keseluruhan.
* Grafik.
* Aktivitas terbaru.
* Export.

---

## User Management

* Invite User.
* Ban User.
* Aktivasi kembali pengguna.

---

## Division Management

* Tambah divisi.
* Ubah divisi.
* Hapus divisi (dengan pembatasan sesuai business rules).

---

## Notifications

* Status berubah.
* Komentar Admin.
* Progress Note.
* Tiket selesai.

---

## Export

* Excel.
* PDF.

---

## Audit

* Audit Log.
* Ticket Events.
* Riwayat aktivitas.

---

# 6. Out of Scope

Fitur berikut **tidak termasuk** dalam versi 1.0.

* Multi Company.
* Multi Admin.
* Mobile Application.
* Push Notification.
* Live Chat.
* SLA Management.
* Asset Management.
* Inventory Management.
* Public API.
* Offline Mode.
* AI Assistant.
* Approval Workflow.
* Single Sign-On (SSO).
* Multi Language.

Fitur-fitur tersebut akan dipertimbangkan pada versi berikutnya sesuai kebutuhan bisnis.

---

# Architecture Vision

Aplikasi dirancang dengan prinsip:

* Modular.
* Scalable.
* Secure.
* Maintainable.
* Responsive.
* AI-friendly Documentation.

Seluruh dokumentasi disusun agar dapat dipahami baik oleh developer manusia maupun AI coding assistant, sehingga proses pengembangan lebih cepat, konsisten, dan mudah dipelihara.

---

**End of Part 1**

# docs/00-PROJECT_CONTEXT.md

# Internal IT Ticketing System

> **Project Documentation**
> **Version:** 1.0
> **Part:** 2 of 4

---

# 7. Stakeholders

Seluruh pihak yang terlibat dalam penggunaan maupun pengembangan sistem.

| Stakeholder          | Responsibility                                                             |
| -------------------- | -------------------------------------------------------------------------- |
| Company Management   | Menyetujui penggunaan sistem dan menerima laporan hasil implementasi.      |
| IT Administrator     | Mengelola seluruh operasional aplikasi dan menangani seluruh tiket.        |
| Employees            | Membuat tiket, memantau status, dan berkomunikasi dengan Administrator IT. |
| Developer            | Mengembangkan, memelihara, dan meningkatkan aplikasi.                      |
| System Administrator | Mengelola deployment, backup, dan infrastruktur apabila diperlukan.        |

---

# 8. Target Users

Sistem dirancang untuk digunakan oleh satu perusahaan dengan struktur organisasi sederhana.

Target pengguna meliputi:

## IT Administrator

Memiliki akses penuh terhadap seluruh sistem.

Bertanggung jawab untuk:

* Mengelola tiket.
* Mengelola pengguna.
* Mengelola divisi.
* Memantau dashboard.
* Membuat laporan.
* Mengekspor data.
* Menangani konfigurasi aplikasi.

Jumlah pada versi pertama:

**1 Administrator**

---

## Employee (User)

Seluruh karyawan perusahaan.

Dapat:

* Membuat tiket.
* Melihat tiket milik divisinya.
* Memberikan komentar.
* Mengunggah lampiran.
* Melihat notifikasi.
* Melihat perkembangan tiket.

---

# 9. User Roles

Versi pertama hanya memiliki dua role.

---

## Administrator

Administrator merupakan pengelola utama aplikasi.

Hak akses:

* Dashboard penuh.
* Melihat seluruh tiket.
* Membuat tiket.
* Mengubah tiket.
* Menghapus tiket (sesuai kebijakan sistem).
* Mengubah status tiket.
* Menambahkan Progress Notes.
* Menambahkan Resolution Notes.
* Mengelola pengguna.
* Mengelola divisi.
* Mengirim invitation.
* Membanned pengguna.
* Mengekspor data.
* Melihat analytics.
* Mengakses audit log.
* Mengelola pengaturan aplikasi.

---

## User

Hak akses pengguna:

* Login.
* Dashboard pribadi.
* Membuat tiket.
* Melihat seluruh tiket dalam divisinya.
* Memberikan komentar.
* Mengunggah lampiran.
* Melihat timeline.
* Melihat progress.
* Melihat resolution.
* Menerima notifikasi.

User tidak dapat:

* Mengubah status tiket.
* Menghapus tiket.
* Mengelola pengguna.
* Mengelola divisi.
* Mengakses analytics global.
* Melihat audit log.

---

# 10. Company Structure

Versi pertama diasumsikan digunakan oleh satu perusahaan.

Contoh struktur organisasi:

```text
Company

│

├── IT

├── Human Resources

├── Finance

├── Accounting

├── Purchasing

└── Operational
```

Jumlah divisi dapat bertambah sesuai kebutuhan.

---

# 11. Business Process Overview

Berikut alur bisnis utama aplikasi.

## A. User Login

```text
User

↓

Login

↓

Dashboard
```

---

## B. Create Ticket

```text
User

↓

Create Ticket

↓

Pending

↓

Admin menerima notifikasi
```

---

## C. Ticket Processing

```text
Pending

↓

On Progress

↓

Done
```

Selama proses tersebut Admin dapat:

* Menambahkan komentar.
* Menambahkan Progress Note.
* Mengunggah lampiran.
* Mengubah status.

---

## D. Ticket Completion

```text
Done

↓

Resolution Notes

↓

Notification

↓

History tersimpan
```

---

## E. User Management

```text
Admin

↓

Invite User

↓

Email Invitation

↓

User membuat password

↓

Account Active
```

---

# 12. Ticket Workflow

Workflow tiket harus konsisten di seluruh aplikasi.

---

## Step 1

User membuat tiket.

Status:

```text
Pending
```

---

## Step 2

Administrator mulai menangani tiket.

Status:

```text
On Progress
```

Administrator dapat:

* Memberikan komentar.
* Menambahkan Progress Notes.
* Mengunggah lampiran bila diperlukan.

---

## Step 3

Masalah berhasil diselesaikan.

Administrator:

* Menambahkan Resolution Notes.
* Mengubah status menjadi Done.

Status:

```text
Done
```

---

## Workflow Diagram

```text
Create Ticket

↓

Pending

↓

Admin Review

↓

On Progress

↓

Progress Notes

↓

Resolution Notes

↓

Done
```

---

# 13. Ticket Visibility Model

Model akses tiket menggunakan **Division-Based Visibility**.

---

## Administrator

Administrator dapat melihat:

* Seluruh tiket.
* Seluruh divisi.
* Seluruh pengguna.

Tidak ada pembatasan berdasarkan divisi.

---

## User

User hanya dapat melihat tiket yang berasal dari divisinya sendiri.

Contoh:

| User  | Division | Visible Tickets     |
| ----- | -------- | ------------------- |
| Andi  | Finance  | Semua tiket Finance |
| Budi  | HR       | Semua tiket HR      |
| Citra | IT       | Semua tiket IT      |

User tidak dapat mengakses tiket dari divisi lain meskipun mengetahui URL atau ID tiket. Pembatasan ini diterapkan melalui **Row Level Security (RLS)** di tingkat database.

---

# 14. First Time Setup Workflow

Saat aplikasi dijalankan pertama kali:

```text
Application Start

↓

Check System Initialization

↓

Admin Exists?

↓

No

↓

Show First Time Setup Wizard

↓

Create First Admin

↓

Save System Settings

↓

Wizard Disabled Forever
```

Apabila Administrator pertama sudah berhasil dibuat:

* Wizard tidak akan pernah muncul kembali.
* Seluruh akun berikutnya hanya dapat dibuat melalui fitur **Invite User**.

---

# 15. High-Level User Journey

## Employee

```text
Login

↓

Dashboard

↓

Create Ticket

↓

Monitor Progress

↓

Receive Notifications

↓

Ticket Completed
```

---

## Administrator

```text
Login

↓

Dashboard

↓

Review Tickets

↓

Update Status

↓

Add Progress Notes

↓

Complete Ticket

↓

Export Reports
```

---

# Business Principles

Seluruh proses bisnis mengikuti prinsip berikut:

* Seluruh aktivitas terdokumentasi.
* Setiap tiket memiliki nomor unik.
* Seluruh perubahan dapat diaudit.
* Hak akses ditentukan berdasarkan Role dan Division.
* Tidak ada pembuatan akun tanpa persetujuan Administrator.
* Tidak ada perubahan data yang menghilangkan histori penting.

---

**End of Part 2**

# docs/00-PROJECT_CONTEXT.md

# Internal IT Ticketing System

> **Project Documentation**
> **Version:** 1.0
> **Part:** 3 of 4

---

# 16. Functional Overview

Aplikasi menyediakan fitur-fitur utama yang mendukung proses pelaporan, penanganan, dan dokumentasi masalah IT di dalam perusahaan.

---

## Authentication

Fitur autentikasi menggunakan **Supabase Auth**.

Mencakup:

* Login menggunakan email dan password.
* Tidak tersedia halaman registrasi.
* Invite-only account creation.
* First Time Setup Wizard.
* Logout.
* Session Management.

---

## Dashboard

Dashboard menampilkan informasi berbeda berdasarkan role.

### User Dashboard

Menampilkan:

* Statistik Ticket
* Recent Tickets
* Notifications
* Quick Action (Create Ticket)

### Admin Dashboard

Menampilkan:

* Total Ticket
* Pending
* On Progress
* Done
* Recent Activity
* Analytics
* Export Shortcut

---

## Ticket Management

Fitur inti aplikasi.

Meliputi:

* Create Ticket
* Ticket Detail
* Search
* Filter
* Pagination
* Timeline
* Progress Notes
* Resolution Notes
* Comments
* Attachments
* Ticket Events

---

## User Management

Administrator dapat:

* Invite User
* Ban User
* Activate User
* Assign Division
* Manage Role (untuk pengembangan di masa depan)

---

## Division Management

Administrator dapat:

* Add Division
* Edit Division
* Delete Division (sesuai business rules)

---

## Notification System

Sistem akan menghasilkan notifikasi otomatis ketika terjadi aktivitas penting.

Contoh:

* Ticket Created
* Status Updated
* Progress Note Added
* Admin Comment
* Ticket Completed
* Invitation Sent
* Invitation Accepted

---

## Export System

Administrator dapat melakukan export ke:

* Microsoft Excel (.xlsx)
* PDF (.pdf)

Export mengikuti filter yang sedang aktif.

---

## Audit System

Seluruh aktivitas penting dicatat.

Contoh:

* Login
* Logout
* Create Ticket
* Update Ticket
* Status Change
* Export
* Invite User
* Ban User

Audit bersifat immutable.

---

# 17. Non-Functional Requirements

Selain fitur, sistem juga harus memenuhi standar kualitas berikut.

---

## Performance

Target performa:

| Activity      |    Target |
| ------------- | --------: |
| Login         | < 2 detik |
| Dashboard     | < 3 detik |
| Ticket List   | < 2 detik |
| Ticket Detail | < 2 detik |
| Search        | < 1 detik |

---

## Scalability

Target awal:

* 500+ User
* 100.000+ Ticket
* 1.000.000+ Ticket Events

Arsitektur harus memungkinkan peningkatan kapasitas tanpa perubahan besar.

---

## Reliability

Sistem harus:

* Menjaga integritas data.
* Mencegah duplikasi data.
* Memastikan histori tidak hilang.

---

## Maintainability

Kode dan dokumentasi harus:

* Modular.
* Mudah dipelihara.
* Konsisten.
* Mudah dipahami developer baru.

---

## Usability

Fokus utama:

* Mudah dipelajari.
* Navigasi sederhana.
* Tampilan profesional.
* Minim klik untuk menyelesaikan pekerjaan.

---

## Accessibility

Target minimal:

**WCAG 2.1 Level AA**

---

## Availability

Target uptime mengikuti layanan Supabase dan Vercel yang digunakan.

---

# 18. System Architecture Overview

Aplikasi menggunakan arsitektur modern berbasis **Client-Server**.

```text
+-----------------------+
|      Web Browser      |
+-----------+-----------+
            |
            v
+-----------------------+
| Next.js Application   |
| (Frontend + Server)   |
+-----------+-----------+
            |
            v
+-----------------------+
|      Supabase         |
|-----------------------|
| Auth                  |
| PostgreSQL            |
| Storage               |
| RLS                   |
+-----------------------+
```

---

## Architecture Principles

* Separation of Concerns
* Component-Based Architecture
* Server-Side Rendering (SSR) bila diperlukan
* Client Components hanya digunakan jika membutuhkan interaktivitas
* API dan Database tidak diakses tanpa otorisasi

---

# 19. Technology Overview

| Layer           | Technology            |
| --------------- | --------------------- |
| Frontend        | Next.js               |
| Language        | TypeScript            |
| Styling         | Tailwind CSS          |
| UI Components   | shadcn/ui             |
| Forms           | React Hook Form       |
| Validation      | Zod                   |
| Data Fetching   | TanStack Query        |
| Authentication  | Supabase Auth         |
| Database        | PostgreSQL (Supabase) |
| File Storage    | Supabase Storage      |
| Deployment      | Vercel                |
| Package Manager | npm                   |

---

## Technology Selection Principles

Pemilihan teknologi mempertimbangkan:

* Stabilitas
* Dokumentasi
* Komunitas
* Kemudahan maintenance
* Skalabilitas
* Integrasi dengan Supabase

---

# 20. High-Level Database Overview

Database menggunakan PostgreSQL melalui Supabase.

Entity utama:

```text
auth.users
      │
      ▼
profiles
      │
      ├──────────────┐
      ▼              ▼
divisions         tickets
                     │
     ┌───────────────┼──────────────────┐
     ▼               ▼                  ▼
comments      progress_notes     attachments
                     │
                     ▼
                ticket_events

notifications

audit_logs

ticket_resolutions

system_settings
```

Prinsip database:

* UUID sebagai Primary Key.
* Third Normal Form (3NF).
* Foreign Key pada seluruh relasi utama.
* Row Level Security aktif pada seluruh tabel aplikasi.

---

# 21. Security Overview

Keamanan merupakan bagian utama dari desain sistem.

---

## Authentication

Menggunakan Supabase Auth.

---

## Authorization

Menggunakan kombinasi:

* Role-Based Access Control (RBAC)
* Division-Based Access Control
* Row Level Security (RLS)

---

## Data Protection

* Validasi input di client dan server.
* Parameterized Query.
* Signed URL untuk akses lampiran.
* UUID sebagai Primary Key.
* Tidak menyimpan password di database aplikasi.

---

## Auditability

Seluruh aktivitas penting dicatat pada `audit_logs`.

Histori tidak dapat dimodifikasi melalui aplikasi.

---

# 22. UI Philosophy

Desain antarmuka mengikuti prinsip:

* Clean
* Modern
* Professional
* Responsive
* Accessible
* Consistent

---

## Visual Identity

Warna utama:

* White
* Light Blue

Warna pendukung:

* Gray
* Green
* Amber
* Red

---

## User Experience

Target UX:

* Mudah dipelajari pengguna baru.
* Navigasi konsisten.
* Feedback yang jelas untuk setiap aksi.
* Loading, Empty State, dan Error State tersedia di seluruh halaman.

---

## Design System

Menggunakan:

* Tailwind CSS
* shadcn/ui
* Lucide Icons

Dengan satu design system yang konsisten untuk seluruh aplikasi.

---

# Architecture Principles Summary

Seluruh proyek mengikuti prinsip berikut:

* Security First
* Simplicity
* Scalability
* Maintainability
* Performance
* Consistency
* Documentation First

---

**End of Part 3**

# docs/00-PROJECT_CONTEXT.md

# Internal IT Ticketing System

> **Project Documentation**
> **Version:** 1.0
> **Part:** 4 of 4 (Final)

---

# 23. Coding Standards

Seluruh pengembangan aplikasi harus mengikuti standar coding yang konsisten agar kode mudah dibaca, dipelihara, dan dikembangkan.

## General Principles

* Clean Code.
* SOLID Principles (jika relevan).
* DRY (Don't Repeat Yourself).
* KISS (Keep It Simple).
* Separation of Concerns.
* Component Reusability.
* Type Safety menggunakan TypeScript.

---

## Naming Convention

### Files

Gunakan:

```text
kebab-case
```

Contoh:

* ticket-card.tsx
* create-ticket-dialog.tsx
* user-table.tsx

---

### Components

Gunakan:

```text
PascalCase
```

Contoh:

* TicketCard
* DashboardHeader
* NotificationBell

---

### Variables & Functions

Gunakan:

```text
camelCase
```

Contoh:

* fetchTickets()
* createTicket()
* updateStatus()

---

### Database

Gunakan:

```text
snake_case
```

Contoh:

* created_at
* updated_at
* division_id

---

# 24. Development Workflow

Pengembangan proyek mengikuti tahapan berikut.

```text
Planning
    ↓
Documentation
    ↓
Database Design
    ↓
UI / UX Design
    ↓
Folder Structure
    ↓
API Design
    ↓
Development
    ↓
Testing
    ↓
Deployment
    ↓
Maintenance
```

---

## Development Principles

* Dokumentasi diselesaikan sebelum coding.
* Database menjadi sumber kebenaran (Single Source of Truth).
* Implementasi mengikuti dokumentasi.
* Tidak menambahkan fitur tanpa memperbarui dokumentasi.

---

# 25. Documentation Structure

Seluruh dokumentasi proyek berada pada folder:

```text
docs/
├── 00-PROJECT_CONTEXT.md
├── 01-PRD.md
├── 02-DATABASE.md
├── 03-UI_UX.md
├── 04-TASKS.md
├── 05-API.md
├── 06-RULES.md
├── 07-FOLDER_STRUCTURE.md
├── 08-TECH_STACK.md
├── 09-SECURITY.md
├── 10-DEPLOYMENT.md
└── 11-FUTURE_FEATURES.md
```

Setiap dokumen memiliki tanggung jawab yang jelas dan tidak saling tumpang tindih.

---

# 26. Future Scalability

Arsitektur dirancang agar mudah dikembangkan di masa depan tanpa mengubah fondasi sistem.

Fitur yang telah dipertimbangkan:

* Multi Admin.
* SLA Management.
* Asset Management.
* Knowledge Base.
* AI Assistant.
* Email Notification.
* Push Notification.
* Mobile Application.
* Multi Company.
* Single Sign-On (SSO).
* Approval Workflow.
* Dashboard Analytics lanjutan.
* Integrasi dengan sistem perusahaan lainnya.

---

# 27. Assumptions

Asumsi yang digunakan pada versi pertama:

* Sistem digunakan oleh satu perusahaan.
* Hanya terdapat satu Administrator IT.
* Seluruh pengguna memiliki alamat email perusahaan.
* Seluruh pengguna terhubung ke internet saat menggunakan aplikasi.
* Administrator bertanggung jawab atas validitas data master.

---

# 28. Constraints

Batasan pada versi pertama:

* Tidak mendukung multi-company.
* Tidak mendukung multi-admin.
* Tidak memiliki aplikasi mobile.
* Tidak memiliki mode offline.
* Tidak mendukung login menggunakan akun pihak ketiga (OAuth/SSO).
* Tidak memiliki fitur SLA.
* Tidak memiliki sistem inventaris perangkat.

Batasan ini sengaja dipilih untuk menjaga ruang lingkup proyek tetap fokus dan sederhana.

---

# 29. Risks

Beberapa risiko yang perlu diperhatikan selama pengembangan dan operasional.

| Risiko                      | Dampak                  | Mitigasi                              |
| --------------------------- | ----------------------- | ------------------------------------- |
| Pengguna lupa password      | Tidak dapat login       | Gunakan fitur reset password Supabase |
| Upload file berukuran besar | Penyimpanan cepat penuh | Batasi ukuran dan jumlah file         |
| Kesalahan konfigurasi RLS   | Kebocoran data          | Uji seluruh policy sebelum produksi   |
| Pertumbuhan data            | Query melambat          | Gunakan indexing dan pagination       |
| Penghapusan data penting    | Kehilangan histori      | Audit log dan backup rutin            |

---

# 30. Success Metrics

Keberhasilan proyek diukur menggunakan indikator berikut.

## Business Metrics

* Seluruh permintaan IT tercatat melalui sistem.
* Tidak ada pelaporan melalui jalur informal sebagai proses utama.
* Waktu pencarian riwayat tiket berkurang secara signifikan.

---

## Technical Metrics

* Waktu login sesuai target performa.
* Dashboard dimuat dalam waktu yang telah ditentukan.
* Tidak ada kehilangan data.
* Tidak ada duplikasi nomor tiket.
* Seluruh fitur berjalan sesuai PRD.

---

## User Experience Metrics

* Antarmuka mudah dipahami pengguna baru.
* Navigasi konsisten di seluruh aplikasi.
* Pengguna dapat menyelesaikan tugas utama dengan sedikit langkah.

---

# 31. Project Roadmap

## Version 1.0

Fokus pada kebutuhan inti.

* Authentication
* Dashboard
* Ticket Management
* User Management
* Division Management
* Notification
* Export
* Audit Log

---

## Version 1.1

Penyempurnaan pengalaman pengguna.

* Advanced Search
* Saved Filters
* Dashboard Improvement
* Performance Optimization
* UI Enhancement

---

## Version 2.0

Pengembangan fitur lanjutan.

* Multi Admin
* SLA Tracking
* Email Notification
* Knowledge Base
* Asset Management

---

## Version 3.0

Ekspansi sistem.

* Multi Company
* Mobile Application
* AI Assistant
* Predictive Analytics
* Integrasi dengan sistem internal perusahaan

---

# 32. Versioning Strategy

Versioning menggunakan Semantic Versioning.

Format:

```text
MAJOR.MINOR.PATCH
```

Contoh:

| Version | Keterangan                              |
| ------- | --------------------------------------- |
| 1.0.0   | Rilis pertama                           |
| 1.1.0   | Penambahan fitur tanpa breaking changes |
| 1.1.1   | Perbaikan bug                           |
| 2.0.0   | Perubahan besar atau breaking changes   |

---

# 33. Glossary

| Istilah         | Arti                                         |
| --------------- | -------------------------------------------- |
| Ticket          | Permintaan bantuan yang dibuat oleh pengguna |
| Division        | Unit kerja dalam perusahaan                  |
| Progress Note   | Catatan perkembangan pengerjaan tiket        |
| Resolution Note | Catatan penyelesaian tiket                   |
| Ticket Event    | Aktivitas yang terjadi pada tiket            |
| Audit Log       | Riwayat aktivitas penting dalam sistem       |
| RLS             | Row Level Security                           |
| Invitation      | Undangan untuk membuat akun                  |
| Dashboard       | Halaman ringkasan informasi                  |
| Timeline        | Urutan kronologis aktivitas tiket            |

---

# 34. References

Dokumentasi dan referensi yang menjadi dasar pengembangan:

* Dokumentasi resmi Next.js
* Dokumentasi resmi TypeScript
* Dokumentasi resmi Tailwind CSS
* Dokumentasi resmi Supabase
* Dokumentasi PostgreSQL
* Dokumentasi shadcn/ui
* Dokumentasi React Hook Form
* Dokumentasi Zod
* Dokumentasi TanStack Query

Seluruh implementasi harus mengacu pada dokumentasi resmi masing-masing teknologi.

---

# 35. Final Approval

**Project:** Internal IT Ticketing System

**Document:** Project Context

**Version:** 1.0

**Status:** Approved

Dokumen ini merupakan acuan utama (master document) yang menjelaskan visi, ruang lingkup, arsitektur tingkat tinggi, prinsip pengembangan, serta arah evolusi proyek. Seluruh dokumen lain dalam folder `docs/` harus konsisten dan tidak boleh bertentangan dengan dokumen ini.

---

# Revision History

| Version | Date    | Description                           |
| ------- | ------- | ------------------------------------- |
| 1.0     | Initial | Initial project context documentation |

---

# END OF DOCUMENT

