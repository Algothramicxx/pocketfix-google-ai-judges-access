# DESIGN.md
Design System for Service Marketplace Platform  
Optimized for Google Stitch / IDX

---

# 1. DESIGN PRINCIPLES

• Clean, modern, trustworthy  
• Mobile-first, scalable to web  
• Low cognitive load  
• Accessible & readable  
• Friendly but professional

Primary UX goals:
- Fast booking
- Clear job management
- Trust through visual consistency

---

# 2. VISUAL IDENTITY

## Color Palette

### Primary
Primary-500: #2563EB  (Main brand blue)
Primary-600: #1D4ED8  (Hover)
Primary-700: #1E40AF  (Active)

### Secondary
Secondary-500: #10B981 (Accent / success highlights)
Secondary-600: #059669

### Surface & Background
Background: #F9FAFB
Surface: #FFFFFF
Surface-Alt: #F3F4F6
Border: #E5E7EB

### Text Colors
Text-Primary: #111827
Text-Secondary: #6B7280
Text-Inverse: #FFFFFF

### Semantic Colors
Success: #16A34A
Error: #DC2626
Warning: #F59E0B
Info: #0EA5E9

---

# 3. TYPOGRAPHY

## Font Families

Headings: Inter / SF Pro Display / System Sans  
Body: Inter / Roboto / System Sans

## Type Scale

| Token | Size | Weight | Usage |
|------|------|--------|------|
| H1 | 32px | 700 | Page titles |
| H2 | 24px | 600 | Section headers |
| H3 | 20px | 600 | Card titles |
| H4 | 18px | 500 | Subsections |
| Body-LG | 16px | 400 | Default text |
| Body | 14px | 400 | Secondary text |
| Caption | 12px | 400 | Labels |

Line height: 1.4–1.6 for readability

---

# 4. DESIGN TOKENS

## Spacing Scale (8pt grid)

| Token | Value |
|------|------|
| space-1 | 4px |
| space-2 | 8px |
| space-3 | 12px |
| space-4 | 16px |
| space-5 | 20px |
| space-6 | 24px |
| space-8 | 32px |
| space-10 | 40px |
| space-12 | 48px |

---

## Border Radius

| Token | Value |
|------|------|
| radius-sm | 6px |
| radius-md | 10px |
| radius-lg | 16px |
| radius-xl | 24px |
| radius-full | 999px |

---

## Elevation / Shadows

| Token | Value |
|------|------|
| shadow-sm | 0 1px 2px rgba(0,0,0,0.05) |
| shadow-md | 0 4px 10px rgba(0,0,0,0.08) |
| shadow-lg | 0 10px 25px rgba(0,0,0,0.12) |

---

# 5. COMPONENT SPECIFICATIONS

---

## 5.1 Buttons

### Sizes
Height: 44px (mobile tap friendly)  
Min width: 120px  
Padding: 0 16px

### Variants

**Primary Button**
- Background: Primary-500
- Text: White

States:
- Hover: Primary-600
- Active: Primary-700
- Disabled: #93C5FD

**Secondary Button**
- Background: Surface-Alt
- Border: 1px solid Border
- Text: Text-Primary

**Danger Button**
- Background: Error
- Text: White

---

## 5.2 Input Fields

Height: 48px  
Padding: 12px 16px  
Radius: radius-md

States:
- Default: Border color Border
- Focus: Border Primary-500 + glow shadow
- Error: Border Error
- Disabled: Background Surface-Alt

Labels: 12px Caption above field

---

## 5.3 Cards

Used for:
- Services
- Providers
- Bookings
- Earnings widgets

Style:
- Background: Surface
- Radius: radius-lg
- Shadow: shadow-md
- Padding: 16–20px

Card spacing: 16px vertical grid

---

## 5.4 Navigation

### Bottom Tab Bar (Mobile)
Height: 64px  
Icons: 24px line icons  
Active color: Primary-500  
Inactive: Text-Secondary

Tabs:
Customer App:
- Home
- Bookings
- Messages
- Profile

Provider App:
- Dashboard
- Jobs
- Earnings
- Profile

---

## 5.5 Status Chips

| Status | Color |
|------|------|
| Pending | Warning |
| Confirmed | Info |
| In Progress | Primary |
| Completed | Success |
| Cancelled | Error |

Rounded pill shape, 12px font.

---

# 6. INTERACTION PATTERNS

Animation style:
**Snappy 200ms ease-in-out**

Microinteractions:
- Button press scale: 0.97
- Card hover lift: shadow-md → shadow-lg
- Screen transitions: slide-in 250ms

Loading states:
- Skeleton loaders
- Spinner for blocking actions

---

# 7. RESPONSIVENESS RULES

## Mobile (Primary Target)
• Single column layout  
• Bottom navigation  
• Large tap targets (44px)

## Tablet
• 2-column grids  
• Side panels for filters

## Desktop
• Sidebar navigation  
• Max content width: 1200px  
• Multi-column dashboards

---

# 8. ACCESSIBILITY

• Minimum contrast ratio 4.5:1  
• Tap targets ≥ 44px  
• Support dynamic text scaling  
• Labels on all inputs  
• Icons paired with text where possible

---

# 9. IMPLEMENTATION GUIDELINES

Use CSS variables / Tailwind tokens.

Example token mapping:

:root {
  --color-primary: #2563EB;
  --color-bg: #F9FAFB;
  --radius-md: 10px;
  --shadow-md: 0 4px 10px rgba(0,0,0,0.08);
}

Tailwind extension example:
theme.extend.colors.primary = '#2563EB';

Use reusable components:
- Button
- Card
- Input
- StatusChip
- Modal
- BottomNav

Consistency rules:
• Always use tokens — never hardcode colors  
• Use spacing scale strictly  
• Reuse components before creating new ones

---

END OF DESIGN SYSTEM