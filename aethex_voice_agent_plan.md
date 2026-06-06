# Aethex Voice AI Agent Implementation Plan

This plan outlines the end-to-end integration of the Aethex Voice AI into the Omnatal patient app. Because the Aethex system requires an API key, we will proxy the secure connection through your FastAPI backend to the mobile app via WebRTC.

## 📦 Prerequisites & Clarifications Needed
1. **WebRTC on React Native:** The Aethex docs use standard HTML5 WebRTC. Since this is an Expo Android app, we will need to install `react-native-webrtc` and the `@config-plugins/react-native-webrtc` Expo plugin. **Note:** Adding this will require you to run another `eas build` after installation.
2. **Aethex API Key:** Do you already have an `AETHEX_API_KEY` generated from their dashboard?
3. **Data Extraction:** Instead of having the AI verbally "say" a JSON block (which would sound awkward to the patient), we can either:
   - Provide a "Tool" (`submit_assessment`) to the Aethex agent that it invokes silently with the JSON data when the check-in is done.
   - Simply wait for the call to end, fetch the raw transcript from Aethex, and pass it to a background LLM task on our backend to generate the JSON. 
   **Recommendation:** The background LLM task is easier to implement immediately, while Tools provide a cooler real-time experience.

---

## ✅ Phase 1: Agent Setup & Prompt Engineering
- [x] Update `omnatalChatPrompt.ts` to instruct the agent on its conversational tone (warm, empathetic, concise) without asking it to output JSON verbally.
- [x] Run a one-off script to hit `POST /agents` on Aethex with:
  - `system_prompt`: The Omnatal prompt.
  - `voice_id`: A warm female voice (e.g., Nigerian/African dialect capable, if available in Aethex's catalog).
  - `recording_enabled`: true
  - `transcription_enabled`: true
- [x] Save the returned `AGENT_ID` into the backend `.env` file.

## ✅ Phase 2: Backend WebRTC Proxy
- [x] Create `backend/app/routers/voice.py`.
- [x] Implement `POST /voice/connect`:
  - Calls `https://api.aethexai.com/api/v1/conversation/connect` with the `AGENT_ID`.
  - Returns `session_id` and `ice_config` to the frontend.
- [x] Implement `POST /voice/offer`:
  - Receives the SDP offer from the frontend.
  - Proxies to Aethex and returns the SDP answer.
- [x] Update `backend/app/main.py` to include the new `voice` router.

## ✅ Phase 3: Frontend WebRTC Integration
- [ ] Install dependencies: `pnpm add react-native-webrtc` and `@config-plugins/react-native-webrtc`.
- [x] Update `app.json` with necessary microphone permissions.
- [x] Update `frontend/services/voiceService.ts` to remove the mock and hit our new backend proxy.
- [x] Refactor the UI in `voice-checkin.tsx` to handle the `RTCPeerConnection` lifecycle:
  - Start Call -> Get Session -> Request Mic -> Create Offer -> Set Remote Answer.
  - Map `audioEl.srcObject` to the incoming remote audio stream.

## ✅ Phase 4: Post-Call Processing
- [x] Implement `POST /voice/{session_id}/finalize` on the backend.
  - Triggered by the mobile app when the call ends.
  - The backend polls `GET /conversations/{session_id}/transcript` until ready.
  - Parses the transcript and saves a `Checkin` record to PostgreSQL with the structured symptom data.
