# PocketFix - Demo Video Script (3-5 Minutes)

**[0:00 - 0:30] Introduction & Problem**
*Visual: Title slide / Presenter face to camera*
"Hi everyone, we built PocketFix. In developing markets, the informal service economy—like finding a plumber or an AC technician—is broken. You rely on WhatsApp groups, deal with high cancellation rates, and if a provider bails on you, you're back to square one. Platforms exist, but they are just passive directories. We wanted to build an active, intelligent orchestrator using Google Antigravity and Gemini."

**[0:30 - 1:15] Customer Request & Intent Extraction**
*Visual: Split screen. Left side: Customer App. Right side: Provider App (empty state).*
"Let's look at the customer experience. Instead of scrolling through endless forms, I just type what I need in natural language. *[Type: 'My AC is leaking water and needs fixing urgently!']*
"In the background, our IntentAgent powered by Gemini 2.5 Flash parses this unstructured text into a strict JSON schema, extracting the service category ('ac_repair') and flagging the urgency."

**[1:15 - 2:00] Matching & Booking (The Happy Path)**
*Visual: Customer matching screen -> Book -> Provider receives notification.*
"Instantly, our MatchingAgent queries Firebase, calculates geospatial distances, and runs a multidimensional ranking algorithm weighing ratings, cancellation history, and distance. It presents the top choices. 
I'll tap 'Book Now' on Ali AC Services. 
Over on the right, the Provider app instantly receives the dispatched request via real-time Firestore listeners. The provider taps 'Accept', then 'Start Travel', and finally 'Complete Job'. On the left, the customer tracking screen updates live without any page reloads."

**[2:00 - 3:00] The Agentic Fallback (Handling Failure)**
*Visual: Customer creates new booking. Provider receives it and taps 'Decline'.*
"That was the happy path. But what makes PocketFix truly 'agentic' is how it handles failure. Watch what happens when I request a plumber, but the provider taps 'Decline'.
*[Provider taps Decline]*
"In a traditional app, the customer gets an apology and has to search again. But here, our Orchestrator intercepts the decline and invokes the ConflictResolutionAgent. It instantly excludes the declined provider, silently re-runs the matching algorithm, and dispatches the job to the *next* best provider. The customer's UI seamlessly transitions to 'Reassigning Provider...' and recovers autonomously."

**[3:00 - 3:45] Under the Hood (Agent Traces)**
*Visual: Tap the 'Logs' button to open the Agent Trace Screen.*
"To prove this isn't hardcoded magic, let's look at the live Agent Traces. Every autonomous decision our backend makes is permanently logged. You can see the blue IntentAgent extracting the JSON. You can see the green MatchingAgent ranking the providers. And right here, the orange ConflictResolutionAgent detailing exactly *why* it bypassed the first provider and selected the fallback."

**[3:45 - 4:00] Closing Impact**
*Visual: Presenter face to camera / Team slide.*
"With PocketFix and Google Antigravity, we aren't just matching users; we are orchestrating reliability in an inherently unreliable market. Thank you."
