# Components

## Overview

All components are React + TypeScript using functional components with hooks. Styling is via Tailwind CSS 4. UI primitives are from Radix UI.

## Folder Structure

```
components/
├── common/           # Shared utilities
├── layout/           # Layout wrappers
├── ui/              # Base UI primitives
└── [feature].tsx    # Feature components
```

## UI Primitives (components/ui/)

### Avatar

`components/ui/Avatar.tsx`

Radix Avatar primitive wrapper.

### Badge

`components/ui/Badge.tsx`

Status badge with variants (default, success, warning, destructive).

### Button

`components/ui/Button.tsx`

Button component with variants (default, destructive, outline, secondary, ghost, link) and sizes (default, sm, lg, icon).

### Card

`components/ui/Card.tsx`

Card container with Header, Title, Description, Content, Footer subcomponents.

### Dialog

`components/ui/Dialog.tsx`

Radix Dialog wrapper for modals.

### Input

`components/ui/Input.tsx`

Text input field.

### Modal

`components/ui/Modal.tsx`

Alternative modal component.

### ScrollArea

`components/ui/ScrollArea.tsx`

Radix ScrollArea wrapper.

### Select

`components/ui/Select.tsx`

Radix Select dropdown wrapper.

### Sheet

`components/ui/Sheet.tsx`

Radix Dialog-based side sheet.

### Table

`components/ui/Table.tsx`

Table with Header, Body, Footer, Row, Head, Cell, Caption subcomponents.

### UploadComponents

`components/ui/UploadComponents.tsx`

File upload UI with drag-and-drop support.

## Dashboard Components (components/ui/)

### DashboardCards

`components/ui/DashboardCards.tsx`

Displays summary cards for dashboard overview.

### DashboardSection

`components/ui/DashboardSection.tsx`

Section wrapper for dashboard content areas.

### StatisticCard

`components/ui/StatisticCard.tsx`

Single statistic display card with icon, value, and label.

### RecentActivity

`components/ui/RecentActivity.tsx`

Lists recent system activities.

### RecentTicketList

`components/ui/RecentTicketList.tsx`

Lists recent tickets with status badges.

## Charts (components/ui/charts/)

### BarChart

`components/ui/charts/BarChart.tsx`

Bar chart visualization.

### LineChart

`components/ui/charts/LineChart.tsx`

Line chart visualization.

### PieChart

`components/ui/charts/PieChart.tsx`

Pie chart visualization.

## Layout Components (components/layout/)

### Sidebar

`components/layout/Sidebar.tsx`

Main navigation sidebar for the application.

## Common Components (components/common/)

### ConfirmationDialog

`components/common/ConfirmationDialog.tsx`

Reusable confirmation dialog for destructive actions.

### EmptyState

`components/common/EmptyState.tsx`

Empty state placeholder with icon, title, and description.

### ErrorState

`components/common/ErrorState.tsx`

Error state display with retry functionality.

### LoadingState

`components/common/LoadingState.tsx`

Loading spinner and skeleton states.

## Feature Components (components/)

### AdminSidebar

`components/AdminSidebar.tsx`

Admin-specific sidebar navigation.

### AdminTicketTable

`components/AdminTicketTable.tsx`

Full ticket table for admin view with all columns and actions.

### InviteUserModal

`components/InviteUserModal.tsx`

Modal for inviting new users via email.

### NotificationBell

`components/NotificationBell.tsx`

Notification icon with unread count badge.

### NotificationDropdown

`components/NotificationDropdown.tsx`

Dropdown showing notification list.

### NotificationItem

`components/NotificationItem.tsx`

Individual notification item with read/unread state.

### NotificationList

`components/NotificationList.tsx`

Full list of user notifications.

### NotificationProvider

`components/NotificationProvider.tsx`

Context provider for notification state management.

### TicketActions

`components/TicketActions.tsx`

Action buttons for ticket management (update status, delete, etc.).

### TicketCard

`components/TicketCard.tsx`

Card display for individual ticket preview.

### TicketDetail

`components/TicketDetail.tsx`

Full ticket detail view with timeline, comments, attachments.

### TicketFilter

`components/TicketFilter.tsx`

Filter controls for ticket list (status, division, date range).

### TicketSearch

`components/TicketSearch.tsx`

Search input for tickets.

### TicketStatusBadge

`components/TicketStatusBadge.tsx`

Colored badge showing ticket status (PENDING, ON_PROGRESS, DONE).

### UserActions

`components/UserActions.tsx`

Action menu for user management (ban, unban, reset password, etc.).

### UserFilter

`components/UserFilter.tsx`

Filter controls for user list.

### UserSearch

`components/UserSearch.tsx`

Search input for users.

### UserTable

`components/UserTable.tsx`

Table displaying user list with role, division, status.

## Design Patterns

### Composition

Components use composition over inheritance. Complex components are built from smaller primitives.

### Props Interface

All components define TypeScript interfaces for props with JSDoc comments.

### State Management

- Local state: `useState`
- Side effects: `useEffect`
- Context: React Context API (NotificationProvider)
- Server state: TanStack Query (in page components)

### Styling

- Tailwind utility classes
- `cn()` utility from `clsx` + `tailwind-merge`
- No inline styles
- Variants via `class-variance-authority` (cva)

### Accessibility

- Semantic HTML
- ARIA attributes where needed
- Keyboard navigation support
- Focus management
- Color contrast compliance

## Component Conventions

1. One component per file
2. PascalCase naming
3. Export component as default
4. Props interface defined before component
5. Hooks at top of component
6. Event handlers prefixed with `handle` or `on`
7. Conditional rendering kept minimal
8. Loading/error states handled explicitly
