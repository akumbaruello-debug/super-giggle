# docs/01-SYSTEM_ARCHITECTURE.md

# Internal IT Ticketing System

# System Architecture Document

> **Version:** 1.0
> **Status:** Draft
> **Part:** 1 of 6

---

# 1. Document Information

| Item               | Description                                                 |
| ------------------ | ----------------------------------------------------------- |
| Project Name       | Internal IT Ticketing System                                |
| Document Name      | System Architecture Document                                |
| Version            | 1.0                                                         |
| Architecture Style | Modern Web Application Architecture                         |
| Frontend           | Next.js + TypeScript                                        |
| Backend Services   | Next.js Server Layer + Supabase                             |
| Database           | PostgreSQL                                                  |
| Authentication     | Supabase Auth                                               |
| Storage            | Supabase Storage                                            |
| Deployment         | Vercel                                                      |
| Primary Goal       | Secure, scalable, maintainable internal IT support platform |

---

# 2. Architecture Goals

System architecture dibuat untuk memastikan aplikasi memiliki fondasi yang:

* Aman.
* Mudah dikembangkan.
* Mudah dipelihara.
* Performa baik.
* Memiliki struktur yang jelas.
* Siap dikembangkan untuk kebutuhan masa depan.

---

# Primary Architecture Goals

## 2.1 Security First

Keamanan menjadi prioritas utama karena sistem menyimpan:

* Data pengguna.
* Informasi tiket perusahaan.
* Lampiran dokumen.
* Riwayat aktivitas.

Implementasi keamanan dilakukan melalui:

* Supabase Authentication.
* Row Level Security (RLS).
* Role-Based Access Control.
* Division-Based Access Control.
* Input Validation.
* Secure File Upload.

---

## 2.2 Maintainability

Kode harus mudah dipahami developer lain.

Prinsip:

* Modular architecture.
* Separation of concerns.
* Reusable components.
* Clear folder structure.
* Consistent naming convention.

---

## 2.3 Scalability

Walaupun versi pertama hanya digunakan oleh satu perusahaan, arsitektur harus mampu berkembang.

Kemungkinan perkembangan:

* Multi Admin.
* Lebih banyak pengguna.
* Lebih banyak tiket.
* Integrasi sistem lain.
* Mobile application.

---

## 2.4 Performance

Sistem harus memberikan pengalaman cepat.

Strategi:

* Server-side rendering.
* Optimized database query.
* Indexing.
* Pagination.
* Efficient state management.
* Lazy loading.

---

# 3. Architecture Principles

Arsitektur mengikuti prinsip berikut.

---

# 3.1 Separation of Concerns

Setiap bagian sistem memiliki tanggung jawab masing-masing.

Contoh:

```text
UI Layer

↓

Application Logic

↓

Data Layer

↓

Database
```

UI tidak boleh langsung mengatur logic database.

---

# 3.2 Single Source of Truth

Data utama hanya berasal dari satu sumber.

Contoh:

Authentication:

```text
Supabase Auth
```

User Profile:

```text
profiles table
```

Ticket Data:

```text
tickets table
```

---

# 3.3 Type Safety

TypeScript digunakan untuk mengurangi error saat development.

Semua data penting harus memiliki tipe yang jelas.

Contoh:

* User
* Ticket
* Division
* Notification

---

# 3.4 Secure by Default

Default sistem harus aman.

Contoh:

* User tidak memiliki akses lintas divisi.
* File tidak public secara default.
* API membutuhkan autentikasi.
* Database memiliki RLS.

---

# 3.5 Documentation Driven Development

Dokumentasi menjadi sumber referensi sebelum implementasi.

Urutan:

```text
Requirement

↓

Architecture

↓

Database Design

↓

UI Design

↓

Implementation

↓

Testing
```

---

# 4. High Level Architecture

Sistem menggunakan arsitektur:

**Modern Full Stack Web Application**

Diagram:

```text
                         USER

                          |

                          v

                  Web Browser

                          |

                          v

              Next.js Application

          +---------------+---------------+

          |                               |

          v                               v

   React Components              Server Actions/API

          |                               |

          +---------------+---------------+

                          |

                          v

                    Supabase

        +---------------+---------------+

        |               |               |

        v               v               v

   PostgreSQL       Supabase Auth   Storage

        |

        v

   Application Data
```

---

# 5. Architecture Layers

Sistem dibagi menjadi beberapa layer.

---

# 5.1 Presentation Layer

Tanggung jawab:

* Menampilkan UI.
* User interaction.
* Form handling.
* Client-side validation.

Technology:

* React.
* Next.js Components.
* Tailwind CSS.
* shadcn/ui.

---

# 5.2 Application Layer

Tanggung jawab:

* Business logic.
* Data processing.
* Permission checking.
* Workflow handling.

Contoh:

* Create Ticket.
* Update Status.
* Send Notification.
* Generate Export.

---

# 5.3 Data Layer

Tanggung jawab:

* Database communication.
* Query management.
* Data transformation.

Technology:

* Supabase Client.
* PostgreSQL.
* TanStack Query.

---

# 5.4 Infrastructure Layer

Tanggung jawab:

* Authentication.
* Storage.
* Deployment.
* Monitoring.

Technology:

* Supabase.
* Vercel.

---

# 6. Technology Architecture

## Frontend

```text
Next.js

+

TypeScript

+

Tailwind CSS

+

shadcn/ui
```

Digunakan untuk:

* User interface.
* Routing.
* Rendering.
* Component management.

---

## Backend

Backend menggunakan pendekatan hybrid:

```text
Next.js Server Layer

+

Supabase Backend Services
```

Next.js bertanggung jawab untuk:

* Server actions.
* API routes.
* Business logic.

Supabase bertanggung jawab untuk:

* Authentication.
* Database.
* Storage.
* Security policies.

---

## Database

Menggunakan:

```text
PostgreSQL
```

melalui Supabase.

Database bertanggung jawab untuk:

* User data.
* Ticket data.
* History.
* Audit.
* Relationships.

---

## Authentication

Menggunakan:

```text
Supabase Auth
```

Flow:

```text
Email

+

Password

↓

Supabase Authentication

↓

Session

↓

Application Access
```

---

## Storage

Menggunakan:

```text
Supabase Storage
```

Untuk:

* Screenshot.
* Attachment.
* Dokumen pendukung.

Database hanya menyimpan metadata file.

---

# Architecture Summary

```text
Browser

↓

Next.js Application

↓

Application Logic

↓

Supabase Services

↓

PostgreSQL + Storage
```

Arsitektur ini memberikan keseimbangan antara:

* Development speed.
* Security.
* Maintainability.
* Future scalability.

---

**END OF PART 1**

# docs/01-SYSTEM_ARCHITECTURE.md

# Internal IT Ticketing System

# System Architecture Document

> **Version:** 1.0
> **Status:** Draft
> **Part:** 2 of 6

---

# 7. Application Architecture

Aplikasi menggunakan arsitektur modular berbasis fitur (**feature-based architecture**).

Tujuannya agar setiap fitur memiliki struktur sendiri dan mudah dikembangkan.

---

# 7.1 Architecture Model

Struktur konsep:

```text id="l9qg4k"
Application

│

├── Presentation Layer

│       └── UI Components

│

├── Feature Layer

│       ├── Ticket Management

│       ├── User Management

│       ├── Dashboard

│       └── Notification

│

├── Business Logic Layer

│       ├── Validation

│       ├── Permission

│       └── Workflow

│

└── Data Layer

        ├── Supabase Client

        ├── Queries

        └── Database Operations
```

---

# 7.2 Feature-Based Design

Setiap fitur memiliki tanggung jawab sendiri.

Contoh:

## Ticket Feature

Bertanggung jawab untuk:

* Membuat ticket.
* Menampilkan ticket.
* Mengubah status.
* Timeline.
* Attachment.
* Comment.

---

## User Feature

Bertanggung jawab untuk:

* Profile.
* Invitation.
* Ban User.
* Role Management.

---

## Dashboard Feature

Bertanggung jawab untuk:

* Statistics.
* Charts.
* Recent Activity.

---

# 7.3 Component Architecture

Komponen dibagi menjadi tiga kategori.

---

## Shared Components

Komponen yang digunakan seluruh aplikasi.

Contoh:

* Button.
* Modal.
* Input.
* Table.
* Card.
* Loading Skeleton.

---

## Feature Components

Komponen khusus fitur.

Contoh:

Ticket:

* TicketCard.
* TicketTimeline.
* TicketStatusBadge.

Dashboard:

* StatisticCard.
* ActivityChart.

---

## Layout Components

Komponen struktur halaman.

Contoh:

* Sidebar.
* Header.
* DashboardLayout.

---

# 8. Request Flow Architecture

Setiap request mengikuti alur:

```text id="7pt9v7"
User Action

↓

React Component

↓

Validation

↓

Server Action / API

↓

Authorization Check

↓

Database Query

↓

Response

↓

UI Update
```

---

# 8.1 Example: Create Ticket Flow

Ketika User membuat ticket:

```text id="r8jmkk"
User mengisi form

↓

React Hook Form menerima data

↓

Zod melakukan validation

↓

Request dikirim ke server

↓

Server mengecek session

↓

Server mengecek permission

↓

Ticket dibuat di PostgreSQL

↓

Ticket Event dibuat

↓

Notification dibuat

↓

Response dikirim

↓

UI refresh
```

---

# 8.2 Example: Update Ticket Status Flow

Ketika Admin mengubah status:

```text id="n9sz9n"
Admin klik Update Status

↓

Validate Request

↓

Check Admin Role

↓

Update Ticket Status

↓

Create Ticket Event

↓

Create Notification

↓

Save Audit Log

↓

Return Result
```

---

# 9. Authentication Flow

Authentication menggunakan Supabase Auth.

---

# 9.1 Login Flow

Diagram:

```text id="4dd84f"
User

↓

Enter Email + Password

↓

Next.js Login Handler

↓

Supabase Auth

↓

Credential Validation

↓

Create Session

↓

Return Access Token

↓

Application Access
```

---

# 9.2 First Time Setup Flow

Digunakan saat aplikasi pertama kali dijalankan.

```text id="8l9jcl"
Application Start

↓

Check system_settings

↓

app_initialized?

↓

NO

↓

Show Setup Wizard

↓

Create Admin Account

↓

Create Profile

↓

Set app_initialized = true

↓

Redirect Dashboard
```

---

# 9.3 Normal Login Flow

Setelah Admin pertama dibuat:

```text id="qx4h7y"
User Login

↓

Supabase Authentication

↓

Get Session

↓

Fetch Profile

↓

Check Role

↓

Load Dashboard
```

---

# 10. Authorization Flow

Authorization menentukan apa yang boleh dilakukan user.

Menggunakan:

* Role-Based Access Control (RBAC)
* Division-Based Access Control
* Database Row Level Security

---

# 10.1 Role Permission

## Admin

```text id="e0m6x1"
Admin

↓

Full System Access
```

---

## User

```text id="q5rqzx"
User

↓

Limited Access

↓

Own Division Data Only
```

---

# 10.2 Permission Decision Flow

```text id="i2a6f4"
Request

↓

Authenticated?

↓

NO → Reject

↓

YES

↓

Check Role

↓

Check Division Access

↓

Allow / Deny
```

---

# 10.3 Database Security Layer

Walaupun frontend membatasi akses, database tetap memiliki perlindungan.

Contoh:

User mencoba membuka:

```text
/tickets/ABC123
```

Ticket tersebut milik divisi lain.

Flow:

```text id="b4a9z5"
Frontend

↓

Request Ticket

↓

PostgreSQL RLS

↓

Check User Division

↓

Access Denied
```

---

# 11. Session Management

Session dikelola oleh Supabase Auth.

---

## Session Storage

Browser menyimpan:

* Access Token.
* Refresh Token.

---

## Session Lifecycle

```text id="5os7c7"
Login

↓

Create Session

↓

Access Application

↓

Token Refresh

↓

Logout

↓

Destroy Session
```

---

# 11.1 Logout Flow

```text id="2q1z9h"
User Click Logout

↓

Call Supabase Sign Out

↓

Remove Session

↓

Clear Application State

↓

Redirect Login
```

---

# 11.2 Session Protection

Protected route harus melakukan:

* Check authentication.
* Validate session.
* Load user profile.
* Validate permission.

---

# Architecture Rules

Untuk menjaga konsistensi:

* UI tidak boleh langsung mengakses database tanpa layer yang sesuai.
* Permission tidak boleh hanya bergantung pada frontend.
* Semua operasi penting harus membuat event/audit record.
* Semua perubahan data harus melewati validation.
* Semua akses data sensitif harus melalui authorization.

---

**END OF PART 2**

# docs/01-SYSTEM_ARCHITECTURE.md

# Internal IT Ticketing System

# System Architecture Document

> **Version:** 1.0
> **Status:** Draft
> **Part:** 3 of 6

---

# 12. Frontend Architecture

Frontend menggunakan pendekatan **Component-Based Architecture** dengan Next.js sebagai framework utama.

Tujuan:

* Membuat UI modular.
* Mempermudah maintenance.
* Mengurangi duplikasi kode.
* Memisahkan tampilan dan logic.

---

# 12.1 Rendering Strategy

Aplikasi menggunakan kombinasi:

* Server Components.
* Client Components.

---

## Server Components

Digunakan sebagai default.

Cocok untuk:

* Fetching data awal.
* Halaman dashboard.
* Ticket list.
* Detail ticket.

Keuntungan:

* Performa lebih baik.
* Bundle JavaScript lebih kecil.
* Loading lebih cepat.

---

## Client Components

Digunakan hanya ketika membutuhkan interaksi browser.

Contoh:

* Form.
* Modal.
* Dropdown.
* Filter.
* Search.
* Animation.
* Interactive chart.

---

# 12.2 Component Hierarchy

Struktur konsep:

```text id="8d6g3a"
Application Layout

│

├── Global Components

│       ├── Header

│       ├── Sidebar

│       ├── Notification Bell

│       └── Theme Components

│

├── Page Components

│       ├── Dashboard

│       ├── Tickets

│       ├── Users

│       └── Settings

│

└── Feature Components

        ├── TicketCard

        ├── TicketTimeline

        ├── TicketForm

        └── TicketTable
```

---

# 12.3 UI Component Strategy

Menggunakan:

* shadcn/ui.
* Tailwind CSS.
* Lucide Icons.

---

Komponen dasar:

* Button.
* Input.
* Select.
* Dialog.
* Dropdown.
* Card.
* Table.
* Badge.
* Toast.

---

Komponen bisnis:

* TicketStatusBadge.
* TicketTimeline.
* UserAvatar.
* DivisionSelector.
* NotificationItem.

---

# 13. Backend Architecture

Backend menggunakan pendekatan hybrid:

```text id="kg9k0f"
Next.js Server Layer

+

Supabase Backend Services
```

---

# 13.1 Next.js Server Layer

Bertanggung jawab untuk:

* Server Actions.
* API Routes.
* Business Logic.
* Validation.
* Authorization.

---

Contoh tanggung jawab:

Create Ticket:

```text id="fj5n1v"
Receive Data

↓

Validate

↓

Check Permission

↓

Insert Database

↓

Create Event

↓

Return Result
```

---

# 13.2 Supabase Service Layer

Supabase bertanggung jawab untuk:

## Authentication

* Login.
* Session.
* User Identity.

---

## Database

* PostgreSQL.
* Relationship.
* Query.
* Transaction.

---

## Storage

* File Upload.
* File Access.
* Attachment Management.

---

# 13.3 Business Logic Separation

Business logic tidak boleh berada di UI.

Contoh buruk:

```text id="5k5j8z"
Button Click

↓

Direct Database Insert
```

---

Contoh yang benar:

```text id="u1lq4p"
Button Click

↓

Action Function

↓

Validation

↓

Permission

↓

Database Operation
```

---

# 14. State Management Architecture

Aplikasi memiliki beberapa jenis state.

---

# 14.1 Server State

Data yang berasal dari server.

Contoh:

* Tickets.
* Users.
* Notifications.
* Dashboard Statistics.

Tool:

```text id="q5w3q4"
TanStack Query
```

---

Fungsi:

* Fetching.
* Caching.
* Refetching.
* Synchronization.

---

# 14.2 Client State

State lokal UI.

Contoh:

* Sidebar open/close.
* Modal state.
* Selected filter.
* Form state.

Tool:

```text id="8s0g7r"
React State

+

Context
```

---

# 14.3 Form State

Menggunakan:

```text id="9drd1a"
React Hook Form
```

Untuk:

* Ticket Form.
* Invite User Form.
* Settings Form.

---

# 14.4 Validation Layer

Menggunakan:

```text id="hx4h9r"
Zod
```

Validation dilakukan pada:

* Client.
* Server.

---

# 15. Caching Strategy

Caching digunakan untuk meningkatkan performa.

---

# 15.1 Static Data Cache

Data yang jarang berubah:

Contoh:

* Ticket Categories.
* System Configuration.

Dapat menggunakan:

* Server Cache.
* React Cache.

---

# 15.2 Dynamic Data

Data yang sering berubah:

Contoh:

* Ticket Status.
* Notifications.
* Dashboard Statistic.

Menggunakan:

* TanStack Query.
* Revalidation.

---

# 15.3 Cache Invalidation

Ketika terjadi perubahan:

Contoh:

Admin update status ticket.

Flow:

```text id="45x1hb"
Update Ticket

↓

Database Updated

↓

Invalidate Ticket Query

↓

Fetch Latest Data

↓

Update UI
```

---

# 16. Folder Responsibilities

Struktur folder akan mengikuti prinsip separation of responsibility.

Konsep:

```text id="v8a5k0"
src/

├── app/

│   ├── routes

│   └── layouts


├── components/

│   ├── ui

│   └── shared


├── features/

│   ├── tickets

│   ├── users

│   └── dashboard


├── lib/

│   ├── supabase

│   ├── utils

│   └── validation


├── hooks/

├── types/

└── services/
```

---

# Folder Responsibility Explanation

## app/

Berisi:

* Routing.
* Layout.
* Page entry.

---

## components/

Berisi:

* Komponen reusable.

---

## features/

Berisi:

* Logic berdasarkan fitur.

Contoh:

```text id="cx8xw5"
features/tickets/

├── components

├── actions

├── queries

├── schemas

└── types
```

---

## services/

Berisi:

* External service communication.

Contoh:

* Supabase calls.
* Export service.
* Email service.

---

## lib/

Berisi:

* Configuration.
* Utility.
* Helpers.

---

## types/

Berisi:

* TypeScript interfaces.
* Shared types.

---

# Architecture Rules

Frontend:

* Jangan menaruh business logic kompleks di component.
* Jangan melakukan query database langsung dari UI.
* Gunakan reusable component.
* Gunakan TypeScript strict mode.

Backend:

* Semua input harus divalidasi.
* Semua permission harus diperiksa.
* Semua operasi penting harus tercatat.

---

**END OF PART 3**

# docs/01-SYSTEM_ARCHITECTURE.md

# Internal IT Ticketing System

# System Architecture Document

> **Version:** 1.0
> **Status:** Draft
> **Part:** 4 of 6

---

# 17. Database Architecture

Database menggunakan PostgreSQL melalui Supabase.

Database dirancang mengikuti prinsip:

* Relational Database Design.
* Third Normal Form (3NF).
* Strong Data Integrity.
* Secure Access Control.

---

# 17.1 Database Architecture Overview

```text id="7v1x2m"
                 Supabase PostgreSQL

                         |

        +----------------+----------------+

        |                |                |

        v                v                v

    Identity        Application        Audit

    Data            Data               Data


        |                |                |

    profiles        tickets          audit_logs

    users           comments         events

                    attachments
```

---

# 17.2 Core Entity Architecture

Entity utama sistem:

```text id="q7i5wv"
Authentication

       |

       v

Profiles

       |

       +----------------+

       |                |

       v                v

 Divisions          Tickets

                      |

       +--------------+--------------+

       |              |              |

       v              v              v

 Comments     Attachments      Ticket Events

                      |

                      v

              Ticket Resolution
```

---

# 17.3 Authentication Data Separation

Sistem memisahkan:

## Supabase Auth

Menyimpan:

* Email.
* Password hash.
* Session.
* Authentication metadata.

---

## Profiles Table

Menyimpan:

* Nama.
* Role.
* Division.
* Status akun.
* Informasi aplikasi.

---

Alasan:

* Mengikuti best practice Supabase.
* Tidak mencampurkan authentication dengan business data.
* Lebih aman dan mudah dikembangkan.

---

# 17.4 Database Access Pattern

Semua akses database mengikuti pola:

```text id="4t9bmy"
Application Request

↓

Authorization Check

↓

Supabase Client

↓

PostgreSQL

↓

Return Data
```

---

# 17.5 Row Level Security Architecture

RLS menjadi lapisan keamanan database.

---

## User Access

User hanya dapat:

Membaca:

* Ticket divisinya.
* Comment ticket divisinya.
* Attachment ticket divisinya.
* Notification miliknya.

---

Tidak dapat:

* Ticket divisi lain.
* Data user lain.
* Audit log.

---

## Admin Access

Admin dapat:

* Semua ticket.
* Semua user.
* Semua division.
* Semua laporan.

---

# 18. Storage Architecture

Supabase Storage digunakan untuk menyimpan file.

Contoh:

* Screenshot masalah.
* Dokumen.
* Foto perangkat.
* Attachment ticket.

---

# 18.1 Storage Structure

```text id="3q1n6g"
ticket-attachments/

       |

       +-- ticket-id/

                |

                +-- file-uuid.png

                +-- file-uuid.pdf
```

---

# 18.2 Storage Rules

File:

* Tidak public.
* Menggunakan signed URL.
* Memiliki permission berdasarkan ticket access.

---

# 18.3 Upload Flow

```text id="08w3j5"
User Select File

↓

Client Validation

↓

Upload to Storage

↓

Receive Storage Path

↓

Save Metadata

↓

Attach to Ticket
```

---

# 18.4 File Validation

Validasi:

## File Size

Contoh:

Maximum:

10 MB / file

---

## File Type

Allowed:

* PNG
* JPG
* JPEG
* PDF
* DOCX

---

## File Quantity

Maximum:

5 file per ticket

---

# 19. Notification Architecture

Notification digunakan untuk memberikan informasi kepada user.

---

# 19.1 Notification Flow

```text id="d9pn3y"
System Event

↓

Notification Service

↓

Create Notification Record

↓

User Opens Application

↓

Display Notification
```

---

# 19.2 Notification Trigger

Notification dibuat ketika:

## Ticket

* Ticket dibuat.
* Status berubah.
* Ticket selesai.

---

## Communication

* Admin memberikan komentar.
* Progress Note ditambahkan.

---

## User Management

* Invitation dikirim.
* Account activated.

---

# 19.3 Notification Data Model

Notification menyimpan:

* Receiver.
* Type.
* Title.
* Message.
* Related Ticket.
* Read Status.
* Timestamp.

---

# 19.4 Future Notification Extension

Arsitektur disiapkan untuk:

* Email Notification.
* Push Notification.
* WhatsApp Notification.
* Slack Integration.

---

# 20. Ticket Processing Architecture

Ticket adalah core workflow aplikasi.

---

# 20.1 Ticket Lifecycle

```text id="1w1t4q"
Created

↓

Pending

↓

On Progress

↓

Done

↓

Archived (Future)
```

---

# 20.2 Ticket Creation Flow

```text id="6ntj0h"
User Create Ticket

↓

Validate Input

↓

Check User Division

↓

Create Ticket

↓

Generate Ticket Number

↓

Create Ticket Event

↓

Notify Admin

↓

Return Ticket
```

---

# 20.3 Ticket Update Flow

```text id="x5qz5u"
Admin Update Ticket

↓

Validate Permission

↓

Update Data

↓

Create Ticket Event

↓

Create Notification

↓

Create Audit Log

↓

Refresh UI
```

---

# 20.4 Ticket Completion Flow

```text id="b5p9z7"
Admin Finish Work

↓

Add Resolution Notes

↓

Change Status = Done

↓

Create Event

↓

Notify User

↓

Store History
```

---

# 21. Background Jobs (Future Ready)

Versi pertama belum membutuhkan banyak background process.

Namun arsitektur siap untuk:

* Scheduled Reports.
* Automatic Reminder.
* Email Queue.
* Ticket SLA Monitoring.
* Cleanup Temporary Files.

---

Contoh:

```text id="spq4j4"
Scheduler

↓

Background Worker

↓

Process Task

↓

Update Database
```

---

# Architecture Decision

Keputusan penting:

| Decision                       | Reason                                |
| ------------------------------ | ------------------------------------- |
| PostgreSQL relational database | Data ticket memiliki banyak relasi    |
| Supabase Storage               | Terintegrasi dengan auth dan database |
| Event-based ticket timeline    | Memudahkan tracking aktivitas         |
| RLS security                   | Perlindungan data di level database   |
| Notification table             | Fleksibel untuk berbagai channel      |

---

**END OF PART 4**

# docs/01-SYSTEM_ARCHITECTURE.md

# Internal IT Ticketing System

# System Architecture Document

> **Version:** 1.0
> **Status:** Draft
> **Part:** 5 of 6

---

# 22. Error Handling Strategy

Sistem harus memiliki mekanisme penanganan error yang konsisten agar:

* User mendapatkan feedback yang jelas.
* Developer mudah melakukan debugging.
* Data tetap aman ketika terjadi kegagalan.

---

# 22.1 Error Classification

Error dibagi menjadi beberapa kategori.

---

## Validation Error

Terjadi ketika input user tidak sesuai aturan.

Contoh:

* Email tidak valid.
* Judul ticket kosong.
* File terlalu besar.

Handling:

```text id="4qz0pb"
User Input

↓

Validation

↓

Display Error Message
```

---

## Authentication Error

Terjadi ketika:

* Password salah.
* Session expired.
* User tidak login.

Response:

* Redirect ke login.
* Tampilkan pesan yang sesuai.

---

## Authorization Error

Terjadi ketika user mencoba melakukan sesuatu yang tidak memiliki izin.

Contoh:

User mencoba membuka ticket divisi lain.

Response:

```text id="yzv8j3"
Access Denied
```

---

## Database Error

Terjadi ketika:

* Query gagal.
* Constraint violation.
* Connection problem.

Handling:

* Log error.
* Tampilkan pesan umum ke user.
* Jangan bocorkan detail database.

---

## System Error

Terjadi karena:

* Server error.
* Third-party failure.
* Infrastructure issue.

Handling:

* Create error log.
* Notify administrator jika diperlukan.

---

# 22.2 Error Response Principle

User tidak boleh menerima informasi sensitif.

Contoh buruk:

```text id="1a2c5e"
PostgreSQL Error:
relation "users_secret_data" does not exist
```

---

Contoh benar:

```text id="g1l8r5"
Something went wrong.
Please try again later.
```

---

# 22.3 Error UI Components

Semua halaman harus memiliki:

## Loading State

Saat data sedang dimuat.

---

## Empty State

Saat data kosong.

Contoh:

"Tidak ada ticket ditemukan."

---

## Error State

Saat terjadi masalah.

Contoh:

"Gagal mengambil data ticket."

---

## Success Feedback

Setelah aksi berhasil.

Contoh:

"Ticket berhasil dibuat."

---

# 23. Logging Strategy

Logging digunakan untuk:

* Monitoring.
* Debugging.
* Audit.
* Analisis masalah.

---

# 23.1 Application Logs

Mencatat:

* Server error.
* Failed request.
* Integration error.

---

# 23.2 Audit Logs

Berbeda dengan application logs.

Audit log mencatat aktivitas bisnis.

Contoh:

```text id="3x1m0s"
Admin

↓

Changed Ticket Status

↓

Pending → Done

↓

Timestamp Recorded
```

---

# 23.3 Audit Log Requirements

Audit log harus menyimpan:

* Actor.
* Action.
* Entity.
* Entity ID.
* Old Value.
* New Value.
* Timestamp.
* IP/User Agent (Future).

---

# 23.4 Logging Rules

Tidak boleh mencatat:

* Password.
* Access Token.
* Sensitive File Content.

---

# 24. Security Architecture

Security menggunakan pendekatan multi-layer.

---

# 24.1 Security Layers

```text id="x8d3pk"
Layer 1

Authentication

        ↓

Layer 2

Application Authorization

        ↓

Layer 3

Database RLS

        ↓

Layer 4

Storage Permission

        ↓

Layer 5

Audit Logging
```

---

# 24.2 Authentication Security

Menggunakan Supabase Auth.

Protection:

* Password hashing.
* Session management.
* Token expiration.
* Secure cookies.

---

# 24.3 Authorization Security

Sistem menggunakan:

## Role-Based Access Control

Contoh:

```text id="9z3q4v"
Admin

↓

All Access


User

↓

Limited Access
```

---

## Division-Based Access Control

Contoh:

```text id="3j5k6p"
Finance User

↓

Finance Tickets Only
```

---

# 24.4 Database Security

Menggunakan:

## Row Level Security

Setiap query database harus melewati policy.

---

Contoh:

```text id="1q0z8j"
SELECT tickets

WHERE

user.division_id = ticket.division_id
```

---

# 24.5 Storage Security

Attachment:

* Tidak public.
* Menggunakan permission check.
* Menggunakan signed URL.
* Validasi file upload.

---

# 25. Performance Strategy

Performance menjadi perhatian sejak awal desain.

---

# 25.1 Frontend Optimization

Menggunakan:

* Server Components.
* Code splitting.
* Lazy loading.
* Optimized images.
* Component reuse.

---

# 25.2 Database Optimization

Strategi:

* Indexing.
* Pagination.
* Efficient query.
* Avoid unnecessary joins.

---

Contoh:

Ticket list tidak mengambil seluruh data sekaligus.

Buruk:

```text id="c5k1n9"
Load 100.000 Tickets
```

---

Benar:

```text id="2z3h4a"
Load 20 Tickets

↓

Next Page
```

---

# 25.3 Query Optimization

Menggunakan:

* TanStack Query caching.
* Database indexing.
* Select only required columns.

---

# 26. Scalability Strategy

Arsitektur dibuat agar dapat berkembang.

---

# 26.1 Horizontal Scaling

Jika user bertambah:

```text id="5v6b8p"
More Users

↓

More Application Instances

↓

Same Database
```

---

# 26.2 Database Scaling

Persiapan:

* Proper indexing.
* Query optimization.
* Database monitoring.

---

# 26.3 Feature Scaling

Struktur feature-based memungkinkan:

* Penambahan modul baru.
* Tidak mengganggu fitur lama.

Contoh:

```text id="8p4n2k"
features/

├── tickets

├── users

├── dashboard

├── assets (Future)

└── knowledge-base (Future)
```

---

# 27. Deployment Architecture

Deployment menggunakan:

* Vercel untuk aplikasi.
* Supabase untuk backend services.

---

# 27.1 Deployment Diagram

```text id="n4h8p2"
              User

               |

               v

          Internet

               |

               v

          Vercel

               |

               v

        Next.js Application

               |

               v

          Supabase

     +---------+---------+

     |         |         |

 PostgreSQL  Auth   Storage
```

---

# 27.2 Environment Separation

Terdapat tiga environment:

## Development

Untuk coding dan testing.

---

## Staging

Untuk testing sebelum production.

---

## Production

Untuk pengguna sebenarnya.

---

# 27.3 Environment Variables

Data sensitif harus disimpan melalui environment variable.

Contoh:

* Supabase URL.
* Supabase Key.
* API Secret.

Tidak boleh disimpan langsung di source code.

---

**END OF PART 5**

# docs/01-SYSTEM_ARCHITECTURE.md

# Internal IT Ticketing System

# System Architecture Document

> **Version:** 1.0
> **Status:** Draft
> **Part:** 6 of 6 (Final)

---

# 28. Infrastructure Overview

Infrastructure menjelaskan komponen teknologi yang menjalankan aplikasi.

---

# 28.1 Infrastructure Components

```text id="p8x7c2"
                    Users

                      |

                      v

              Web Browser

                      |

                      v

                 Vercel

                      |

        +-------------+-------------+

        |                           |

        v                           v

 Next.js Runtime             Static Assets


                      |

                      v

                 Supabase

        +-------------+-------------+

        |             |             |

        v             v             v

 PostgreSQL       Auth        Storage
```

---

# 28.2 Infrastructure Responsibility

| Component        | Responsibility              |
| ---------------- | --------------------------- |
| Vercel           | Hosting Next.js Application |
| Next.js          | Application Runtime         |
| Supabase Auth    | Authentication              |
| PostgreSQL       | Application Database        |
| Supabase Storage | File Storage                |
| Browser          | Client Interface            |

---

# 29. Component Diagram

Component diagram menjelaskan hubungan antar modul aplikasi.

```text id="k7m4z8"
                    Application

                         |

        +----------------+----------------+

        |                                 |

        v                                 v

 Presentation Layer              Application Layer


        |                                 |

        v                                 v


 UI Components                  Business Services


        |                                 |

        +----------------+----------------+

                         |

                         v

                  Data Access Layer


                         |

                         v


                    Supabase


        +----------------+----------------+

        |                |                |

        v                v                v

    PostgreSQL        Auth           Storage
```

---

# 29.1 Main Components

## Authentication Module

Responsibility:

* Login.
* Session.
* User identity.

---

## Ticket Module

Responsibility:

* Ticket lifecycle.
* Status management.
* Timeline.
* Attachment.

---

## User Module

Responsibility:

* Invitation.
* Profile.
* Account status.

---

## Division Module

Responsibility:

* Organization structure.
* Division access.

---

## Notification Module

Responsibility:

* User notification.
* Activity updates.

---

## Reporting Module

Responsibility:

* Analytics.
* Export.

---

# 30. Sequence Diagrams

---

# 30.1 User Create Ticket Sequence

```text id="f9r3z1"
User

 |

 | Create Ticket

 v

Ticket Form

 |

 | Validate Data

 v

Server Layer

 |

 | Check Session

 v

Supabase Auth

 |

 | Permission Check

 v

Database

 |

 | Insert Ticket

 v

Ticket Created

 |

 | Create Event

 v

Notification

 |

 | Return Response

 v

User Dashboard
```

---

# 30.2 Admin Update Ticket Sequence

```text id="a6m2k9"
Admin

 |

 | Change Status

 v

Ticket Component

 |

 | Submit Request

 v

Server Action

 |

 | Verify Admin Role

 v

Authorization Layer

 |

 | Update Database

 v

PostgreSQL

 |

 +----------------+

 |                |

 v                v

Ticket Event   Audit Log


 |

 v

Notification


 |

 v

User Receives Update
```

---

# 30.3 User Login Sequence

```text id="r7p4x3"
User

 |

 | Email Password

 v

Next.js

 |

 | Authenticate

 v

Supabase Auth

 |

 | Success

 v

Session Created

 |

 | Load Profile

 v

Dashboard
```

---

# 31. Architecture Decision Records (ADR)

ADR digunakan untuk mendokumentasikan keputusan teknis penting.

---

# ADR-001: Use Next.js as Main Framework

## Decision

Menggunakan Next.js sebagai framework utama.

## Reason

* Full-stack capability.
* Server rendering.
* Production ready.
* Large ecosystem.

---

# ADR-002: Use Supabase Instead of Custom Backend

## Decision

Menggunakan Supabase sebagai backend platform.

## Reason

* Authentication sudah tersedia.
* PostgreSQL native.
* Storage terintegrasi.
* Development lebih cepat.

---

# ADR-003: Use PostgreSQL Database

## Decision

Menggunakan relational database.

## Reason

Ticket system memiliki hubungan data yang kompleks:

* User.
* Division.
* Ticket.
* Comment.
* History.

---

# ADR-004: Invitation Only Registration

## Decision

Tidak menyediakan public registration.

## Reason

Karena aplikasi bersifat internal perusahaan.

Keuntungan:

* Mengurangi akun palsu.
* Kontrol penuh administrator.
* Keamanan lebih baik.

---

# ADR-005: Use Row Level Security

## Decision

Menggunakan database-level security.

## Reason

Frontend tidak boleh menjadi satu-satunya lapisan keamanan.

---

# ADR-006: Event-Based Ticket History

## Decision

Menggunakan ticket events sebagai histori.

## Reason

Memberikan:

* Timeline lengkap.
* Auditability.
* Tracking perubahan.

---

# 32. Design Patterns

Pola desain yang digunakan:

---

# Component Pattern

Digunakan pada React Component.

Tujuan:

* Reusable UI.
* Maintainable code.

---

# Repository Pattern

Digunakan untuk pemisahan akses data.

Konsep:

```text id="j2k5x9"
Component

↓

Service

↓

Repository

↓

Database
```

---

# Service Pattern

Business logic dipisahkan dari UI.

Contoh:

* TicketService.
* NotificationService.

---

# Factory Pattern (Future)

Dapat digunakan untuk:

* Export generator.
* Notification provider.

---

# Observer Pattern (Future)

Dapat digunakan untuk:

* Real-time notification.
* Ticket updates.

---

# 33. Coding Principles

Developer harus mengikuti prinsip:

---

## Clean Code

Kode harus:

* Mudah dibaca.
* Memiliki nama jelas.
* Tidak berulang.

---

## Type Safety

Gunakan TypeScript untuk mencegah error.

---

## Reusability

Komponen dan logic yang sama harus digunakan ulang.

---

## Simplicity

Jangan membuat kompleksitas yang belum dibutuhkan.

---

## Security First

Semua fitur baru harus mempertimbangkan:

* Authentication.
* Authorization.
* Data privacy.

---

# 34. Future Architecture

Arsitektur dipersiapkan untuk pengembangan berikutnya.

---

# Multi Admin Architecture

Future:

```text id="9h3z1k"
Admin

+

Admin Manager

+

Support Agent
```

---

# AI Assistant Integration

Future:

```text id="x4m8v2"
Ticket Data

↓

AI Analysis

↓

Suggestion

↓

Resolution Recommendation
```

---

# Mobile Application

Future:

```text id="c8v5m1"
Mobile App

↓

API Layer

↓

Same Backend
```

---

# External Integration

Future:

* Email.
* Slack.
* WhatsApp.
* HR System.
* Asset System.

---

# 35. Final Architecture Summary

Internal IT Ticketing System menggunakan arsitektur modern berbasis:

```text id="w5t8q2"
Next.js

+

TypeScript

+

Tailwind CSS

+

Supabase

+

PostgreSQL

+

Storage

+

Authentication

+

Security Policies
```

Arsitektur ini memberikan:

## Security

Melalui:

* Supabase Auth.
* RLS.
* Permission Control.
* Audit Log.

---

## Maintainability

Melalui:

* Modular structure.
* Clear separation.
* Documentation.

---

## Scalability

Melalui:

* Feature-based architecture.
* Relational database.
* Service separation.

---

## Developer Experience

Melalui:

* TypeScript.
* Clear conventions.
* AI-friendly documentation.

---

# Revision History

| Version | Date    | Description                        |
| ------- | ------- | ---------------------------------- |
| 1.0     | Initial | Initial Architecture Documentation |

---

# END OF DOCUMENT





