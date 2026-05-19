

# USER STORY MAP

---

# EPIC 1 — Authentication & Account Creation

## 1.1 Sign Up (Customer)

**User Story**
As a new customer, I want to create an account so that I can book services and manage my requests.

**Acceptance Criteria**

* Given I open the app

* When I tap “Sign Up”

* Then I can register via email, phone, or Google/Apple

* Given I submit valid details

* Then I receive OTP/email verification

**Priority:** High
**Technical Notes:** Auth API, OTP service, social login SDK

---

## 1.2 Sign Up (Service Provider)

**User Story**
As a service provider, I want to register and submit my business details so that I can start receiving jobs.

**Acceptance Criteria**

* Given I choose “Join as Provider”
* When I complete business profile and upload documents
* Then my account is sent for admin verification

**Priority:** High
**Technical Notes:** Document upload storage, KYC verification workflow

---

## 1.3 Login

**User Story**
As a returning user, I want to log in quickly so that I can access my account.

**Acceptance Criteria**

* Given I enter correct credentials

* Then I am redirected to dashboard

* Given I forget password

* Then I can reset via OTP/email

**Priority:** High
**Technical Notes:** JWT/session auth

---

# EPIC 2 — User Onboarding & Profile

## 2.1 Complete Profile

**User Story**
As a customer, I want to add my address and preferences so that booking becomes faster.

**Acceptance Criteria**

* Given I access profile
* When I add address
* Then it is saved for future bookings

**Priority:** High
**Technical Notes:** User profile DB schema

---

## 2.2 Provider Profile Setup

**User Story**
As a provider, I want to add services, pricing, and availability so customers can find me.

**Acceptance Criteria**

* Given provider dashboard
* When provider adds services & price
* Then services appear in marketplace

**Priority:** High
**Technical Notes:** Service catalog API

---

# EPIC 3 — Service Discovery (Customer App)

## 3.1 Browse Services

**User Story**
As a customer, I want to browse available services so I can find what I need quickly.

**Acceptance Criteria**

* Given I open home
* Then I see service categories

**Priority:** High
**Technical Notes:** Category API

---

## 3.2 Search Services

**User Story**
As a customer, I want to search services so I can find providers faster.

**Acceptance Criteria**

* Given I search keyword
* Then relevant services appear

**Priority:** High
**Technical Notes:** Search indexing

---

## 3.3 View Provider Profile

**User Story**
As a customer, I want to view provider ratings and reviews so I can trust my booking.

**Acceptance Criteria**

* Given provider page
* Then I see ratings, portfolio, reviews

**Priority:** High
**Technical Notes:** Reviews DB

---

# EPIC 4 — Booking & Scheduling

## 4.1 Create Booking Request

**User Story**
As a customer, I want to request a service so a provider can accept the job.

**Acceptance Criteria**

* Given booking form
* When I select date/time and submit
* Then request is sent to provider

**Priority:** High
**Technical Notes:** Booking API + notifications

---

## 4.2 Provider Accept/Reject Job

**User Story**
As a provider, I want to accept or reject requests so I can manage workload.

**Acceptance Criteria**

* Given new request notification
* When provider accepts
* Then booking becomes confirmed

**Priority:** High
**Technical Notes:** Real-time notifications

---

## 4.3 Booking Status Tracking

**User Story**
As a customer, I want to track booking status so I know service progress.

**Acceptance Criteria**

* Status updates: Pending → Confirmed → In Progress → Completed

**Priority:** High
**Technical Notes:** Status state machine

---

# EPIC 5 — Payments

## 5.1 Pay for Service

**User Story**
As a customer, I want to pay digitally so transactions are secure.

**Acceptance Criteria**

* Given checkout screen
* Then I can pay via card/wallet

**Priority:** High
**Technical Notes:** Payment gateway integration

---

## 5.2 Provider Earnings Dashboard

**User Story**
As a provider, I want to track earnings so I can monitor income.

**Acceptance Criteria**

* Given earnings screen
* Then I see daily/weekly/monthly income

**Priority:** High
**Technical Notes:** Financial analytics API

---

# EPIC 6 — Reviews & Ratings

## 6.1 Leave Review

**User Story**
As a customer, I want to rate the service so I can share feedback.

**Acceptance Criteria**

* Given service completed
* Then review prompt appears

**Priority:** Medium
**Technical Notes:** Review submission API

---

## 6.2 Provider Feedback

**User Story**
As a provider, I want customer ratings so I can build credibility.

**Acceptance Criteria**

* Reviews appear on provider profile

**Priority:** Medium

---

# EPIC 7 — Notifications & Messaging

## 7.1 Real-time Notifications

**User Story**
As a user, I want instant updates so I never miss booking updates.

**Acceptance Criteria**

* Push notifications for booking events

**Priority:** High
**Technical Notes:** Firebase/OneSignal

---

## 7.2 In-App Chat

**User Story**
As a customer and provider, I want to chat so I can clarify job details.

**Acceptance Criteria**

* Real-time messaging
* File/image support

**Priority:** Medium
**Technical Notes:** WebSocket chat service

---

# EPIC 8 — Provider Job Management

## 8.1 Manage Availability

**User Story**
As a provider, I want to set working hours so I receive relevant bookings.

**Acceptance Criteria**

* Calendar scheduling available

**Priority:** High
**Technical Notes:** Calendar API

---

## 8.2 Job History

**User Story**
As a provider, I want to view past jobs so I can track work history.

**Acceptance Criteria**

* Completed jobs list visible

**Priority:** Medium

---

# EPIC 9 — Admin & Moderation (Future)

## 9.1 Approve Providers

**User Story**
As an admin, I want to verify providers so platform stays trustworthy.

**Acceptance Criteria**

* Admin dashboard with approve/reject

**Priority:** Low (MVP+)

---

# PRIORITY SUMMARY

**High (MVP):**

* Auth & onboarding
* Service browsing & booking
* Provider job acceptance
* Payments
* Notifications
* Earnings dashboard

**Medium (Phase 2):**

* Chat
* Reviews
* Job history

**Low (Future):**

* Admin moderation tools

---

