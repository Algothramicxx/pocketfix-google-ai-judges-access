
# PRODUCT REQUIREMENTS DOCUMENT (PRD)

**Product:** AI Service Orchestrator for Informal Economy
**Platform:** Google Antigravity Agentic System + Mobile App (Primary)
**Version:** Final Consolidated PRD

---

# 1. Executive Summary

## Problem

In Pakistan and many emerging markets, the informal service economy (plumbers, electricians, tutors, beauticians, technicians) operates mainly through:

* WhatsApp messages
* Phone calls
* Personal referrals

This causes:

* Inefficient service matching
* Missed job opportunities
* No automation or scheduling
* Lack of trust and transparency
* Poor customer experience

At the same time, customers struggle to:

* Find reliable providers quickly
* Check availability in real time
* Book services confidently

## Solution

Build an **Agentic AI Service Orchestrator** that automates the complete lifecycle of a service request:

**Request → Understand → Match → Recommend → Book → Follow-up → Feedback**

The system will use **Google Antigravity** to orchestrate multi-agent workflows and simulate real-world booking and scheduling.

This product becomes a **two-sided AI marketplace**:

* Customer App → request & track services
* Provider App → accept & complete jobs

---

# 2. Product Goals

### Business Goals

* Digitize the informal services market
* Increase successful service matches
* Improve provider job utilization
* Demonstrate agentic AI workflows end-to-end

### User Goals

Customers:

* Find trusted providers quickly
* Book services in seconds
* Get reminders and updates

Providers:

* Receive consistent job requests
* Manage schedule automatically
* Build reputation and earnings visibility

---

# 3. Target Audience & Personas

## Persona 1 — Busy Urban Customer

Needs quick and reliable services without hassle.

## Persona 2 — Non-Tech Household User

Prefers chat-based interaction over forms.

## Persona 3 — Time-Sensitive User

Needs urgent same-day services.

## Persona 4 — Independent Service Provider

Freelancer seeking stable work and scheduling support.

---

# 4. Authentication & Account Management

## Account Types

* Customer Account
* Provider Account

Primary login method: **Phone OTP**

### Customer Signup Flow

1. Role selection → Customer
2. Phone number → OTP verification
3. Basic profile → Name + Address
4. Redirect → Chat Home

### Provider Signup Flow

1. Role selection → Provider
2. Phone OTP verification
3. Provider onboarding (services, radius, hours, pricing)
4. Redirect → Provider Dashboard

---

# 5. Functional Requirements (MoSCoW)

## MUST HAVE (Core MVP)

### Authentication

* Role selection
* Phone OTP login/signup
* Session persistence
* Logout

### AI Service Request

* Multilingual input (Urdu, Roman Urdu, English)
* Intent extraction (service, location, time)
* Intent confirmation

### Provider Discovery

* Nearby provider search
* Matching and ranking engine
* Explainable recommendations

### Pricing & Booking

* Dynamic price breakdown
* Time slot selection
* Booking simulation + confirmation

### Follow-up Automation

* Reminder notifications
* Status updates timeline

### Feedback & Disputes

* Rating system
* Complaint flow
* Refund/reschedule simulation

### Provider App

* Provider onboarding
* Receive/accept/reject jobs
* Calendar management
* Status updates (travel/start/complete)
* Earnings tracking
* Reputation score

### Agentic Workflow (Mandatory)

* Multi-agent reasoning pipeline
* Planning → Decision → Action → Follow-up
* Logs and traceability

---

## SHOULD HAVE

* Voice input
* Workload balancing suggestions
* Peak demand insights
* Booking history

---

## COULD HAVE

* Advanced analytics dashboard
* Social login

---

# 6. Non-Functional Requirements

| Area           | Requirement                      |
| -------------- | -------------------------------- |
| Performance    | Booking workflow < 10 sec        |
| Matching Speed | Provider results < 5 sec         |
| Security       | OTP expiry 2 min                 |
| Reliability    | No double booking                |
| Availability   | 99% uptime (prototype simulated) |
| Accessibility  | WCAG contrast compliance         |

---

# 7. Customer User Flow (End-to-End)

1. Signup/Login
2. Chat service request
3. AI extracts intent
4. User confirms details
5. Providers ranked & shown
6. User selects provider
7. Price breakdown shown
8. Booking simulated
9. Reminder scheduled
10. Live service updates
11. Feedback submitted

---

# 8. Provider User Flow (End-to-End)

### Provider Onboarding

Signup → Profile → Services → Radius → Hours → Pricing

### Receive Job

Booking request → Accept/Reject → Calendar update

### Execute Job

Reminder → Travel → Start → Complete

### After Job

Earnings update → Rating update → Reputation score

---

# 9. Screens Inventory (High Level)

## Customer App

* Role selection
* Phone login & OTP
* Chat home
* Intent confirmation
* Provider list
* Provider profile
* Price breakdown
* Booking confirmation
* Live status
* Feedback & dispute
* My bookings
* Profile

## Provider App

* Provider onboarding
* Dashboard
* Booking request
* Active job
* Schedule calendar
* Earnings & performance
* Provider profile/settings

---

# 10. Agentic System Requirements (Google Antigravity)

System must demonstrate:

* Multi-agent orchestration
* Tool usage (Maps / APIs / mock DB)
* Reasoning logs
* Booking simulation
* Notification simulation

---

# 11. Success Metrics (KPIs)

## Customer Metrics

* Booking success rate ≥ 70%
* Booking time < 60 seconds
* User satisfaction ≥ 4.5★
* Repeat usage rate ≥ 40%

## Provider Metrics

* Acceptance rate ≥ 80%
* Job completion rate ≥ 90%
* Cancellation rate < 10%

## System Metrics

* Matching accuracy ≥ 85%
* Agent workflow success ≥ 95%

---

# 12. Constraints & Submission Compliance

This PRD strictly follows challenge requirements:

✔ Uses Google Antigravity as orchestrator
✔ Demonstrates multi-agent reasoning
✔ Simulates booking end-to-end
✔ Includes mobile app prototype
✔ Includes reasoning logs requirement
✔ Uses mock data (no sensitive data)

---

# FINAL SUMMARY

This product delivers a **complete agentic AI marketplace prototype** that:

* Automates service booking lifecycle
* Supports both customers and providers
* Demonstrates real-world AI orchestration
* Meets all submission and evaluation criteria

---

**END OF PRD**
