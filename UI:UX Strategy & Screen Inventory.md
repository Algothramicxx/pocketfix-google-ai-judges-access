Below is the **complete consolidated UI/UX Strategy & Screen Inventory Document** (Customer + Provider + Auth).
You can replace the previous UX doc with this version.

---

# UI/UX STRATEGY & SCREEN INVENTORY

**Product:** AI Service Orchestrator
**Platforms:** Mobile First (Primary) + Responsive Web
**Apps:** Customer App + Provider App

---

# 1. UX VISION

## Experience Principles

1. **Conversational First** — Users talk instead of filling forms
2. **Fast Decisions** — Reduce steps and thinking time
3. **Trust & Transparency** — Show reasoning and pricing clearly
4. **One-Tap Actions** — Especially for providers on the move
5. **Mobile-First Simplicity** — Designed for WhatsApp-era users

---

# 2. DESIGN SYSTEM SUMMARY

(References DESIGN.md)

* Blue = trust & action
* Teal = AI intelligence
* White surfaces = clarity
* Card-based layouts
* Large touch targets (44px+)

---

# 3. INFORMATION ARCHITECTURE

---

## Dual App Ecosystem

```
ENTRY
 └── Role Selection
      ├── Customer App
      │     ├── Chat Home
      │     ├── Provider Results
      │     ├── Booking Flow
      │     ├── My Bookings
      │     └── Profile
      │
      └── Provider App
            ├── Dashboard
            ├── Booking Requests
            ├── Active Job
            ├── Schedule
            ├── Earnings
            └── Profile
```

---

# 4. AUTHENTICATION SCREENS

---

## SCREEN A1 — Role Selection

### Objective

Help user choose account type quickly.

### Key UI Elements

* Customer card (icon + text)
* Provider card
* “Continue” CTA

### Interactions

Tap card → highlight → continue.

### UX Logic

Clear separation prevents confusion later.

---

## SCREEN A2 — Phone Number Entry

### Elements

* Country code picker
* Phone input
* Send OTP button

### Interaction

Tap send → loading → OTP screen.

---

## SCREEN A3 — OTP Verification

### Elements

* 6-digit OTP boxes
* Resend OTP timer
* Verify button

### UX Logic

Familiar WhatsApp-style flow → low friction.

---

## SCREEN A4 — Basic Profile Setup (Customer)

Fields:

* Name
* Default address

Redirect → Chat Home.

---

# 5. CUSTOMER APP SCREENS

---

## SCREEN C1 — Chat Home (CORE SCREEN)

### Objective

Allow natural language service request.

### Key Elements

* Chat message list
* Input field
* Voice input button
* Suggested prompts chips

### Interactions

Send message → AI typing animation → response.

### UX Logic

Form-less interaction lowers cognitive load.

---

## SCREEN C2 — Intent Confirmation Card

### Objective

Confirm extracted request details.

Elements:

* Service type
* Location
* Time
* Edit buttons
* Confirm CTA

---

## SCREEN C3 — Provider Results

### Objective

Show ranked providers.

### Elements

* Provider cards list
* Sorting badge (“Best Match”)
* Reasoning explanation

---

## SCREEN C4 — Provider Profile

### Elements

* Photo/avatar
* Ratings
* Reviews summary
* Available slots
* Book button

---

## SCREEN C5 — Price Breakdown

### Elements

* Base price
* Distance fee
* Urgency fee
* Total price
* Confirm booking CTA

---

## SCREEN C6 — Booking Confirmation

### Elements

* Success animation
* Appointment details
* Reminder confirmation

---

## SCREEN C7 — Live Status Timeline

Stages:
Confirmed → En route → In progress → Completed

---

## SCREEN C8 — Feedback & Rating

Elements:

* Star rating
* Comment field
* Submit button

---

## SCREEN C9 — My Bookings

Tabs:

* Upcoming
* Past

---

## SCREEN C10 — Customer Profile

Elements:

* Saved addresses
* Logout

---

# 6. PROVIDER APP SCREENS

---

## SCREEN P1 — Provider Onboarding

### Elements

* Profile photo upload
* Service categories multi-select
* Radius slider
* Working hours calendar
* Base pricing field

---

## SCREEN P2 — Provider Dashboard (HOME)

### Objective

Daily overview.

Elements:

* Online/offline toggle
* Today’s jobs timeline
* Earnings today card
* Upcoming bookings list

---

## SCREEN P3 — New Booking Request (CRITICAL)

### Elements

* Service type
* Distance
* Time slot
* Earnings estimate
* Countdown timer
* Accept / Decline buttons

---

## SCREEN P4 — Active Job Screen

### Elements

* Customer info
* Map button
* Status buttons:

  * Start travel
  * Start job
  * Complete job

---

## SCREEN P5 — Schedule & Availability

Weekly calendar grid
Toggle availability slots.

---

## SCREEN P6 — Earnings & Performance

Charts:

* Weekly earnings
* Completion rate
* Rating score

---

## SCREEN P7 — Provider Profile & Settings

* Edit services
* Service radius
* Logout

---

# 7. KEY USER FLOWS

---

## Customer Booking Flow

Login → Chat → Confirm intent → View providers → Select → Price → Book → Track → Rate

---

## Provider Job Flow

Login → Receive request → Accept → Travel → Start → Complete → Earn

---

# 8. WIREFRAMES — CRITICAL SCREENS

---

## Wireframe 1 — Chat Home

```
[Header]
What service do you need today?

[Chat messages]

[Input field] [Mic]
```

---

## Wireframe 2 — Provider Results

```
Best Matches Near You

[Provider Card]
Rating ⭐ 4.8
Distance 2km
Reason: Closest & available
[View Profile]
```

---

## Wireframe 3 — Provider Dashboard

```
Good Morning Ali 👋 [Online Toggle]

Today’s Jobs
10:00 AC Repair
1:00 Plumbing

Earnings Today
PKR 8,500
```

---

# 9. UX SUMMARY

This experience delivers:

* Conversational booking for customers
* One-tap job management for providers
* Clear, transparent marketplace flows

---

**END OF UI/UX DOCUMENT**
