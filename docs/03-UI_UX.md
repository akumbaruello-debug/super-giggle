# docs/04-UI_UX.md

# Internal IT Ticketing System

# UI/UX Design Document

> **Version:** 1.0
> **Status:** Draft
> **Part:** 1 of 5

---

# 1. Document Information

| Item              | Description                       |
| ----------------- | --------------------------------- |
| Project Name      | Internal IT Ticketing System      |
| Document          | UI/UX Design Specification        |
| Version           | 1.0                               |
| Design Style      | Modern Professional Enterprise UI |
| Primary Theme     | White + Light Blue                |
| Framework         | Tailwind CSS                      |
| Component Library | shadcn/ui                         |
| Icon Library      | Lucide Icons                      |
| Target Device     | Desktop, Tablet, Mobile           |

---

# 2. Design Goals

Tujuan utama desain antarmuka:

## 2.1 Professional Enterprise Experience

Aplikasi harus terlihat seperti software internal perusahaan modern.

Karakter:

* Clean.
* Minimal.
* Profesional.
* Tidak terlalu ramai.
* Mudah digunakan.

---

## 2.2 Simple User Experience

Pengguna tidak harus memahami sistem IT untuk menggunakan aplikasi.

Contoh:

User baru harus dapat:

```
Login

↓

Create Ticket

↓

Monitor Status
```

tanpa training panjang.

---

## 2.3 Efficient Workflow

Desain harus membantu pengguna menyelesaikan pekerjaan dengan cepat.

Prinsip:

* Sedikit klik.
* Informasi penting mudah ditemukan.
* Action utama selalu terlihat.

---

## 2.4 Consistency

Semua halaman harus memiliki:

* Layout yang sama.
* Warna yang konsisten.
* Komponen yang sama.
* Interaction pattern yang sama.

---

# 3. UI Philosophy

Desain mengikuti filosofi:

> "Simple enough for employees, powerful enough for IT administrators."

---

# Design Characteristics

## Clean

Menghindari:

* Informasi berlebihan.
* Warna terlalu banyak.
* Layout kompleks.

---

## Modern

Menggunakan:

* Card-based layout.
* Soft shadow.
* Rounded corner.
* Smooth interaction.

---

## Professional

Cocok digunakan dalam lingkungan:

* Kantor.
* Perusahaan.
* Enterprise environment.

---

## Responsive

Aplikasi harus nyaman digunakan pada:

* Desktop.
* Laptop.
* Tablet.
* Mobile.

---

# 4. Brand Identity

Sistem memiliki identitas visual:

## Primary Theme

Warna utama:

```
White
+
Light Blue
```

Makna:

### White

Melambangkan:

* Clean.
* Professional.
* Simplicity.

---

### Light Blue

Melambangkan:

* Trust.
* Technology.
* Stability.
* IT Environment.

---

# 5. Color System

## Primary Colors

Digunakan untuk:

* Navbar.
* Button utama.
* Highlight.
* Active state.

---

## Background

Default:

```
White
```

Area tambahan:

```
Light Blue Background
```

Digunakan untuk:

* Dashboard section.
* Hero area.
* Empty state.

---

## Semantic Colors

Digunakan untuk status sistem.

---

### Success

Untuk:

* Done.
* Completed.
* Active.

---

### Warning

Untuk:

* Pending.
* Attention required.

---

### Danger

Untuk:

* Error.
* Delete action.
* Banned user.

---

### Info

Untuk:

* Information.
* System message.

---

# 6. Color Usage Rules

Jangan menggunakan terlalu banyak warna.

Aturan:

```
Primary Color

+

Neutral Color

+

Semantic Status Color
```

---

Contoh:

Ticket Status:

```
Pending

Yellow


On Progress

Blue


Done

Green
```

---

# 7. Typography

Typography harus mudah dibaca.

---

# Primary Font

Rekomendasi:

```
Inter
```

Alasan:

* Modern.
* Professional.
* Sangat cocok untuk dashboard.
* Mudah dibaca.

---

# Font Hierarchy

## Heading

Digunakan untuk:

* Page title.
* Section title.

Karakter:

* Bold.
* Jelas.

---

## Body Text

Digunakan untuk:

* Description.
* Information.

Karakter:

* Regular.
* Readable.

---

## Caption

Digunakan untuk:

* Metadata.
* Timestamp.
* Secondary information.

---

# 8. Spacing System

Menggunakan spacing konsisten.

Base:

```
4px system
```

Contoh:

```
4
8
12
16
24
32
48
```

---

Tujuan:

* Layout terlihat rapi.
* Komponen memiliki breathing space.

---

# 9. Border Radius

Style:

```
Modern Rounded
```

Digunakan untuk:

* Card.
* Button.
* Input.
* Modal.

Rekomendasi:

Small:

```
6px
```

Medium:

```
10px
```

Large:

```
16px
```

---

# 10. Shadow System

Menggunakan shadow ringan.

Tujuan:

* Memberikan depth.
* Membuat hierarchy.

Hindari:

* Shadow terlalu besar.
* Efek berlebihan.

---

# 11. Design Principles Summary

Seluruh UI harus mengikuti:

| Principle       | Description               |
| --------------- | ------------------------- |
| Simplicity      | Mudah digunakan           |
| Consistency     | Pola sama                 |
| Accessibility   | Bisa digunakan semua user |
| Responsiveness  | Semua device              |
| Feedback        | User tahu hasil action    |
| Professionalism | Cocok untuk perusahaan    |

---

**END OF PART 1**
# docs/04-UI_UX.md

# Internal IT Ticketing System

# UI/UX Design Document

> **Version:** 1.0
> **Status:** Draft
> **Part:** 2 of 5

---

# 12. Layout Architecture

Aplikasi menggunakan struktur layout berbasis dashboard application.

Tujuan:

* Navigasi konsisten.
* Akses fitur cepat.
* Memisahkan area utama dan navigasi.

---

# 12.1 Main Application Layout

Struktur utama:

```text id="n8k3f2"
+------------------------------------------------+

|                  Header                        |

+----------+-------------------------------------+

|          |                                     |

| Sidebar  |           Main Content              |

|          |                                     |

|          |                                     |

+----------+-------------------------------------+
```

---

# 12.2 Layout Components

Layout terdiri dari:

## Sidebar

Berfungsi sebagai:

* Navigasi utama.
* Menampilkan menu berdasarkan role.
* Menunjukkan halaman aktif.

---

## Header

Berfungsi sebagai:

* User information.
* Notification access.
* Quick action.

---

## Main Content

Berfungsi sebagai:

* Halaman fitur.
* Dashboard.
* Form.
* Table.

---

# 13. Navigation System

Navigasi menggunakan sistem berbasis role.

Menu yang tampil berbeda berdasarkan permission.

---

# 13.1 User Navigation

Menu:

```text id="p5g6w1"
Dashboard

Tickets

Create Ticket

Notifications

Profile
```

---

# 13.2 Admin Navigation

Menu:

```text id="j6v4s2"
Dashboard

Tickets

Users

Divisions

Reports

Notifications

Settings
```

---

# 13.3 Navigation Rules

* User hanya melihat menu yang tersedia untuk role-nya.
* Menu tidak boleh hanya disembunyikan di UI.
* Permission tetap harus dicek pada backend.

---

# 14. Sidebar Design

Sidebar menggunakan konsep:

**Collapsible Sidebar**

---

# 14.1 Expanded Mode

Desktop default:

```text id="p1m9z5"
+----------------+

 IT Ticketing

-----------------

 Dashboard

 Tickets

 Users

 Reports

 Settings

+----------------+
```

---

# 14.2 Collapsed Mode

Menampilkan icon saja.

```text id="y3r8k0"
+

🏠

🎫

👥

📊

⚙

+
```

---

# 14.3 Sidebar Behavior

Desktop:

* Bisa expand/collapse.
* State disimpan.

Tablet:

* Auto collapse.

Mobile:

* Sidebar berubah menjadi drawer.

---

# 15. Header Design

Header berada di bagian atas aplikasi.

---

# Header Components

```text id="s9m4c1"
+--------------------------------+

 Search

                    Notification

                    Profile

+--------------------------------+
```

---

# 15.1 Notification Bell

Menampilkan:

* Jumlah notification belum dibaca.
* Dropdown notification.
* Link ke halaman notification.

---

# 15.2 User Profile Menu

Berisi:

* Nama user.
* Division.
* Role.
* Logout.

---

# 16. Responsive Behavior

Aplikasi harus mendukung:

* Desktop.
* Tablet.
* Mobile.

---

# 16.1 Desktop

Ukuran:

```text id="b6k1z8"
≥ 1024px
```

Layout:

* Sidebar tetap terlihat.
* Table penuh.
* Dashboard multi-column.

---

# 16.2 Tablet

Ukuran:

```text id="m9s4v7"
768px - 1023px
```

Perubahan:

* Sidebar collapse.
* Card menyesuaikan.
* Table dapat scroll horizontal.

---

# 16.3 Mobile

Ukuran:

```text id="w2h5p3"
< 768px
```

Perubahan:

* Sidebar menjadi drawer.
* Card menjadi single column.
* Form menjadi vertical.
* Table menggunakan responsive view.

---

# 17. User Dashboard Design

Dashboard User fokus pada:

* Monitoring tiket.
* Membuat laporan.
* Melihat status.

---

# 17.1 User Dashboard Layout

```text id="c3v9k6"
+--------------------------------+

 Welcome User

+--------------------------------+

| Total Ticket | Pending | Done |

+--------------------------------+

 Recent Tickets

+--------------------------------+

 Notifications

+--------------------------------+
```

---

# 17.2 Dashboard Components

## Statistic Cards

Menampilkan:

* Total Ticket.
* Pending.
* On Progress.
* Done.

---

## Recent Tickets

Menampilkan:

* Ticket Number.
* Title.
* Status.
* Date.

---

## Quick Action

Primary button:

```text id="j8f3x1"
+ Create Ticket
```

---

# 17.3 User Dashboard Rules

Dashboard harus:

* Tidak menampilkan data divisi lain.
* Menampilkan informasi yang relevan.
* Fokus pada aktivitas user.

---

# 18. Ticket Card Design

Ticket card digunakan untuk menampilkan ringkasan ticket.

---

Struktur:

```text id="u7p2m8"
+--------------------------------+

# IT-000123

Laptop tidak menyala


Status:
[Pending]


Created:
03 Aug 2026


View Detail →

+--------------------------------+
```

---

# Ticket Card Information

Menampilkan:

* Ticket Number.
* Title.
* Status.
* Created Date.
* Priority (Future).
* Division.

---

# Interaction

Hover:

* Shadow meningkat.
* Cursor berubah.
* Smooth transition.

Click:

* Membuka ticket detail.

---

# UI Interaction Principles

Semua interaksi harus memberikan feedback.

Contoh:

Button:

```text id="z8k4r1"
Normal

↓

Hover

↓

Loading

↓

Success
```

---

**END OF PART 2**

# docs/04-UI_UX.md

# Internal IT Ticketing System

# UI/UX Design Document

> **Version:** 1.0
> **Status:** Draft
> **Part:** 3 of 5

---

# 19. Admin Dashboard Design

Admin Dashboard dirancang untuk memberikan gambaran keseluruhan kondisi sistem IT.

Fokus utama:

* Monitoring ticket.
* Analisis pekerjaan.
* Aktivitas terbaru.
* Akses cepat ke management.

---

# 19.1 Admin Dashboard Layout

```text id="s3j8p2"
+------------------------------------------------+

 Welcome Admin

+------------------------------------------------+

| Total Ticket | Pending | Progress | Done |

+------------------------------------------------+

|              Ticket Analytics                  |

|                                                |

+------------------------------------------------+

| Recent Activity          | Quick Actions       |

|                          |                     |

+------------------------------------------------+

```

---

# 19.2 Dashboard Statistic Cards

Card utama:

## Total Tickets

Menampilkan jumlah seluruh ticket.

---

## Pending

Menampilkan ticket yang belum diproses.

---

## On Progress

Menampilkan ticket yang sedang dikerjakan.

---

## Done

Menampilkan ticket selesai.

---

# 19.3 Analytics Section

Menampilkan:

* Ticket distribution.
* Status comparison.
* Activity trend.

Jenis visual:

* Bar chart.
* Line chart.
* Pie chart.

---

# 19.4 Recent Activity

Menampilkan aktivitas terbaru:

Contoh:

```text id="n7k3q5"
Admin changed ticket IT-00123 status

Pending → On Progress

5 minutes ago
```

---

# 19.5 Quick Actions

Button cepat:

* Create Ticket.
* Invite User.
* Export Report.
* Manage Users.

---

# 20. Ticket List Design

Ticket List adalah halaman utama untuk pengelolaan ticket.

---

# 20.1 User Ticket List

User hanya melihat ticket divisinya.

---

Layout:

```text id="x4m8v9"
Tickets

[Search]

[Filter]

--------------------------------

Ticket No | Title | Status | Date

IT-00123  | PC Error | Pending

IT-00124  | Network | Done

--------------------------------
```

---

# 20.2 Admin Ticket List

Admin melihat seluruh ticket.

Tambahan:

* Division filter.
* User filter.
* Status filter.
* Date range.

---

# 20.3 Table Features

Table harus memiliki:

* Sorting.
* Filtering.
* Pagination.
* Search.

---

# 20.4 Ticket Status Badge

Status menggunakan visual badge.

---

## Pending

Warna:

* Warning.

Icon:

* Clock.

---

## On Progress

Warna:

* Information.

Icon:

* Loader.

---

## Done

Warna:

* Success.

Icon:

* Check.

---

# 21. Ticket Detail Design

Ticket Detail adalah halaman utama untuk melihat proses penyelesaian.

---

# 21.1 Layout

```text id="c8m2x4"
+--------------------------------+

Ticket Information

+--------------------------------+

Status Timeline

+--------------------------------+

Description

+--------------------------------+

Comments

+--------------------------------+

Attachments

+--------------------------------+

Actions

+--------------------------------+
```

---

# 21.2 Ticket Header

Menampilkan:

* Ticket Number.
* Title.
* Status.
* Creator.
* Division.
* Created date.

---

# 21.3 Timeline Component

Timeline menunjukkan histori.

Contoh:

```text id="k9v1m6"
● Ticket Created

|
|
● Admin started working

|
|
● Resolution Added

|
|
● Ticket Completed
```

---

# 21.4 Progress Notes

Digunakan Admin untuk memberikan update pekerjaan.

Contoh:

```text id="h5s8q2"
03 Aug 14:30

Checked network configuration.

Waiting for replacement cable.
```

---

# 21.5 Resolution Notes

Menjelaskan solusi akhir.

Contoh:

```text id="r4n7p3"
Problem solved.

Network cable replaced.
```

---

# 22. Ticket Creation Flow Design

Create Ticket harus sederhana.

---

# 22.1 Create Ticket Page

```text id="a2m6z9"
Create Ticket

Title

[________________]

Description

[________________]

Attachment

[ Upload ]

Photo

[ Upload ]

          Submit Ticket

```

---

# 22.2 Form Fields

Required:

* Title.
* Description.

Optional:

* Attachment.
* Photo.

---

# 22.3 Form Behavior

Saat submit:

```text id="v8c3x7"
Click Submit

↓

Validation

↓

Loading State

↓

Success Message

↓

Redirect Ticket Detail
```

---

# 22.4 Validation UI

Contoh:

Input kosong:

```text id="p3z7m5"
Title is required
```

File terlalu besar:

```text id="q6w1x8"
Maximum file size is 10MB
```

---

# 23. Form Design Guidelines

Semua form menggunakan prinsip:

* Label selalu terlihat.
* Error message dekat dengan input.
* Required field jelas.
* Button action jelas.

---

# 23.1 Input Style

Karakter:

* Rounded.
* Clean border.
* Clear focus state.

---

# 23.2 Button Hierarchy

## Primary Button

Untuk aksi utama.

Contoh:

* Create Ticket.
* Save.

---

## Secondary Button

Untuk aksi tambahan.

Contoh:

* Cancel.
* Back.

---

## Danger Button

Untuk aksi berisiko.

Contoh:

* Delete.
* Ban User.

---

# 23.3 Confirmation Dialog

Action berbahaya membutuhkan konfirmasi.

Contoh:

Delete Ticket:

```text id="m4k8z2"
Are you sure?

This action cannot be undone.

[Cancel]

[Delete]
```

---

# UX Rules

* Jangan meminta data yang tidak diperlukan.
* Jangan membuat user mengisi form panjang.
* Selalu tampilkan progress.
* Berikan feedback setelah action.

---

**END OF PART 3**

# docs/04-UI_UX.md

# Internal IT Ticketing System

# UI/UX Design Document

> **Version:** 1.0
> **Status:** Draft
> **Part:** 4 of 5

---

# 24. User Management UI

User Management hanya tersedia untuk Admin.

Tujuan:

* Mengelola akun pengguna.
* Mengontrol akses.
* Mengatur status akun.

---

# 24.1 User Management Page Layout

```text id="q8n4s1"
Users

[Search User]

[Invite User]


---------------------------------

Name | Email | Division | Status | Action


John | john@email.com | Finance | Active | ...


---------------------------------
```

---

# 24.2 User Table Information

Kolom:

## User

Menampilkan:

* Avatar.
* Nama.
* Email.

---

## Division

Menampilkan divisi user.

Contoh:

* Finance.
* HR.
* Marketing.
* IT.

---

## Status

Status akun:

```text id="p4m7x2"
Active

Banned
```

---

## Action Menu

Berisi:

* View Profile.
* Ban User.
* Activate User.

---

# 24.3 Invite User Flow

Admin membuat akun melalui invitation.

Flow:

```text id="w6z3k9"
Admin Click Invite

↓

Enter Email

↓

Select Division

↓

Send Invitation

↓

User Receives Email

↓

Create Password

↓

Account Activated
```

---

# 24.4 Invite User Modal

Design:

```text id="j5r8v4"
+--------------------------+

 Invite New User


 Email

[____________]


 Division

[____________]


       Send Invitation


+--------------------------+
```

---

# 24.5 Ban User Flow

Ketika Admin melakukan ban:

```text id="x9k2m5"
Click Ban

↓

Confirmation Dialog

↓

Update Status

↓

User Cannot Login

↓

Record Activity
```

---

# 25. Division Management UI

Division Management digunakan Admin untuk mengatur struktur organisasi.

---

# 25.1 Division Page Layout

```text id="c7v4p8"
Divisions

+ Add Division


---------------------------------

Division Name | Members | Action


IT            | 5       | ...

Finance       | 12      | ...

---------------------------------
```

---

# 25.2 Division Actions

Admin dapat:

* Add Division.
* Edit Division.
* Delete Division.

---

# 25.3 Add Division Modal

```text id="n3m6q1"
+--------------------+

Add Division


Name

[____________]


Save


+--------------------+
```

---

# 25.4 Delete Division Rules

Sebelum delete:

System harus mengecek:

* Apakah masih ada user?
* Apakah masih ada ticket?

---

Jika memiliki data:

Tampilkan:

```text id="b8x5z3"
Cannot delete division.

This division still contains users or tickets.
```

---

# 26. Notification UI

Notification memberikan informasi aktivitas terbaru.

---

# 26.1 Notification Bell

Terletak pada Header.

Contoh:

```text id="z4q7m8"
🔔 3
```

---

# 26.2 Notification Dropdown

```text id="h8p2c5"
Notifications


Ticket IT-00123 updated

5 minutes ago


Your ticket completed

1 hour ago
```

---

# 26.3 Notification Page

Layout:

```text id="r6k3n9"
All Notifications


--------------------------------

○ Ticket Status Updated

○ Admin Added Comment

○ Ticket Completed


--------------------------------
```

---

# 26.4 Notification States

## Unread

Visual:

* Highlight.
* Bold text.

---

## Read

Visual:

* Normal text.

---

# 27. Export UI Design

Export hanya tersedia untuk Admin.

---

# 27.1 Export Options

Format:

* Excel.
* PDF.

---

# 27.2 Export Panel

```text id="m7v2x8"
Export Report


Date Range

[________]


Status

[________]


Format


( ) Excel

( ) PDF



Generate Report

```

---

# 27.3 Export Flow

```text id="d9k5p1"
Admin Select Filter

↓

Choose Format

↓

Generate Report

↓

Processing

↓

Download File
```

---

# 27.4 Export Feedback

Loading:

```text id="t3w6n4"
Generating report...
```

Success:

```text id="q5m8x2"
Report successfully created.
```

---

# 28. Modal & Dialog Rules

Modal digunakan untuk:

* Confirmation.
* Short form.
* Quick action.

---

# 28.1 Modal Structure

```text id="y7p3k6"
+-----------------------+

Title


Content


Actions


Cancel   Confirm


+-----------------------+
```

---

# 28.2 Modal Rules

* Tidak boleh terlalu panjang.
* Fokus pada satu tugas.
* Tombol utama harus jelas.
* Klik luar dapat menutup kecuali action penting.

---

# 28.3 Confirmation Dialog

Digunakan untuk:

* Delete.
* Ban.
* Remove.

Contoh:

```text id="s2m9v5"
Are you sure you want to delete this item?

This action cannot be undone.


Cancel     Delete
```

---

# 29. Feedback System

Setiap aksi user harus memberikan feedback.

---

# 29.1 Toast Notification

Untuk aksi cepat.

Contoh:

Success:

```text id="p8c4m7"
✓ Ticket created successfully
```

Error:

```text id="x6n2q9"
✕ Failed to update ticket
```

---

# 29.2 Loading Feedback

Tidak boleh membuat user bertanya:

"Apakah tombolnya bekerja?"

Gunakan:

* Spinner.
* Skeleton.
* Disabled button.

---

# 29.3 Success State

Contoh:

Setelah membuat ticket:

```text id="v4k7z1"
Ticket created successfully.

Ticket Number:
IT-00125
```

---

# 29.4 Error Recovery

Jika gagal:

Berikan:

* Penyebab sederhana.
* Solusi.
* Retry option.

---

# UX Rules Summary

| Rule             | Description                |
| ---------------- | -------------------------- |
| Clear Feedback   | Semua aksi memiliki respon |
| Prevent Mistakes | Konfirmasi action penting  |
| Reduce Steps     | Minimalkan klik            |
| Consistent UI    | Komponen sama              |
| User Control     | User tahu apa yang terjadi |

---

**END OF PART 4**

# docs/04-UI_UX.md

# Internal IT Ticketing System

# UI/UX Design Document

> **Version:** 1.0
> **Status:** Draft
> **Part:** 5 of 5 (Final)

---

# 30. Component Library

Component library menjadi standar seluruh UI aplikasi.

Menggunakan:

* shadcn/ui.
* Tailwind CSS.
* Custom business components.

---

# 30.1 Base Components

Komponen dasar:

## Button

Digunakan untuk:

* Submit.
* Action.
* Navigation.

Variant:

* Primary.
* Secondary.
* Outline.
* Ghost.
* Danger.

---

## Input

Digunakan untuk:

* Text.
* Email.
* Search.
* Password.

Rules:

* Label harus jelas.
* Error message berada di bawah input.
* Focus state terlihat.

---

## Select

Digunakan untuk:

* Division selection.
* Status filter.
* Category selection.

---

## Checkbox

Digunakan untuk:

* Multiple selection.
* Agreement.

---

## Dialog

Digunakan untuk:

* Confirmation.
* Form modal.

---

## Dropdown

Digunakan untuk:

* Action menu.
* User menu.

---

## Table

Digunakan untuk:

* Ticket list.
* User list.
* Division list.

---

## Badge

Digunakan untuk:

* Status.
* Category.
* Role.

---

# 30.2 Business Components

Komponen khusus aplikasi.

---

## Ticket Card

Menampilkan:

* Ticket number.
* Title.
* Status.
* Date.
* Division.

---

## Ticket Timeline

Menampilkan:

* History.
* Status changes.
* Progress notes.

---

## Status Badge

Status:

* Pending.
* On Progress.
* Done.

---

## Statistic Card

Digunakan dashboard.

Menampilkan:

* Icon.
* Number.
* Label.
* Trend.

---

## Notification Item

Menampilkan:

* Type.
* Message.
* Timestamp.
* Read state.

---

# 31. Animation Rules

Animasi digunakan untuk meningkatkan pengalaman, bukan sebagai dekorasi berlebihan.

---

# 31.1 Animation Principles

Prinsip:

* Cepat.
* Halus.
* Tidak mengganggu.

---

# 31.2 Hover Animation

Digunakan pada:

* Button.
* Card.
* Navigation item.

Contoh:

```text id="z5p8k3"
Normal

↓

Hover

↓

Slight elevation

↓

Click
```

---

# 31.3 Transition Duration

Rekomendasi:

Short interaction:

```text id="m4q7v2"
150ms - 200ms
```

Complex animation:

```text id="n8x3c6"
300ms
```

---

# 31.4 Sidebar Animation

Saat collapse:

* Smooth width transition.
* Icon tetap stabil.
* Tidak membuat layout jump.

---

# 32. Accessibility Guidelines

Aplikasi harus dapat digunakan oleh semua pengguna.

---

# 32.1 Color Accessibility

Jangan hanya menggunakan warna untuk memberikan informasi.

Contoh buruk:

```text id="p6m2x8"
Merah = Error

Tanpa text
```

---

Contoh benar:

```text id="k7v4n9"
❌ Error

File upload failed
```

---

# 32.2 Keyboard Navigation

Support:

* Tab navigation.
* Enter action.
* Escape close modal.

---

# 32.3 Form Accessibility

Setiap input harus memiliki:

* Label.
* Error message.
* Required indicator.

---

# 32.4 Screen Reader Support

Gunakan:

* Semantic HTML.
* Proper aria labels.

---

# 33. Empty State Design

Empty state muncul ketika tidak ada data.

---

# 33.1 Empty Ticket State

Contoh:

```text id="x3m8q5"
        📄


No tickets found


You don't have any ticket yet.


+ Create Ticket
```

---

# 33.2 Empty Notification State

```text id="q9k4p1"
        🔔


No notifications


You're all caught up.
```

---

# 33.3 Empty User State

```text id="v5n7m2"
No users found


Invite your first user.
```

---

# Empty State Rules

Harus memiliki:

* Illustration/Icon.
* Explanation.
* Next action.

---

# 34. Loading State Design

Loading harus memberikan informasi bahwa sistem sedang bekerja.

---

# 34.1 Skeleton Loading

Digunakan untuk:

* Dashboard cards.
* Tables.
* Ticket details.

---

Contoh:

```text id="c8p5z1"
[████████]

[████████████]

[████]
```

---

# 34.2 Button Loading

Sebelum:

```text id="b4m9x7"
Submit Ticket
```

Saat proses:

```text id="w6q2k8"
Loading...
```

---

# 34.3 Page Loading

Gunakan:

* Progress indicator.
* Skeleton layout.

Hindari:

* Blank screen.

---

# 35. Error State Design

Error harus membantu user memperbaiki masalah.

---

# 35.1 General Error

```text id="r8v3n6"
Something went wrong.


Please try again.


[Retry]
```

---

# 35.2 Permission Error

```text id="s5k7m9"
Access denied.


You don't have permission
to view this page.
```

---

# 35.3 Network Error

```text id="t2x6p4"
Connection problem.


Check your internet connection.


[Retry]
```

---

# 36. Page Design Guidelines

Semua halaman harus mengikuti struktur:

```text id="j9m4c7"
Page Header

↓

Primary Action

↓

Content Area

↓

Secondary Information
```

---

# 36.1 Page Header

Berisi:

* Title.
* Description.
* Action button.

Contoh:

```text id="h7p2x5"
Tickets

Manage and monitor IT issues


+ Create Ticket
```

---

# 36.2 Content Area

Gunakan:

* Cards.
* Tables.
* Sections.

Hindari:

* Informasi terlalu padat.

---

# 37. Final UI Guidelines

Semua implementasi UI wajib mengikuti:

---

## Visual Rules

✓ White + Light Blue sebagai tema utama.

✓ Clean professional appearance.

✓ Consistent spacing.

✓ Rounded modern components.

✓ Minimal unnecessary decoration.

---

## Interaction Rules

✓ Semua aksi memberikan feedback.

✓ Button memiliki loading state.

✓ Action berbahaya menggunakan confirmation.

✓ Hover dan transition digunakan secara konsisten.

---

## Developer Rules

✓ Gunakan component reusable.

✓ Jangan membuat style inline berulang.

✓ Gunakan design token.

✓ Ikuti component library.

---

# 38. Final Design Summary

Internal IT Ticketing System menggunakan konsep:

```text id="m3k8v1"
Modern Enterprise Dashboard

+

Simple User Experience

+

Professional IT Workflow

+

Responsive Interface
```

Desain dibuat agar:

* User biasa dapat membuat ticket dengan mudah.
* Admin dapat mengelola sistem secara efisien.
* Developer dapat mempertahankan konsistensi UI.
* Sistem siap dikembangkan ke fitur masa depan.

---

# Revision History

| Version | Date    | Description                 |
| ------- | ------- | --------------------------- |
| 1.0     | Initial | Initial UI/UX Documentation |

---

# END OF DOCUMENT



