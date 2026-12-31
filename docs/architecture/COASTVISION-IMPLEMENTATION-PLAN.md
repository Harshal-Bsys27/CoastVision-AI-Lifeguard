# CoastVision Implementation Plan

## 1. Repository Discovery

**Working directory**

- `/C:/Users/HARSHAL BARHATE/OneDrive/Desktop/COASTVISION`
- Git branch: `feature/supabase-lifeguard-app`
- Current worktree has pre-existing modifications in:
  - `frontend/mobile/App.js`
  - `frontend/mobile/app.json`
  - `frontend/mobile/package-lock.json`
  - `frontend/mobile/package.json`
  - `frontend/mobile/src/context/ApiContext.js`

No implementation changes should overwrite or revert these files. They must be reviewed and integrated carefully.

**Progress update (2026-12-31)**

- Local Supabase is running; both local migrations are applied and all 14 database tests pass (7 access/RLS tests and 7 invitation-acceptance tests).
- The hosted CoastVision project was linked after explicit approval, and the access-foundation migration was applied there. The invitation migration and Edge Function have not been deployed. Remote schema lint passes; the last hosted dry run reported no pending migrations.
- The hosted database currently has schema only: no organization, staff account, or operational data has been provisioned.
- The existing dashboard now has a Supabase-admin email invitation view. The Edge Function verifies admin access, stores invitees as suspended, and the acceptance RPC atomically activates the profile, assigns its selected zones, and marks the invitation accepted. Hosted redirect, SMTP, organization, and first-admin setup remain pending.
- A separate bare React Native 0.89.1 project has been scaffolded at `coastvision-mobile/`. It now has an invite-first Supabase email/password login, Android secure session storage, active staff-profile checks, and an RLS-filtered assigned-zone list. Feature parity beyond sign-in and zone listing remains pending.
- The mobile app's publishable key is configured in the ignored local `.env`, and its login bundle now compiles against the hosted project. The hosted database still has no organization or staff profile, so a valid invited Supabase Auth account and staff provisioning are required before sign-in can succeed.
- Android API 37.0, Build-Tools 37.0.0, NDK 28.2.13676358, and JDK 17 are installed. The Motorola Edge 40 Neo is connected over USB.
- The updated debug APK builds and installs successfully. A normal path build hit Windows' 260-character path limit, so builds use a temporary `subst` drive mapping; `ANDROID_HOME` is set in the build process.
- The mobile deep-link invitation-acceptance changes have not yet been rebuilt or tested on the connected device.
- The debug APK is a development build and requires Metro. Run `npx react-native start --reset-cache` and forward port 8081 with `adb reverse tcp:8081 tcp:8081`; a standalone release APK must bundle the JavaScript. Metro cache must be reset when Babel configuration changes.
- The original Expo app and its pre-existing edits remain untouched.

**Existing CoastVision state**

The repository already contains a functional prototype rather than a production-ready Supabase application:

- `backend/server.py`: Flask API, YOLO inference, zone video workers, HLS/MJPEG streaming, alert generation, response tracking, lifeguard registry, Telegram integration, and WebSocket support.
- `backend/server_old.py`: older Flask implementation.
- `backend/telegram_notify.py`: Telegram notification integration.
- `backend/websocket_integration.py`: Socket.IO integration.
- `frontend/web/`: React 18 with Vite and Material UI. It is a staff-style monitor and operations dashboard.
- `frontend/mobile/`: React Native source packaged through Expo, including sign-in, dashboards, zone detail, analytics, event logs, and settings.
- `frontend/shared/api.js`: shared API helper.
- `frontend/legacy_te_proj/`: older prototype and Streamlit assets.
- `frontend/mobile/android/`: partial/generated Android directory state exists, but the mobile package is still configured for Expo and README instructions still require Expo Go.
- `coastvision-mobile/`: separate bare React Native app with Supabase sign-in and assigned-zone scaffolding; credentials, staff provisioning, and operational feature parity remain pending.
- `LifeguardApp/android/`: separate Android area may be an incomplete or generated app and must not be reused or merged without review.
- `data/`: runtime alerts, lifeguard JSON, annotations, frames, and logs are data stores in the current implementation.
- `docs/`: existing system design, integration, websocket, and roadmap documentation.
- `models/`, `runs/`, `dataset/`, `yolo*.pt`: existing AI assets.

Initial repository discovery found no Supabase configuration, migration directory, Supabase client package, authentication role model, or RLS implementation. Local and hosted Supabase configuration, the first migration, and RLS tests have since been added.

**Backend persistence findings**

Current lifeguards, sessions, alerts, response times, crowd thresholds, and some operational state use in-memory structures, JSON, or CSV files. These are prototype storage mechanisms and are not suitable as the source of truth for production incident data.

**Authentication findings**

At discovery, the lifeguard sign-in used a phone-number flow and a session token stored as application state, and the web dashboard had no Supabase authentication. The new mobile app now uses Supabase email/password auth, stores its session through Android secure storage, verifies an active staff profile, and loads only zones allowed by RLS. It still needs a local publishable key and provisioned hosted staff profile; the existing dashboard remains outside this integration.

**Frontend findings**

- Web: Vite, React, Material UI, Chart.js, HLS.js, Socket.IO client, and no Next.js App Router.
- Mobile: Expo package with React Native dependencies, `app.json`, React Navigation, AsyncStorage, and existing mobile operational screens.
- The new bare mobile app has a Jest smoke test and TypeScript/lint checks; the prototype Expo app has not been changed.
- The bare mobile app now has a `.env.example`; its real `.env` is ignored and must not contain a service-role key.
- The root `.env` exists and contains only key names for Telegram and local CUDA configuration; no Supabase credentials were found.

**Existing TODO/build-risk findings**

- Placeholder or loading zone behavior exists in the mobile dashboard.
- The mobile README and scripts still direct users to Expo Go.
- The current package versions should be validated before reuse.
- The Flask backend has broad file-based and in-memory state.
- At initial discovery, no migration/seed/test tooling was found; Supabase CLI migrations and a pgTAP RLS test are now present.
- `LifeguardApp/android/` and `frontend/mobile/android/` are separate legacy areas; the new bare app is scaffolded at `coastvision-mobile/` and will not reuse them.

**NMD reference discovery**

NMD Logistics is available at `/C:/Users/HARSHAL BARHATE/OneDrive/Desktop/NMD LOGISITCS`.

Useful technical patterns only:

- Next.js App Router and AppShell layout.
- Supabase SSR/browser/server clients.
- Ordered Supabase migrations and local migration status.
- Supabase RLS and role enforcement patterns.
- React Query-style server state.
- React Native CLI bare Android structure.
- React Native Config and standalone Gradle APK builds.
- Supabase local CLI configuration and separate web/mobile environment files.

No NMD application source or logistics domain model will be imported into CoastVision. NMD branding, users, orders, vehicles, customers, assignments, and workflows must not be copied.

## 2. Project Separation Decision

Keep CoastVision in this repository and develop only on the `feature/supabase-lifeguard-app` branch. Do not use the NMD repository or its Supabase project.

Preserve the current Flask/YOLO backend, Vite dashboard, and Expo mobile application while building a separate bare React Native Android app and CoastVision-only Supabase migrations:

```text
COASTVISION/
  frontend/
    web/                  # Existing dashboard; keep working and integrate incrementally
    mobile/               # Existing Expo app; preserve as prototype/reference
  coastvision-mobile/     # New bare React Native Android app
  supabase/
  docs/
  .env.example
```

No new Git repository, branch merge, web rewrite, or removal of the Expo prototype is in scope without explicit approval.

## 3. Recommended Web Structure

Keep `frontend/web/` as the existing React + Vite dashboard. Add Supabase authentication and realtime features incrementally without replacing the dashboard framework or breaking current video/analytics behavior. Use the existing dashboard for staff beach/zone administration and lifeguard assignments.

Do not introduce a new Next.js app unless an identified requirement cannot be met in the existing dashboard and the user approves that change.

## 4. Recommended Mobile Structure

Add a new bare React Native CLI Android application in `coastvision-mobile/`. Keep `frontend/mobile/` and its Expo configuration unchanged during initial implementation and migration:

```text
coastvision-mobile/
  android/
  ios/                  # retained only if later approved
  src/
    auth/
    navigation/
    screens/
    components/
    features/
      incidents/
      patrol/
      shifts/
      evidence/
    hooks/
    services/
    offline/
    theme/
  .env.example
```

Android is the required initial target. Build a standalone debug APK first; configure release signing and push notifications in later milestones after the core flow is verified.

## 5. Database Architecture

Supabase PostgreSQL will be the source of truth. Ordered migrations under `supabase/migrations/` are mandatory; `database/schema.sql` will only be a reference snapshot.

Core tables:

- `organizations`
- `staff_profiles`
- `staff_roles`
- `beaches`
- `operational_zones`
- `camera_sources`
- `shifts`
- `shift_assignments`
- `patrol_checkins`
- `equipment`
- `equipment_checks`
- `incidents`
- `incident_status_history`
- `incident_assignments`
- `rescue_activity`
- `medical_activity`
- `alerts`
- `hazards`
- `weather_snapshots`
- `sea_condition_snapshots`
- `water_quality_snapshots`
- `evidence`
- `notifications`
- `audit_events`
- `public_beach_status` only if public status is approved

Tables use UUID keys, explicit foreign keys, enums or constrained text, check constraints, timestamps, server metadata, indexes, soft archival fields where required, and transition constraints/RPC functions for incident and alert workflows.

## 6. Authentication and Roles

Supabase Auth is the identity system. Staff profiles map `auth.users.id` to organization, beach scope, active status, and role.

Initial approved role boundaries:

| Role | Permissions |
|---|---|
| Administrator | Organization-wide configuration, staff, role, beach, and system settings |
| Operations Supervisor | Cross-beach incident command, reassignment, reports, and emergency oversight |
| Beach Manager | Beach-scoped operations, shifts, staff, hazards, equipment, and reports |
| Lifeguard | Active-shift incident response, patrol check-ins, rescue/medical timeline entries, and assigned evidence |
| Medical/first-aid staff | Assigned medical incidents and medical timeline entries |
| Public viewer | Read-only approved public beach status only |

Route guards and UI controls are UX only. Privileged operations require server authorization and RLS. Existing phone-based lifeguard login must be migrated to Supabase identities rather than retained as the production authorization mechanism.

## 7. RLS Plan

Every application table will have RLS enabled. Access is constrained by organization and, where appropriate, beach or incident assignment.

- Staff can access only their organization/beach scope.
- Lifeguards can update only authorized active-shift assignments and incident fields.
- Medical staff can access medical fields for assigned or authorized incidents.
- Supervisors and beach managers receive role-specific elevated scope.
- Administrators receive configuration and staff-management permissions.
- Evidence is private by default; public buckets cannot expose incident or medical records.
- Public access is only a narrow, approved public-status view.

RLS policies will be tested with anonymous, administrator, supervisor, beach manager, lifeguard, medical, and cross-tenant identities.

## 8. Realtime Plan

Supabase Realtime will cover incidents, assignment changes, status changes, hazards, beach status, lifeguard availability, shift assignments, equipment alerts, and patrol updates.

Each subscription has:

- Connection and stale-data indicators.
- Resubscription after reconnect.
- Polling fallback.
- Manual refresh.
- Mobile pull-to-refresh.
- Subscription cleanup.
- Duplicate record prevention.
- Authorization-independent server validation.

Realtime does not replace REST/RPC authorization or database constraints.

## 9. Integration Plan

The existing YOLO/Flask detection engine can remain a server-side camera-processing service during early migration, but incident creation must be authorized and stored in Supabase rather than CSV/JSON.

External integrations require explicit provider and credential decisions:

- Weather and marine/tide providers.
- Water-quality authority feeds.
- CCTV/camera APIs.
- Sensors and IoT telemetry.
- Maps and geolocation.
- SMS/emergency messaging.
- Optional push notifications.
- Telegram migration.

Each integration needs normalized records, source timestamps, received timestamps, stale-data behavior, retry semantics, and explicit operator-visible “not available for emergency decisions” states.

## 10. Security Boundaries

- No service-role key or server secret in web or mobile bundles.
- Public environment variables contain only the Supabase URL and anon/public key.
- Privileged operations execute through RLS-protected RPC or server routes using server credentials when necessary.
- Private evidence bucket; signed URLs; MIME/size restrictions.
- Public bucket only for explicitly approved beach-status assets.
- Audit events for incident creation, reassignment, status transitions, evidence uploads, role changes, and administrative actions.
- Existing Telegram bot credentials remain server-only.

## 11. Storage Structure

Recommended private buckets:

- `incident-evidence`
- `medical-evidence` if medical privacy separation is required
- `staff-documents`

Potential public bucket:

- `public-beach-assets`

Uploads are restricted to approved MIME types and sizes. Object paths include organization, beach, incident, and uploader scope. Signed URLs expire.

## 12. Emergency Workflow Limitations

AI detections are assistive. They must not become an emergency verdict or replace human supervision. Incident severity, reassignment, and resolution require operational lifecycle transitions and audit history.

The planned state model starts as:

`reported -> acknowledged -> in_progress -> rescued_or_resolved | cancelled`

Additional medical and rescue timeline entries remain append-only. Critical transitions are enforced by database constraints or RPC functions.

## 13. Offline Strategy

The first implementation supports local draft saving for incident and patrol forms, with explicit pending/synced/failed states and manual retry. No background location tracking or background incident queue will be implemented in the first milestone.

Evidence captured offline is queued only in the application, not silently retried in the background, and is uploaded after connectivity is confirmed. Push notifications and background location remain postponed.

## 14. Testing Strategy

Focused tests will cover:

- Supabase authentication and role profile creation.
- Route guards and server authorization.
- RLS as anonymous and as every role.
- Incident lifecycle transitions and reassignment.
- Alert and hazard publication.
- Public beach-status visibility.
- Private evidence upload restrictions and signed URLs.
- Realtime reconnection, stale state, and duplicate updates.
- Mobile offline draft persistence and incident submission.
- Mobile themes and active-shift validation.
- Migration application to an empty local database.
- API validation and invalid state transitions.
- Web responsive layouts and production build.
- Bare Android debug/release APK builds.

Tests avoid framework-only assertions and static constants.

## 15. Migration Strategy

Migration happens in stages:

1. Create a local Supabase project and seed minimal development data.
2. Introduce authentication/profiles/roles and RLS before operational screens.
3. Implement beach, zone, shift, patrol, incident, evidence, and audit tables.
4. Integrate web and mobile against Supabase.
5. Move Flask detection output into Supabase incident/alert writes.
6. Import existing JSON/CSV only with an approval-reviewed migration script and validation totals.
7. Preserve prototype routes until parity is verified.
8. Export/backup and provide rollback guidance before any linked database change.

The first hosted access-foundation migration was applied after explicit approval. Any subsequent hosted migration, reset, seed, or data change still requires explicit authorization and a reviewed migration status.

## 16. Environment Variables

Create separate templates:

**Web**

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `VITE_APP_URL`
- Optional server-only provider credentials.

**Mobile**

- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `API_BASE_URL` for the Flask video/detection service.
- Optional public API endpoint values.

**Supabase/server**

- Supabase project reference and local CLI settings.
- Server-only service credentials only outside browser/mobile builds.
- Optional Telegram/SMS/weather/map provider credentials.

Real credentials are never committed. Existing `.env` will not be copied to the new application templates.

## 17. Windows and OneDrive Build Strategy

Use PowerShell commands and verify JDK/Android SDK availability after approval. The web build output will remain outside OneDrive or use repository-supported cache-location settings if the final repository pattern requires it.

APK scripts will use:

- Android Gradle Wrapper.
- `assembleDebug` for debug verification.
- A documented signed release procedure for release APKs.
- Explicit Java and Android SDK environment setup.
- No recursive or broad-directory cleanup.

## 18. Milestones

1. Initialize CoastVision-only Supabase configuration and ordered migrations.
2. Implement auth, staff profiles, roles, organization/beach scope, and RLS.
3. Integrate the existing Vite staff dashboard incrementally without breaking its current workflows.
4. Implement beaches, zones, shifts, patrols, and lifeguard assignments.
5. Implement incident lifecycle, rescue/medical timelines, reassignment, and audit history.
6. Implement private evidence uploads and signed URLs.
7. Implement Supabase Realtime and polling fallbacks.
8. Integrate the existing YOLO detection service safely.
9. Add the separate bare React Native Android app and test authentication/assigned zones.
10. Implement focused web/mobile tests and migration tests.
11. Verify dashboard behavior and Android debug APK.
12. Add push notifications/release signing and document deployment/rollback after core flow passes.

## 19. Explicit Assumptions

- A hosted CoastVision project now exists; credentials must remain outside source control, and no secret/service-role key may be placed in browser or mobile configuration.
- Preserve the existing Vite staff dashboard and its current operational workflows; integrate incrementally.
- Bare React Native CLI is preferred over Expo because standalone APK and Expo Go independence are explicit requirements.
- Public status access is disabled until approved.
- Push notifications, background location, and geofencing are not in the initial implementation.
- Invite-first email/password sign-in is the chosen initial identity flow; public self-sign-up stays disabled.
- Existing JSON/CSV data is retained as a migration source and not trusted as live production truth.
- The initial content source is the existing prerecorded MP4 or zone-video workflow.
- The existing YOLO model and Flask processing service remain the camera/detection engine.
- Multiple beaches and administrator-created zones are supported.
- The local detection server is the initial execution host.
- Supabase is the separate authorization and operational database service.
- Push notifications are planned because the user selected them, but Android credentials and a provider setup must be confirmed before implementation.
- Public beach status remains disabled until the owner approves the public fields and visibility policy.

## 20. Decisions Required from the User

1. Approve the repository strategy: isolate in this repository versus create a separate CoastVision repository.
2. Approve whether to preserve the existing Flask/Yolo backend as an internal detection service or replace it in the first implementation.
3. Confirm role names and whether Medical/first-aid staff is a distinct role.
4. Approve the incident lifecycle and required status transitions.
5. Decide whether public beach status is approved.
6. Confirm whether public/anonymous beach status, or no public access, is required.
7. Choose the staff sign-in provider: email/password, organization SSO, or invitation-based password setup.
8. Confirm whether this project uses one organization or several tenant organizations/beaches.
9. Identify required external providers or state that none are approved yet.
10. Approve push notification scope and provider; initial plan excludes push notifications.
11. Approve whether existing phone/lifeguard data may be migrated and provide source authorization.
12. Confirm Android signing and whether a release keystore is available.

## 20A. Decisions Confirmed in this Discussion

- First deployment: existing prerecorded MP4 or existing zone video files.
- Live CCTV/IP cameras: deferred until recorded-video behavior is reliable.
- Existing YOLO model: reused.
- Existing Flask server: retained as the local detection and streaming service.
- Multiple beach/zone support: included.
- Zones and cameras: created or configured dynamically from the staff dashboard; no fixed camera count is assumed.
- Lifeguard access: zones assigned by staff must be enforced at the mobile app and database authorization layers.
- Staff authentication: use an invite-first or email-based Supabase identity approach unless a provider is later requested.
- Public beach status: not enabled yet; leave public access disabled until approved fields are defined.
- Push notifications: included in the implementation scope for later milestones, subject to Android/provider credential setup.
- Supabase: use a separate CoastVision project, with CoastVision-only migrations and credentials. It is not a shared NMD project or database.
- Android: start with a bare React Native debug APK, then add release signing only after a keystore and signing decision are available.

## 21. Risks and Mitigations

| Risk | Mitigation |
|---|---|
| Pre-existing prototype data lacks relational integrity | Make Supabase migrations authoritative and validate imports |
| RLS omissions expose sensitive incident evidence | Policy-by-table tests and server-side authorization |
| AI false positives trigger emergency actions | Human approval, severity review, and clear assistive labeling |
| OneDrive slows or corrupts Android/Next caches | External cache/build locations and targeted Gradle settings |
| Expo migration to bare React Native introduces conflicts | Preserve feature inventory, scaffold after dependency confirmation |
| Realtime subscription bugs duplicate or stale records | Polling fallback, dedupe keys, reconnect indicators |
| Hosted database changes destroy data | Migration status review, backup, local testing, explicit approval |
| NMD patterns leak logistics/domain logic | Static separation and review of imports, names, and schemas |
| Existing credentials leak | Secret scan, environment templates, Git history review |

## 22. Verification Checklist

- [ ] Separate CoastVision web/mobile/Supabase configuration confirmed.
- [ ] NMD source remains unchanged.
- [ ] Local Supabase migrations apply to an empty database.
- [ ] RLS policies pass all role and cross-tenant tests.
- [ ] Web route guards reject unauthorized roles.
- [ ] Server authorization rejects privileged direct API calls.
- [ ] Incident transitions and audit history are enforced.
- [ ] Private evidence uploads reject wrong MIME/size/type.
- [ ] Public views expose only approved fields.
- [ ] Realtime reconnect and duplicate behavior passes tests.
- [ ] Mobile active-shift, draft, and submission behavior passes tests.
- [ ] Web production build passes.
- [ ] Android debug and release APK build procedures are verified.
- [ ] No secrets or NMD imports are present in source or build artifacts.
- [ ] Rollback/migration report and exact commands are documented.

