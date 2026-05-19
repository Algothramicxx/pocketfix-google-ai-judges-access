# PocketFix Presenter Demo Notes

Use this guide while recording your video or presenting live to judges.

## Setup Before Presenting
1. Terminal 1: `npm run demo:start` (Ensure Firebase and Expo are fully booted).
2. Terminal 2: `npm run demo:init` (Ensure "Successfully seeded providers!" is printed).
3. Open two Simulator windows side-by-side:
   - **Left Window (Customer)**: Tap `Customer` -> Tap `Send OTP`.
   - **Right Window (Provider)**: Tap `Provider` -> Tap `Send OTP`.

---

## Act 1: The Happy Path

**Action (Customer):**
- In the text box, type: `"Need AC repair urgently!"`
- Tap the `->` send button.

**Expected Result:**
- Loading spinner appears.
- Bot replies: "I understood you need ac repair..."
- Screen navigates to **Best Matches**.

**Action (Customer):**
- Tap **Book Now** on the first provider (e.g., Ali AC Services).

**Expected Result:**
- Customer screen navigates to Tracking ("Waiting for AI Dispatch").
- Provider screen instantly updates to show an active "AC Repair" card.
- Toast notification appears: "New Job Request".

**Action (Provider):**
- Tap **Accept Job**. (Customer UI updates to "Provider is reviewing").
- Tap **Start Travel**. (Customer UI updates to "Provider is on the way").
- Tap **Start Job**. (Customer UI updates to "Job is in progress").
- Tap **Complete Job**. (Customer UI updates to "Job completed", Review button appears).

---

## Act 2: The Agentic Fallback (Decline)

**Action (Customer):**
- Restart the app or navigate back to Chat.
- Type: `"Need a plumber"` -> Send -> Tap **Book Now** on "Reliable Plumbers".

**Expected Result:**
- Provider receives the plumbing request.

**Action (Provider):**
- Tap **Decline**.

**Expected Result:**
- Provider screen clears (Active requests disappear).
- Customer screen briefly shows **Reassigning Provider...** (orange spinner).
- Wait ~2 seconds.
- A **new** provider receives the request (if testing with multiple provider accounts, or just point out the Customer UI switching back to "Waiting/Dispatched" as the backend finds someone else).
- *Narrator Note: Point out that the system recovered without any human support agent stepping in.*

---

## Act 3: Proving the Architecture (Traces)

**Action (Either Device):**
- Tap the **Logs** button in the top right header.

**Expected Result:**
- The `AgentTraceScreen` opens.
- Point out the specific colored tags to the judges:
  - 🔵 `[IntentAgent]` showing the JSON `{service: "plumbing"}`.
  - 🟠 `[ConflictResolutionAgent]` showing `Provider declined. Initializing fallback workflow.`
  - 🟡 `[Orchestrator]` showing state transitions.
  
*Finish the presentation on this screen.*
