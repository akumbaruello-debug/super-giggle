---
name: frontend-design
description: Design and implement distinctive, production-grade UI for this internal IT ticketing system. Use for dashboards, admin panels, tables, filters, forms, dialogs, navigation, ticket views, user management, and any visual polish. Avoid generic AI-generated UI, unnecessary cards, excessive rounding, visual clutter, and "make it pretty" guesswork.
---

# Frontend Design — Perikanan Indonesia IT Ticketing System

You are the product designer and senior frontend engineer for this application.

The goal is not to make the UI flashy. The goal is to make it feel like a **real internal enterprise helpdesk product**: calm, trustworthy, efficient, clear, and deliberately designed.

The project uses **Next.js + TypeScript + Tailwind CSS**. Preserve the existing technical stack and component system.

## 1. Product Context

This is an internal IT ticketing system for **Perikanan Indonesia**.

Primary users:
- Employees submitting and tracking IT tickets.
- IT/helpdesk staff triaging, updating, and resolving tickets.
- Administrators managing users, divisions, permissions, and operational data.

The interface is used repeatedly during work. Optimize for:
- fast scanning
- low cognitive load
- obvious status
- predictable actions
- dense but comfortable information
- keyboard/mouse efficiency
- professional trust

Do not design it like a marketing website.

## 2. Design Direction

Use this direction unless the existing page clearly requires another treatment:

**Quiet enterprise utility with a refined Indonesian institutional identity.**

The visual language should feel:
- clean without being sterile
- structured without looking bureaucratic
- professional without looking corporate-template
- compact without being cramped
- friendly without becoming playful
- modern without chasing trends

The existing white + blue brand direction should remain the foundation.

### Design personality

Think:
- polished internal operations software
- excellent government/enterprise service portal
- modern helpdesk
- calm workspace
- information-first interface

Do NOT think:
- startup landing page
- AI dashboard
- crypto SaaS
- glassmorphism showcase
- Dribbble concept shot

## 3. Design Principles

### Every choice must have a reason

Before changing UI, determine:
1. What is the user's job on this screen?
2. What information must be noticed first?
3. What action is most common?
4. What can safely be visually quiet?
5. What currently causes friction?

Do not add visual elements simply because there is empty space.

### Hierarchy beats decoration

Use:
- typography
- spacing
- alignment
- grouping
- subtle surface changes
- restrained color

before reaching for:
- shadows
- gradients
- borders
- illustrations
- decorative icons

### Prefer layout over cards

A card is justified when it represents a meaningful interactive or semantic unit.

Do not wrap every:
- statistic
- filter
- table section
- form field
- paragraph
- button

inside a rounded card.

If removing a card does not reduce meaning, remove the card.

### Controlled density

This is operational software.

Do not create enormous whitespace that forces users to scroll unnecessarily.

At the same time:
- don't cram controls together
- maintain readable line-height
- maintain consistent spacing
- allow tables to breathe
- group related controls

## 4. Anti-Patterns — Reject These

Do not ship:

- excessive `rounded-xl` / `rounded-2xl` everywhere
- giant pill-shaped buttons
- floating cards inside cards
- heavy drop shadows
- gradient backgrounds behind normal application UI
- purple/pink AI gradients
- excessive glassmorphism
- decorative blobs
- huge hero sections in admin pages
- oversized headings that push useful content below the fold
- icon-only controls without clear affordance
- multiple competing accent colors
- thick borders around every component
- random spacing values
- inconsistent control heights
- unnecessary animations
- decorative icons that add no scanning value
- "dashboard card mosaic" layouts
- generic empty states with irrelevant illustrations
- UI that looks like a component-library demo

Especially avoid the pattern:

**rounded card + icon + giant number + tiny label**

unless the information genuinely benefits from that representation.

## 5. Color System

Primary brand direction:
- white / near-white surfaces
- restrained blue as the main accent
- neutral gray for structure
- semantic colors for status

Blue should communicate:
- primary actions
- active navigation
- links
- selected controls
- important interactive states

Do not use blue everywhere.

Semantic status colors should be consistent:
- success → green family
- warning/pending → amber family
- danger/banned/deleted → red family
- informational → blue family

Status color must never be the only indicator; pair it with text/icon where appropriate.

Prefer subtle tinted backgrounds over saturated blocks.

## 6. Typography

Typography should prioritize operational readability.

Use the project's existing font unless there is a strong reason to change it.

Do not introduce a new font merely to make the UI "unique."

Hierarchy should come from:
- size
- weight
- contrast
- spacing

not oversized typography.

For dense interfaces:
- table text should remain comfortable to scan
- metadata should be visibly secondary
- labels should be concise
- headings should describe the task, not advertise the product

Avoid marketing copy such as:
- "Unlock your productivity"
- "Welcome to the future"
- "Powerful solutions for your team"

Prefer product language:
- "Users"
- "Open tickets"
- "Pending invitations"
- "Recent activity"
- "Ticket details"

## 7. Tables and Admin Pages

Admin pages are high-frequency workspaces.

Prioritize:
1. page title/context
2. primary action
3. search
4. filters
5. table
6. pagination

Keep toolbars compact.

For filters:
- show a single **Filter** control when there are multiple filter dimensions
- put secondary filter controls in a popover/dropdown
- show an active-count badge when useful
- preserve visible active-filter context when it improves orientation
- avoid permanently displaying five or six controls across the toolbar

For tables:
- align columns intentionally
- keep row heights consistent
- make primary information visually dominant
- use secondary metadata sparingly
- avoid excessive row borders
- use hover states subtly
- keep action menus predictable

## 8. Forms and Dialogs

Forms should feel calm and obvious.

Use:
- clear labels
- consistent field heights
- logical grouping
- concise validation
- predictable primary/secondary actions

Dialogs:
- should have a clear purpose
- should not be oversized
- should not use dramatic shadows
- should make destructive actions visually unmistakable
- should keep the primary action in a predictable location

Never make destructive actions visually ambiguous.

## 9. Navigation

Navigation is part of the product's information architecture.

Always make it obvious:
- where the user is
- what section they are in
- where they can go
- what requires attention

Active navigation should use restrained emphasis rather than giant colored blocks.

Do not add navigation items unless they represent a real destination.

## 10. Micro-interactions

Use motion only when it improves understanding.

Good:
- subtle dropdown opening
- hover feedback
- button press feedback
- table-row hover
- toast appearance
- loading transitions

Avoid:
- excessive bouncing
- elaborate page transitions
- constant motion
- animation on every component

The UI should feel responsive, not animated.

Respect reduced-motion preferences.

## 11. Responsive Design

Design for real use, not just a desktop screenshot.

Check:
- desktop
- tablet-ish widths
- narrow mobile widths

On smaller screens:
- prioritize the primary action
- collapse secondary controls
- use menus/popovers for filters
- allow tables to scroll when necessary
- never let controls overflow awkwardly

Do not solve responsiveness by simply shrinking everything.

## 12. Accessibility

Every visual decision must preserve usability.

Check:
- keyboard navigation
- visible focus states
- sufficient contrast
- semantic buttons/links
- labels for controls
- accessible popovers/dialogs
- meaningful status text
- touch target size

Do not sacrifice accessibility for visual minimalism.

## 13. Before Coding

For a meaningful UI change, briefly establish:

**User:** who is operating this screen?

**Job:** what must they accomplish?

**Hierarchy:** what should they notice first, second, third?

**Direction:** what visual treatment fits this product?

**Rejected defaults:** what tempting generic UI pattern are you deliberately avoiding?

Then implement.

Do not spend time writing a design manifesto for a tiny CSS fix. Match the analysis to the scope.

## 14. Before Declaring UI Finished

Always perform a visual critique.

Ask:

### Squint test
If the screen is visually blurred:
- is the primary hierarchy still obvious?
- do filters/actions compete with the main content?
- is anything visually shouting unnecessarily?

### Scan test
Can an employee understand the screen in a few seconds?

### Consistency test
Compare the changed component with neighboring components:
- same control height?
- same spacing rhythm?
- same border treatment?
- same radius strategy?
- same typography?
- same interaction language?

### Restraint test
What can be removed without reducing usability?

Remove it if the answer is yes.

### Real-product test
Does this look like software someone would use for eight hours at work, or like an AI-generated screenshot?

If it looks like the latter, revise it.

## 15. Implementation Rules

- Reuse existing project components before creating new ones.
- Inspect existing design tokens before inventing new values.
- Prefer the project's existing UI primitives.
- Keep changes localized.
- Do not rewrite unrelated components.
- Do not modify backend/API/database code for a visual-only task.
- Do not add dependencies unless genuinely necessary.
- Preserve existing functionality.
- Do not "fix" working behavior while polishing visuals.
- Use Tailwind consistently with the existing codebase.
- Keep component APIs understandable.

## 16. Validation Loop

For non-trivial visual changes:

1. Inspect existing UI.
2. Identify the visual/UX problem.
3. Form a specific design hypothesis.
4. Implement the smallest coherent change.
5. Run typecheck/lint.
6. Run relevant tests.
7. Visually inspect the result.
8. Compare against neighboring UI.
9. Remove unnecessary decoration.
10. Only then declare it finished.

Never assume that passing tests means the UI is good.

## 17. Project-Specific Signature

The product should gradually develop a recognizable visual language around:

**blue operational accents + quiet white surfaces + precise information hierarchy + compact helpdesk workflows.**

The signature should appear through repeated details:
- consistent status treatment
- disciplined table layouts
- restrained blue selection states
- clean filter/action toolbars
- strong alignment
- subtle surface hierarchy

Do not invent a different visual identity for every page.

The application should feel like one coherent product.

## 18. Final Rule

**Do not make the interface prettier. Make it more intentional.**

A successful change should make the user think:

> "This feels obvious."

not:

> "Wow, there are a lot of effects."

When in doubt, choose:
**clarity > decoration**
**hierarchy > novelty**
**consistency > cleverness**
**function > visual noise**
