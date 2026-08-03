# docs/03-DATABASE.md

# Internal IT Ticketing System

# Database Design Document

> **Version:** 1.0
> **Status:** Draft
> **Database:** PostgreSQL (Supabase)
> **Part:** 1 of 6

---

# 1. Document Information

| Item              | Description                   |
| ----------------- | ----------------------------- |
| Project Name      | Internal IT Ticketing System  |
| Document Name     | Database Design Specification |
| Version           | 1.0                           |
| Database Engine   | PostgreSQL                    |
| Database Provider | Supabase                      |
| Authentication    | Supabase Auth                 |
| Storage           | Supabase Storage              |
| Design Pattern    | Relational Database           |
| Security Model    | Row Level Security            |

---

# 2. Database Goals

Database dirancang untuk menyediakan fondasi data yang:

* Aman.
* Konsisten.
* Mudah dikembangkan.
* Memiliki hubungan data yang jelas.
* Mendukung audit dan tracking.
* Siap untuk scale.

---

# 2.1 Primary Goals

## Data Integrity

Memastikan data selalu valid.

Contoh:

* Ticket harus memiliki creator.
* User harus memiliki division.
* Status ticket harus valid.

---

## Security

Database harus membatasi akses berdasarkan:

* Role.
* Division.
* Ownership.

---

## Traceability

Semua perubahan penting harus dapat dilacak.

Contoh:

```text id="x4p7m2"
Admin

↓

Changed Status

↓

Ticket Event Created

↓

Audit Recorded
```

---

## Scalability

Database harus mampu menangani:

* Bertambahnya user.
* Bertambahnya ticket.
* Bertambahnya attachment.
* Bertambahnya aktivitas.

---

# 3. Database Principles

Database mengikuti prinsip berikut.

---

# 3.1 Relational Design

Menggunakan PostgreSQL karena data memiliki banyak hubungan.

Contoh:

```text id="p8m2v5"
User

 |

 |

Division

 |

 |

Ticket

 |

 |

Comment
```

---

# 3.2 Normalization

Database mengikuti konsep normalisasi.

Tujuan:

* Mengurangi duplikasi data.
* Menjaga konsistensi.
* Mempermudah maintenance.

---

Contoh:

Tidak menyimpan:

```text id="z6n4q1"
Ticket

creator_name

creator_email

creator_division
```

langsung.

Tetapi:

```text id="m5k8x2"
Ticket

creator_id

        |

        v

Profiles
```

---

# 3.3 Single Source of Truth

Setiap data memiliki sumber utama.

Contoh:

User authentication:

```text id="c7v3m9"
Supabase Auth
```

User information:

```text id="h2p5x8"
profiles table
```

Ticket:

```text id="q4n7m1"
tickets table
```

---

# 3.4 Auditability

Data penting harus memiliki history.

Contoh:

Ticket status berubah:

```text id="v9k3p6"
Pending

↓

On Progress

↓

Done
```

Semua perubahan disimpan.

---

# 4. Database Architecture Overview

Database menggunakan PostgreSQL dengan struktur:

```text id="r6m8x3"
                 PostgreSQL


                      |

       +--------------+--------------+

       |              |              |

       v              v              v


   Identity      Application       Audit


       |              |              |


    profiles       tickets       audit_logs


                      |

        +-------------+-------------+

        |             |             |

        v             v             v


    comments    attachments   notifications
```

---

# 5. Core Entity Overview

Entity utama sistem:

```text id="w8q2m5"

                  profiles

                     |

                     |

                  divisions

                     |

                     |

                  tickets

          +----------+----------+

          |          |          |

          v          v          v

     comments   attachments   events

                     |

                     |

              notifications

                     |

                     |

               audit_logs

```

---

# 6. Core Database Entities

Database utama terdiri dari:

---

# 6.1 Profiles

Menyimpan informasi user aplikasi.

Fungsi:

* Nama user.
* Role.
* Division.
* Account status.

---

# 6.2 Divisions

Menyimpan struktur divisi perusahaan.

Contoh:

* IT.
* Finance.
* HR.
* Marketing.

---

# 6.3 Tickets

Core entity sistem.

Menyimpan:

* Problem report.
* Status.
* Creator.
* Resolution.

---

# 6.4 Ticket Events

Menyimpan timeline ticket.

Contoh:

* Created.
* Status changed.
* Comment added.
* Completed.

---

# 6.5 Comments

Menyimpan komunikasi antara user dan admin.

---

# 6.6 Attachments

Menyimpan metadata file.

File fisik berada di:

```text id="n4x7p2"
Supabase Storage
```

---

# 6.7 Notifications

Menyimpan notifikasi user.

Contoh:

* Status updated.
* Ticket completed.

---

# 6.8 Audit Logs

Menyimpan aktivitas sistem.

Contoh:

* Admin ban user.
* Admin delete ticket.
* Division changed.

---

# 7. Database Relationship Overview

Hubungan utama:

```text id="s3v8m1"

Division

   |

   | 1:N

   |

Profiles

   |

   | 1:N

   |

Tickets

   |

   +-------------+

   |             |

   v             v

Comments     Attachments


Tickets

   |

   | 1:N

   |

Ticket Events


Profiles

   |

   | 1:N

   |

Notifications
```

---

# 8. Design Decision Summary

| Decision                    | Reason                                    |
| --------------------------- | ----------------------------------------- |
| PostgreSQL                  | Relational data cocok untuk ticket system |
| Supabase Auth               | Authentication terintegrasi               |
| Separate Profiles table     | Memisahkan auth dan business data         |
| Event-based history         | Tracking lengkap                          |
| Storage metadata separation | Database tetap ringan                     |
| RLS security                | Protection level database                 |

---

# END OF PART 1

# docs/03-DATABASE.md

# Internal IT Ticketing System

# Database Design Document

> **Version:** 1.0
> **Status:** Draft
> **Database:** PostgreSQL (Supabase)
> **Part:** 2 of 6

---

# 9. Authentication Schema

Authentication menggunakan:

```text id="f7m2k8"
Supabase Auth
```

Supabase Auth bertanggung jawab untuk:

* Login.
* Password management.
* Session.
* Token.
* Identity verification.

---

# 9.1 Authentication Architecture

Sistem memisahkan authentication dan application profile.

```text id="x5n8q3"

Supabase Auth

        |

        | user_id

        v

profiles table

        |

        |

Application Data
```

---

# 9.2 Authentication User Lifecycle

```text id="p3k7m1"

Admin sends invitation

        |

        v

User receives email

        |

        v

User creates password

        |

        v

Supabase Auth creates account

        |

        v

Profile activated

        |

        v

User can access application

```

---

# 10. Profiles Table

Table:

```text id="q9v4m6"
profiles
```

Menyimpan informasi pengguna aplikasi.

---

# 10.1 Purpose

Profiles digunakan untuk menyimpan:

* Identitas user.
* Role.
* Division.
* Status akun.
* Application permission.

---

# 10.2 Profile Data Concept

```text id="n6x2p8"

Profile

|

+-- User Identity

|

+-- Organization Data

|

+-- Permission Data

|

+-- Account Status

```

---

# 10.3 Profile Attributes

| Attribute   | Description                |
| ----------- | -------------------------- |
| id          | Primary identifier         |
| auth_id     | Reference ke Supabase Auth |
| full_name   | Nama user                  |
| email       | Email user                 |
| role        | User role                  |
| division_id | User division              |
| status      | Account status             |
| created_at  | Creation time              |
| updated_at  | Last update                |

---

# 10.4 Profile Role

Role menggunakan sistem:

```text id="m8p4z2"

ADMIN

USER

```

---

# 10.5 Role Explanation

## ADMIN

Memiliki akses:

* Semua ticket.
* Semua user.
* Semua division.
* Export.
* Analytics.
* System management.

---

## USER

Memiliki akses:

* Membuat ticket.
* Melihat ticket divisinya.
* Memberikan informasi tambahan.
* Melihat notification sendiri.

---

# 10.6 Account Status

Status user:

```text id="c5q8v3"

ACTIVE

BANNED

PENDING_INVITATION

```

---

# Status Explanation

## ACTIVE

User dapat login dan menggunakan sistem.

---

## BANNED

User tidak dapat mengakses aplikasi.

---

## PENDING_INVITATION

User sudah diundang tetapi belum menyelesaikan aktivasi akun.

---

# 11. Divisions Table

Table:

```text id="r7m3x9"
divisions
```

Menyimpan struktur divisi perusahaan.

---

# 11.1 Purpose

Digunakan untuk:

* Membatasi akses ticket.
* Mengelompokkan user.
* Analytics berdasarkan divisi.

---

# 11.2 Division Attributes

| Attribute   | Description          |
| ----------- | -------------------- |
| id          | Primary key          |
| name        | Division name        |
| description | Division description |
| created_at  | Creation date        |
| updated_at  | Update date          |

---

# 11.3 Division Examples

```text id="k4n8p1"

IT

Finance

Human Resource

Marketing

Operations

Sales

```

---

# 12. User Division Relationship

Relationship:

```text id="b9x5m2"

Division

    |

    | 1:N

    |

Profiles

```

---

# 12.1 Explanation

Satu division dapat memiliki banyak user.

Contoh:

```text id="v3p7k8"

IT Division

 |

 +-- Ahmad

 +-- Budi

 +-- Citra

```

---

# 12.2 Division Access Rule

User hanya dapat melihat:

```text id="w6q2n9"

Profile.division_id

=

Ticket.division_id

```

---

# 12.3 Example

User:

```text id="s8m4p3"

Name:

Andi


Division:

Finance

```

Ticket:

```text id="z5k7v1"

Ticket A

Division:

Finance

```

Access:

Allowed.

---

Ticket:

```text id="h3x8m6"

Ticket B

Division:

IT

```

Access:

Denied.

---

# 13. Permission Architecture

Permission tidak hanya berdasarkan UI.

Layer:

```text id="j9m5q2"

Frontend Permission

        +

Backend Authorization

        +

Database RLS

```

---

# 13.1 Permission Matrix

| Action                | Admin | User |
| --------------------- | ----- | ---- |
| View Dashboard        | ✓     | ✓    |
| Create Ticket         | ✓     | ✓    |
| View All Tickets      | ✓     | ✕    |
| View Division Tickets | ✓     | ✓    |
| Update Ticket         | ✓     | ✕    |
| Manage Users          | ✓     | ✕    |
| Manage Division       | ✓     | ✕    |
| Export Report         | ✓     | ✕    |
| Ban User              | ✓     | ✕    |

---

# 14. Database Design Rules

Rules untuk tabel user:

* Satu profile hanya memiliki satu division.
* User tidak boleh mengubah role sendiri.
* User tidak boleh mengganti division sendiri.
* Ban action hanya dapat dilakukan Admin.
* Profile harus terhubung dengan Supabase Auth.

---

# 15. Design Decisions

| Decision                | Reason                                      |
| ----------------------- | ------------------------------------------- |
| Separate profiles table | Memisahkan authentication dan business data |
| Division relation       | Mendukung akses berbasis organisasi         |
| Role field              | Mendukung RBAC                              |
| Account status          | Mendukung ban dan invitation flow           |
| UUID identifier         | Lebih aman dibanding sequential ID          |

---

# END OF PART 2

# docs/03-DATABASE.md

# Internal IT Ticketing System

# Database Design Document

> **Version:** 1.0
> **Status:** Draft
> **Database:** PostgreSQL (Supabase)
> **Part:** 3 of 6

---

# 16. Tickets Table

Table:

```text id="p8k4m2"
tickets
```

Tickets merupakan entity utama dalam sistem.

Hampir seluruh fitur berhubungan dengan table ini.

---

# 16.1 Purpose

Table tickets menyimpan:

* Laporan masalah user.
* Status pekerjaan.
* Informasi penyelesaian.
* Hubungan dengan user dan division.
* Informasi tracking.

---

# 16.2 Ticket Data Concept

```text id="x5m7q3"

                Ticket

                  |

     +------------+------------+

     |            |            |

     v            v            v


  Creator      Division     Status


                  |

                  |

          +-------+-------+

          |       |       |

          v       v       v


      Events Comments Attachments

```

---

# 16.3 Ticket Attributes

| Attribute        | Description              |
| ---------------- | ------------------------ |
| id               | Primary key              |
| ticket_number    | Human readable ticket ID |
| title            | Ticket title             |
| description      | Problem description      |
| creator_id       | User who created ticket  |
| division_id      | Related division         |
| status           | Current ticket status    |
| resolution_notes | Final solution           |
| created_at       | Creation timestamp       |
| updated_at       | Last update timestamp    |
| completed_at     | Completion timestamp     |

---

# 16.4 Ticket Ownership

Setiap ticket memiliki:

## Creator

User yang membuat ticket.

Relationship:

```text id="v3n6k8"

Profile

   |

   | creates

   |

Ticket

```

---

## Division Owner

Ticket mengikuti division creator.

Contoh:

```text id="m9q4x2"

User:

Andi


Division:

Finance


Created Ticket:


Laptop rusak


Division:

Finance

```

---

# 17. Ticket Status Architecture

Status digunakan untuk menunjukkan lifecycle ticket.

---

# 17.1 Status Flow

```text id="z8p5m1"

PENDING

   |

   v

ON_PROGRESS

   |

   v

DONE

```

---

# 17.2 Status Explanation

## Pending

Initial state.

Artinya:

* Ticket baru dibuat.
* Belum dikerjakan.

---

## On Progress

Artinya:

* Admin sudah menangani.
* Proses perbaikan berlangsung.

---

## Done

Artinya:

* Masalah selesai.
* Resolution sudah diberikan.

---

# 17.3 Status Rules

Perubahan status:

```text id="c6m9v4"

Only Admin

        |

        v

Update Status

```

User tidak dapat mengubah status ticket sendiri.

---

# 17.4 Status History

Status tidak hanya disimpan di ticket.

Perubahan juga dicatat:

```text id="h7k3p8"

tickets

Current Status:

DONE


+

ticket_events

History:

Pending

↓

On Progress

↓

Done

```

---

# 18. Ticket Number System

Ticket number berbeda dengan database ID.

---

# 18.1 Purpose

Database menggunakan UUID:

```text id="u9x5m2"

550e8400-e29b-41d4-a716...

```

Tetapi user membutuhkan nomor yang mudah dibaca.

---

# 18.2 Ticket Number Format

Rekomendasi:

```text id="q3m8v6"

IT-YYYY-XXXXX

```

Contoh:

```text id="n5p7k1"

IT-2026-00001

IT-2026-00002

IT-2026-00003

```

---

# 18.3 Ticket Number Rules

Karakteristik:

* Unique.
* Tidak berubah.
* Mudah disebutkan user.
* Mudah dicari admin.

---

# 19. Ticket Timeline Architecture

Timeline menunjukkan seluruh aktivitas ticket.

---

# 19.1 Purpose

Memberikan:

* Transparency.
* Tracking.
* History.

---

# 19.2 Timeline Source

Timeline berasal dari:

```text id="w4m9x7"

ticket_events

```

---

# 19.3 Example Timeline

```text id="r6p2k8"

03 Aug 10:00

Ticket Created


|

03 Aug 11:30

Admin Started Working


|

03 Aug 14:00

Progress Updated


|

03 Aug 16:00

Ticket Completed

```

---

# 20. Ticket Events Table

Table:

```text id="k8n3m5"
ticket_events
```

---

# 20.1 Purpose

Menyimpan semua perubahan penting ticket.

---

# 20.2 Event Attributes

| Attribute  | Description               |
| ---------- | ------------------------- |
| id         | Primary key               |
| ticket_id  | Related ticket            |
| actor_id   | User who performed action |
| event_type | Action type               |
| old_value  | Previous data             |
| new_value  | New data                  |
| message    | Description               |
| created_at | Timestamp                 |

---

# 20.3 Event Types

Contoh:

```text id="m7q4x9"

TICKET_CREATED

STATUS_CHANGED

COMMENT_ADDED

PROGRESS_ADDED

ATTACHMENT_ADDED

TICKET_COMPLETED

```

---

# 20.4 Event Example

Admin mengubah status:

Before:

```text id="b2v8p5"

Status:

Pending

```

After:

```text id="x7m3k1"

Status:

On Progress

```

Event:

```text id="s9q5n2"

Type:

STATUS_CHANGED


Old:

Pending


New:

On Progress

```

---

# 21. Ticket Workflow Database Flow

Ketika user membuat ticket:

```text id="f5k8m3"

Create Ticket

        |

        v

Insert tickets

        |

        v

Generate ticket_number

        |

        v

Insert ticket_event

        |

        v

Create notification

```

---

Ketika admin update:

```text id="p7x2n9"

Update Ticket

        |

        v

Update tickets

        |

        v

Insert ticket_event

        |

        v

Insert notification

        |

        v

Insert audit_log

```

---

# 22. Ticket Database Rules

* Ticket wajib memiliki creator.
* Ticket wajib memiliki division.
* Status hanya boleh dari daftar valid.
* Ticket number harus unique.
* User hanya dapat melihat ticket sesuai division.
* Semua perubahan penting harus membuat event.

---

# Design Decisions

| Decision               | Reason                    |
| ---------------------- | ------------------------- |
| UUID primary key       | Security dan scalability  |
| Separate ticket number | Human readable identifier |
| Event table            | Full history tracking     |
| Status enum            | Data consistency          |
| Division relation      | Access control            |

---

# END OF PART 3

# docs/03-DATABASE.md

# Internal IT Ticketing System

# Database Design Document

> **Version:** 1.0
> **Status:** Draft
> **Database:** PostgreSQL (Supabase)
> **Part:** 4 of 6

---

# 23. Comments Table

Table:

```text id="t8m3k6"
comments
```

Comments digunakan sebagai media komunikasi antara user dan admin dalam sebuah ticket.

---

# 23.1 Purpose

Comments menyimpan:

* Pertanyaan user.
* Informasi tambahan.
* Komunikasi troubleshooting.
* Feedback.

---

# 23.2 Comment Relationship

```text id="q5n8v2"

Profile

   |

   | writes

   |

Comment

   |

   | belongs to

   |

Ticket

```

---

# 23.3 Comment Attributes

| Attribute  | Description           |
| ---------- | --------------------- |
| id         | Primary key           |
| ticket_id  | Related ticket        |
| user_id    | Comment creator       |
| content    | Comment text          |
| created_at | Creation timestamp    |
| updated_at | Last update timestamp |

---

# 23.4 Comment Flow

User memberikan informasi tambahan:

```text id="m7p4x9"

User

↓

Write Comment

↓

Validate

↓

Save Comment

↓

Create Ticket Event

↓

Notify Admin

```

---

# 23.5 Comment Rules

* User hanya dapat comment pada ticket yang memiliki akses.
* Admin dapat comment semua ticket.
* Comment tidak boleh kosong.
* Semua comment tercatat dalam timeline.

---

# 24. Progress Notes Architecture

Progress Notes berbeda dengan Comment.

---

# Comment

Digunakan untuk:

* Percakapan.
* Pertanyaan.
* Informasi tambahan.

---

# Progress Notes

Digunakan Admin untuk:

* Update pekerjaan.
* Catatan troubleshooting.
* Status pengerjaan.

---

# 24.1 Progress Notes Table

Table:

```text id="x9k3m5"
progress_notes
```

---

# 24.2 Purpose

Menyimpan catatan teknis selama penyelesaian ticket.

---

# 24.3 Attributes

| Attribute  | Description          |
| ---------- | -------------------- |
| id         | Primary key          |
| ticket_id  | Related ticket       |
| author_id  | Admin creator        |
| note       | Progress information |
| created_at | Timestamp            |

---

# 24.4 Example

```text id="h4v8q2"

Ticket:

Printer tidak bisa mencetak


Progress Note:

Checked printer driver.

Reinstall driver completed.

Waiting user confirmation.

```

---

# 25. Attachments Table

Table:

```text id="p6m2z8"
attachments
```

---

# 25.1 Purpose

Menyimpan metadata file yang berhubungan dengan ticket.

File fisik disimpan di:

```text id="n5x7k1"
Supabase Storage
```

---

# 25.2 Storage Architecture

```text id="w3m8q5"

Attachment Table

        |

        |

Storage Path

        |

        |

Supabase Storage

        |

        |

Actual File

```

---

# 25.3 Attachment Attributes

| Attribute   | Description       |
| ----------- | ----------------- |
| id          | Primary key       |
| ticket_id   | Related ticket    |
| uploader_id | User who uploaded |
| file_name   | Original name     |
| file_path   | Storage location  |
| file_type   | MIME type         |
| file_size   | File size         |
| created_at  | Upload time       |

---

# 25.4 Attachment Rules

Allowed:

* PNG.
* JPG.
* JPEG.
* PDF.
* DOCX.

---

Limit:

* Maximum size per file.
* Maximum file count per ticket.

---

Security:

* File tidak public.
* Access menggunakan permission check.
* Signed URL digunakan.

---

# 26. Notifications Table

Table:

```text id="c7n4m9"
notifications
```

---

# 26.1 Purpose

Menyimpan notifikasi untuk user.

---

# 26.2 Notification Relationship

```text id="r8k2p6"

Profile

   |

   | receives

   |

Notification

```

---

# 26.3 Notification Attributes

| Attribute  | Description          |
| ---------- | -------------------- |
| id         | Primary key          |
| user_id    | Receiver             |
| ticket_id  | Related ticket       |
| type       | Notification type    |
| title      | Notification title   |
| message    | Notification message |
| is_read    | Read status          |
| created_at | Timestamp            |

---

# 26.4 Notification Types

```text id="v5m8x3"

STATUS_UPDATED

COMMENT_ADDED

TICKET_COMPLETED

INVITATION_SENT

```

---

# 26.5 Notification Flow

Example:

Admin menyelesaikan ticket:

```text id="k6q9p2"

Update Ticket Status

↓

Create Ticket Event

↓

Create Notification

↓

User Opens Dashboard

↓

Notification Displayed

```

---

# 27. Audit Logs Table

Table:

```text id="z3p7m5"
audit_logs
```

---

# 27.1 Purpose

Mencatat aktivitas penting dalam sistem.

Audit log berbeda dengan ticket timeline.

---

# Ticket Timeline

Fokus:

```text id="x8m2q4"

Ticket Activity

```

---

# Audit Log

Fokus:

```text id="b5n9k1"

System Security Activity

```

---

# 27.2 Audit Log Attributes

| Attribute   | Description            |
| ----------- | ---------------------- |
| id          | Primary key            |
| actor_id    | User performing action |
| action      | Action type            |
| entity_type | Target object          |
| entity_id   | Target ID              |
| old_data    | Previous value         |
| new_data    | New value              |
| created_at  | Timestamp              |

---

# 27.3 Audit Actions

Contoh:

```text id="m4x8p7"

USER_INVITED

USER_BANNED

TICKET_DELETED

DIVISION_CREATED

DIVISION_UPDATED

```

---

# 27.4 Audit Example

Admin ban user:

```text id="q2v6m8"

Actor:

Admin


Action:

USER_BANNED


Entity:

User


Old:

ACTIVE


New:

BANNED

```

---

# 28. Data Relationship Summary

```text id="y7k3n5"

Profiles

 |

 +----------------+

 |                |

 v                v

Tickets       Notifications


Tickets

 |

 +-------------+-------------+

 |             |             |

 v             v             v


Comments   Attachments   Events


Tickets

 |

 v

Progress Notes


Profiles

 |

 v

Audit Logs

```

---

# Database Rules

* Semua komunikasi ticket harus memiliki ticket reference.
* Attachment harus memiliki uploader.
* Notification harus memiliki receiver.
* Audit log tidak boleh dihapus oleh user biasa.
* Event history bersifat append-only.

---

# Design Decisions

| Decision                             | Reason                                   |
| ------------------------------------ | ---------------------------------------- |
| Separate comments dan progress notes | Memisahkan komunikasi dan catatan teknis |
| Attachment metadata separation       | Database tetap ringan                    |
| Notification table                   | Mendukung berbagai channel               |
| Audit log terpisah                   | Security tracking lebih jelas            |

---

# END OF PART 4

# docs/03-DATABASE.md

# Internal IT Ticketing System

# Database Design Document

> **Version:** 1.0
> **Status:** Draft
> **Database:** PostgreSQL (Supabase)
> **Part:** 5 of 6

---

# 29. Database Security Architecture

Database security merupakan bagian utama karena sistem menyimpan:

* Data user.
* Informasi internal perusahaan.
* Ticket IT.
* File attachment.
* Aktivitas admin.

---

# 29.1 Security Layers

Security menggunakan beberapa lapisan:

```text id="p8m4x2"

Application Layer

        +

Authentication Layer

        +

Authorization Layer

        +

Database RLS Layer

        +

Storage Security Layer

```

---

# 29.2 Security Principle

Prinsip utama:

> "Never trust the client. Always validate access on the server and database."

---

Artinya:

Walaupun frontend menyembunyikan fitur tertentu, database tetap harus menolak akses ilegal.

---

# 30. Row Level Security (RLS) Strategy

Supabase menggunakan PostgreSQL Row Level Security.

RLS mengatur:

* Siapa dapat melihat data.
* Siapa dapat mengubah data.
* Siapa dapat menghapus data.

---

# 30.1 RLS Architecture

```text id="m6q3v9"

User Request

      |

      v

Supabase Auth

      |

      v

Database Query

      |

      v

RLS Policy Check

      |

      v

Allow / Reject

```

---

# 31. Profile Table Security

Table:

```text id="x4n8p7"
profiles
```

---

# Rules:

## User

Boleh:

* Melihat profile sendiri.

Tidak boleh:

* Mengubah role.
* Mengubah division.
* Mengubah status.

---

## Admin

Boleh:

* Melihat semua profile.
* Update user status.
* Manage user.

---

# 32. Ticket Table Security

Table:

```text id="k7m2p5"
tickets
```

---

# User Permission

User dapat:

View:

```text id="r5x8n3"

Ticket dimana:

ticket.division_id

=

user.division_id

```

---

Create:

Allowed.

---

Update:

Tidak allowed.

Kecuali:

* Menambahkan informasi tertentu melalui comment.

---

Delete:

Tidak allowed.

---

# Admin Permission

Admin:

* View all tickets.
* Create ticket.
* Update ticket.
* Delete ticket.
* Change status.

---

# 33. Comment Security

Table:

```text id="v9q3m6"
comments
```

---

# User

Boleh:

* Read comment pada ticket divisinya.
* Create comment.

---

# Admin

Boleh:

* Read semua comment.
* Create comment.
* Manage comment.

---

# 34. Attachment Security

Storage menggunakan:

```text id="n5k8p2"
Private Bucket
```

---

# Upload Rule

User dapat upload jika:

```text id="m3x7q9"

User

+

Own Division Ticket

```

---

# Download Rule

File hanya dapat diakses oleh:

* User yang memiliki akses ticket.
* Admin.

---

# Storage Flow

```text id="q8p4v1"

Request File

↓

Check Authentication

↓

Check Ticket Permission

↓

Generate Signed URL

↓

Access File

```

---

# 35. Notification Security

Table:

```text id="h6m2x8"
notifications
```

---

Rule:

User hanya dapat melihat:

```text id="z7n5p3"

notifications.user_id

=

current_user

```

---

Admin:

Tidak otomatis melihat semua notification user.

---

# 36. Indexing Strategy

Index digunakan untuk meningkatkan performa query.

---

# 36.1 Required Index

## Tickets

Index:

```text id="c9m4x7"

ticket_number

creator_id

division_id

status

created_at

```

---

Alasan:

Digunakan untuk:

* Search.
* Filter.
* Dashboard statistic.
* Sorting.

---

# 36.2 Profiles

Index:

```text id="w2p8n6"

email

role

division_id

status

```

---

Digunakan untuk:

* Login lookup.
* User management.

---

# 36.3 Notifications

Index:

```text id="s4k7m1"

user_id

is_read

created_at

```

---

Digunakan untuk:

* Notification list.
* Unread counter.

---

# 37. Database Validation Rules

Validation dilakukan pada:

* Frontend.
* Backend.
* Database.

---

# 37.1 Ticket Validation

Rules:

Title:

* Required.
* Minimum length.

Description:

* Required.

Status:

* Harus dari enum valid.

---

# 37.2 User Validation

Email:

* Harus valid.
* Unique.

Role:

Allowed:

```text id="p6m3x8"

ADMIN

USER

```

---

# 37.3 File Validation

Check:

* File type.
* File size.
* File count.

---

# 38. Backup Strategy

Database harus memiliki backup.

---

# 38.1 Backup Types

## Automatic Backup

Menggunakan:

```text id="y3k8m5"
Supabase Backup
```

---

## Manual Backup

Dilakukan sebelum:

* Database migration besar.
* Perubahan schema.
* Deployment major update.

---

# 38.2 Backup Priority

Prioritas tinggi:

* Profiles.
* Tickets.
* Comments.
* Events.
* Audit Logs.

---

# 39. Migration Strategy

Database changes harus menggunakan migration.

---

# Migration Rules:

Jangan:

```text id="x8m2q5"

Edit database langsung di production

```

---

Gunakan:

```text id="b7n4k9"

Create Migration

↓

Test

↓

Review

↓

Deploy

```

---

# 40. Environment Separation

Database dipisahkan:

```text id="m9q3v6"

Development

        |

        |

Testing

        |

        |

Production

```

---

# 41. Database Maintenance Rules

Routine:

* Monitor database size.
* Review slow query.
* Remove unnecessary data.
* Check storage usage.

---

# Security Summary

| Area           | Protection      |
| -------------- | --------------- |
| Authentication | Supabase Auth   |
| Authorization  | Role system     |
| Database       | RLS             |
| Files          | Private Storage |
| History        | Audit Logs      |
| Performance    | Indexing        |
| Safety         | Backup          |

---

# END OF PART 5

# docs/03-DATABASE.md

# Internal IT Ticketing System

# Database Design Document

> **Version:** 1.0
> **Status:** Final Draft
> **Database:** PostgreSQL (Supabase)
> **Part:** 6 of 6

---

# 42. Complete Entity Relationship Diagram (ERD)

Berikut gambaran hubungan seluruh entity dalam sistem.

```text
                              divisions
                                  |
                                  |
                                  | 1:N
                                  |
                              profiles
                                  |
              +-------------------+-------------------+
              |                   |                   |
              |                   |                   |
              v                   v                   v

            tickets          notifications       audit_logs
              |
              |
      +-------+-------+--------------+
      |               |              |
      v               v              v

ticket_events     comments     attachments

              |
              |
              v

       progress_notes

```

---

# 43. Entity Relationship Explanation

---

# 43.1 Divisions → Profiles

Relationship:

```text
Division (1)

        |

        |

Profiles (Many)

```

---

Penjelasan:

Satu division dapat memiliki banyak user.

Contoh:

```text
IT Division

 ├── Ahmad
 ├── Budi
 └── Citra

```

---

# 43.2 Profiles → Tickets

Relationship:

```text
Profile (1)

        |

        |

Tickets (Many)

```

---

Penjelasan:

Satu user dapat membuat banyak ticket.

Contoh:

```text
User:

Andi


Created:

IT-2026-00001

IT-2026-00002

IT-2026-00003

```

---

# 43.3 Division → Tickets

Relationship:

```text
Division (1)

        |

        |

Tickets (Many)

```

---

Tujuan:

* Filtering berdasarkan divisi.
* Membatasi akses user.
* Membuat analytics.

---

# 43.4 Ticket → Comments

Relationship:

```text
Ticket (1)

        |

        |

Comments (Many)

```

---

Contoh:

```text
Ticket:

Printer Error


Comments:

User:

Printer masih error


Admin:

Sedang dicek

```

---

# 43.5 Ticket → Attachments

Relationship:

```text
Ticket (1)

        |

        |

Attachments (Many)

```

---

Contoh:

Satu ticket dapat memiliki:

* Screenshot.
* Foto perangkat.
* Dokumen pendukung.

---

# 43.6 Ticket → Events

Relationship:

```text
Ticket (1)

        |

        |

Events (Many)

```

---

Digunakan untuk:

* Timeline.
* History.
* Tracking perubahan.

---

# 43.7 Profile → Notifications

Relationship:

```text
Profile (1)

        |

        |

Notifications (Many)

```

---

Contoh:

User menerima:

* Status update.
* Comment notification.
* Ticket completed.

---

# 44. Complete Database Flow

---

# 44.1 User Creates Ticket

Flow:

```text
User Login

        |

        v

Create Ticket Form

        |

        v

Validate Input

        |

        v

Insert tickets

        |

        v

Generate Ticket Number

        |

        v

Create Ticket Event

        |

        v

Create Notification

        |

        v

Ticket Appears

```

---

# 44.2 Admin Processes Ticket

Flow:

```text
Admin Opens Ticket

        |

        v

Change Status

        |

        v

Update tickets table

        |

        v

Create ticket_event

        |

        v

Add Progress Note

        |

        v

Notify User

```

---

# 44.3 Ticket Completion Flow

```text
Admin Adds Resolution

        |

        v

Status = DONE

        |

        v

Save Resolution Notes

        |

        v

Create Event

        |

        v

Send Notification

        |

        v

Ticket Archived

```

---

# 45. Database Scalability Plan

Database saat ini dirancang untuk:

* Satu perusahaan.
* Satu admin IT.
* Beberapa division.
* Internal usage.

Namun tetap siap dikembangkan.

---

# 45.1 Multi Admin Support

Future:

Tambahkan:

```text
roles table

+

permissions table

```

Agar dapat mendukung:

* IT Manager.
* IT Staff.
* Supervisor.

---

# 45.2 Ticket Priority

Future:

Tambahkan:

```text
priority

```

Contoh:

```text
LOW

MEDIUM

HIGH

URGENT

```

---

# 45.3 Ticket Category

Future:

Tambahkan:

```text
ticket_categories

```

Contoh:

* Hardware.
* Software.
* Network.
* Account.

---

# 45.4 SLA Management

Future:

Tambahkan:

```text
sla_rules

ticket_deadlines

```

Untuk:

* Response time.
* Resolution time.

---

# 45.5 Knowledge Base

Future:

Tambahkan:

```text
knowledge_articles

```

Untuk:

* FAQ.
* Self service.
* Troubleshooting guide.

---

# 46. Database Naming Convention

Standard:

---

## Table

Menggunakan:

```text
snake_case + plural

```

Contoh:

```text
tickets

profiles

notifications

```

---

## Column

Menggunakan:

```text
snake_case

```

Contoh:

```text
created_at

division_id

ticket_number

```

---

## Primary Key

Format:

```text
id

```

Menggunakan:

```text
UUID

```

---

## Foreign Key

Format:

```text
table_name_id

```

Contoh:

```text
user_id

ticket_id

division_id

```

---

# 47. Final Database Architecture Summary

Database terdiri dari:

| Entity         | Function               |
| -------------- | ---------------------- |
| profiles       | User information       |
| divisions      | Organization structure |
| tickets        | Main ticket data       |
| ticket_events  | Timeline history       |
| comments       | Communication          |
| progress_notes | Technical updates      |
| attachments    | File metadata          |
| notifications  | User alerts            |
| audit_logs     | Security tracking      |

---

# 48. Final Design Decisions

| Decision          | Reason                       |
| ----------------- | ---------------------------- |
| PostgreSQL        | Reliable relational database |
| Supabase          | Integrated backend platform  |
| UUID              | Secure identifiers           |
| RLS               | Database-level security      |
| Event history     | Complete tracking            |
| Separate storage  | Efficient file handling      |
| Normalized schema | Maintainability              |

---

# 49. Database Implementation Principles

Developer wajib mengikuti:

✓ Jangan menyimpan data redundant.

✓ Semua relationship menggunakan foreign key.

✓ Semua perubahan penting memiliki history.

✓ Semua akses harus melalui permission.

✓ Jangan bypass RLS.

✓ Migration harus digunakan untuk perubahan schema.

---

# 50. Final Statement

Database Internal IT Ticketing System dirancang sebagai fondasi aplikasi enterprise yang:

* Aman.
* Terstruktur.
* Scalable.
* Mudah dikembangkan.
* Mudah dipahami developer maupun AI coding assistant.

Database ini menjadi sumber utama untuk:

* Backend API.
* Authentication.
* Dashboard.
* Reporting.
* Analytics.
* Future expansion.

---

# END OF DATABASE DESIGN DOCUMENT

