# Agora Live Monitoring - Implementation Plan

## Overview
Implement real-time video monitoring for Super Admin/Admin to watch students during exams using Agora RTC (Real-Time Communication). Admins will join student exam channels as audience members to monitor their video feeds.

## Backend API Endpoints (Already Available)

### 1. Get Active Students
- **Endpoint:** `GET /proctor/active`
- **Purpose:** Fetch all students currently taking exams with their Agora channel information
- **Response:** Array of active exam sessions with channelName, studentId, examId, status

### 2. Get Admin Agora Token
- **Endpoint:** `POST /proctor/admin-token`
- **Body:** `{ channelName: "exam_..." }`
- **Purpose:** Get Agora token for admin to join student's channel as viewer/audience
- **Response:** `{ token, channelName }`

## Proposed Changes

### 1. API Layer Updates

#### [MODIFY] [proctor.api.js](file:///e:/superadmin-Marvellous/Frontend/src/api/proctor.api.js)
Add two new API methods:
- `getActiveStudents()` - Fetch active exam sessions from `/proctor/active`
- `getAdminToken(channelName)` - Get Agora token from `/proctor/admin-token`

---

### 2. New Components

#### [NEW] [ProctorDashboard.jsx](file:///e:/superadmin-Marvellous/Frontend/src/pages/Proctor/ProctorDashboard.jsx)
Main monitoring dashboard with:
- **Stats Section:** Display count of active students, total sessions
- **Video Grid:** Show all student video streams in responsive grid layout
- **Auto-refresh:** Poll active students every 10 seconds
- **Error Handling:** Connection errors, reconnection logic
- **Features:**
  - Join multiple Agora channels simultaneously
  - Display student name and exam ID on each video tile
  - Mute/unmute controls (audio from students)
  - Loading states and empty states

#### [NEW] [StudentVideoTile.jsx](file:///e:/superadmin-Marvellous/Frontend/src/components/StudentVideoTile.jsx)
Individual student video component:
- Render Agora remote video stream
- Display student info overlay (name, exam ID, duration)
- Connection status indicator
- Controls (mute/unmute, fullscreen)

#### [NEW] [useAgoraClient.js](file:///e:/superadmin-Marvellous/Frontend/src/hooks/useAgoraClient.js)
Custom React hook for Agora client management:
- Initialize Agora RTC client
- Join/leave channels
- Subscribe to remote users
- Handle connection events
- Cleanup on unmount

#### [NEW] [ProctorDashboard.css](file:///e:/superadmin-Marvellous/Frontend/src/pages/Proctor/ProctorDashboard.css)
Styling for:
- Responsive video grid (1-4 columns based on screen size)
- Video tiles with overlay
- Connection status indicators
- Loading and empty states

---

### 3. Environment Configuration

#### [MODIFY] [.env](file:///e:/superadmin-Marvellous/Frontend/.env)
Add Agora App ID (will need from user):
```env
VITE_AGORA_APP_ID=your_agora_app_id_here
```

---

### 4. Route Configuration

#### [MODIFY] [App.jsx](file:///e:/superadmin-Marvellous/Frontend/src/App.jsx)
Add new route for live monitoring:
```jsx
<Route path="live-monitoring" element={<ProctorDashboard />} />
```

---

### 5. Navigation Updates

#### [MODIFY] [Sidebar.jsx](file:///e:/superadmin-Marvellous/Frontend/src/components/layout/Sidebar/Sidebar.jsx)
Add "Live Monitoring" menu item with camera/video icon

---

## Technical Implementation Details

### Agora Integration Flow
1. **Fetch Active Students:** Poll `/proctor/active` every 10 seconds
2. **For Each Student:**
   - Extract `channelName` from response
   - Request admin token from `/proctor/admin-token`
   - Create Agora client instance
   - Join channel as `audience` role (view-only)
   - Subscribe to student's video/audio streams
   - Render video in grid

### Key Agora Settings
- **Client Mode:** RTC (Real-Time Communication)
- **Channel Profile:** Live Broadcasting
- **Admin Role:** Audience (view-only, no publishing)
- **Student Role:** Host (publishing video/audio)
- **Codec:** VP8 for video, Opus for audio

### State Management
```javascript
{
  activeStudents: [],        // List from API
  agoraClients: Map(),       // channelName -> AgoraClient instance
  remoteUsers: Map(),        // channelName -> RemoteUser objects
  loading: boolean,
  error: string | null
}
```

## Verification Plan

### Automated Tests
**Note:** This feature requires manual testing as it involves real-time video streaming and Agora services.

### Manual Verification Steps

#### Prerequisites
1. **Agora App ID:** Get Agora App ID from user and add to `.env`
2. **Backend Running:** Ensure backend API is accessible at `https://marvellousbackend.blueheavenspa.com/api`
3. **Active Exam Session:** Need at least one student taking an exam with Agora streaming enabled

#### Test Steps

1. **Navigate to Live Monitoring Page**
   - Start dev server: `npm run dev`
   - Login as Admin/Super Admin
   - Click "Live Monitoring" in sidebar
   - Verify page loads without errors

2. **Test Active Students Fetch**
   - Open browser DevTools → Network tab
   - Verify GET request to `/proctor/active` is made
   - Check response contains active students data
   - Verify data displays in UI stats section

3. **Test Video Stream Connection**
   - For each active student displayed:
     - Verify Agora token request is made to `/proctor/admin-token`
     - Check Agora client joins channel successfully (console logs)
     - Verify video stream appears in grid
     - Confirm student name and exam ID overlay is visible

4. **Test Controls**
   - Click mute button → Verify student audio is muted locally
   - Click unmute → Verify audio is restored
   - Test with multiple students simultaneously

5. **Test Auto-Refresh**
   - Wait 10 seconds
   - Verify API is called again to fetch updated active students
   - If new student joins exam, verify their video appears

6. **Test Error Handling**
   - Simulate network error (throttle connection)
   - Verify error message displays
   - Restore connection → Verify reconnection works

7. **Test Empty State**
   - Wait until no students are taking exams
   - Verify empty state message displays correctly

8. **Test Responsiveness**
   - Resize browser window
   - Verify grid adjusts (1 col on mobile, 2-4 on desktop)
   - Check video tiles maintain aspect ratio

#### Expected Results
- ✅ All active students appear in grid with live video
- ✅ Student info (name, exam ID) visible on each tile
- ✅ Mute/unmute controls work
- ✅ Auto-refresh updates student list
- ✅ Clean error messages on failures
- ✅ No memory leaks (Agora clients cleanup on unmount)

## User Review Required

> [!IMPORTANT]
> **Agora App ID Required**
> Please provide your Agora App ID to add to the `.env` file. This is required for the Agora SDK to connect.

> [!NOTE]
> **Testing Requirements**
> To fully test this feature, we need:
> - At least one student account taking an exam with Agora streaming enabled
> - Backend must be generating Agora tokens correctly
> - Student's frontend must be publishing video to their exam channel

## Estimated Impact
- **New Files:** 4 (ProctorDashboard.jsx, StudentVideoTile.jsx, useAgoraClient.js, ProctorDashboard.css)
- **Modified Files:** 4 (proctor.api.js, App.jsx, Sidebar.jsx, .env)
- **Dependencies Added:** 2 (agora-rtc-react, agora-rtc-sdk-ng) ✅ Already installed
- **Routes Added:** 1 (`/admin/live-monitoring`)
