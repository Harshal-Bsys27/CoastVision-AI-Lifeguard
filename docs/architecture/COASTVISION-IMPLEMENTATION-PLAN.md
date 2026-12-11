# CoastVision Implementation Plan

## 1. Repository Discovery

**Working directory**

- `/C:/Users/HARSHAL BARHATE/OneDrive/Desktop/COASTVISION`
- Git branch: `main`
- Current worktree has pre-existing modifications in:
  - `frontend/mobile/App.js`
  - `frontend/mobile/app.json`
  - `frontend/mobile/package-lock.json`
  - `frontend/mobile/package.json`
  - `frontend/mobile/src/context/ApiContext.js`
  - `frontend/mobile/start-tunnel.ps1`

No implementation changes should overwrite or revert these files. They must be reviewed and integrated carefully.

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
- `LifeguardApp/android/`: separate Android area may be an incomplete or generated app and must not be reused or merged without review.
- `data/`: runtime alerts, lifeguard JSON, annotations, frames, and logs are data stores in the current implementation.
- `docs/`: existing system design, integration, websocket, and roadmap documentation.
- `models/`, `runs/`, `dataset/`, `yolo*.pt`: existing AI assets.

The repository has no discovered Supabase configuration, migration directory, `schema.sql`, Supabase client package, authentication role model, or RLS implementation.

**Backend persistence findings**

Current lifeguards, sessions, alerts, response times, crowd thresholds, and some operational state use in-memory structures, JSON, or CSV files. These are prototype storage mechanisms and are not suitable as the source of truth for production incident data.

**Authentication findings**

The current lifeguard sign-in uses a phone-number flow and a session token stored as application state. The web dashboard does not currently provide a Supabase authentication system. There is no server-side staff role model or RLS evidence.

**Frontend findings**

- Web: Vite, React, Material UI, Chart.js, HLS.js, Socket.IO client, and no Next.js App Router.
- Mobile: Expo package with React Native dependencies, `app.json`, React Navigation, AsyncStorage, and existing mobile operational screens.
- No test directories or test scripts were found for web or mobile.
- No environment template (`.env.example`) was found in CoastVision.
- The root `.env` exists and contains only key names for Telegram and local CUDA configuration; no Supabase credentials were found.

**Existing TODO/build-risk findings**

- Placeholder or loading zone behavior exists in the mobile dashboard.
- The mobile README and scripts still direct users to Expo Go.
- The current package versions should be validated before reuse.
- The Flask backend has broad file-based and in-memory state.
- No migration/seed/test tooling was found.
- `LifeguardApp/android/` and `frontend/mobile/android/` are ambiguous and should be separately inventoried before an Android implementation is chosen.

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

Keep CoastVision in this repository initially, but isolate new production work in dedicated `coastvision-web`, `coastvision-mobile`, and `supabase` workspaces. Do not share package manifests or Supabase configuration with NMD.

The new implementation will preserve existing prototype directories for migration/reference and gradually replace or retire them. If a new repository is safer once implementation access and ownership are confirmed, the plan is to use:

```text
coastvision/
  coastvision-web/
  coastvision-mobile/
  supabase/
  docs/
  .env.example
```

No monorepo merge or repository move will happen before explicit approval.

## 3. Recommended Web Structure

Use Next.js App Router with TypeScript and Tailwind CSS. Recommended structure:

```text
coastvision-web/
  app/
    (auth)/
    (staff)/
      dashboard/
      incidents/
      hazards/
      patrols/
      shifts/
      beaches/
      equipment/
      people/
      reports/
      settings/
    api/                 # only server-side privileged operations
  components/
    layout/
    navigation/
    forms/
    realtime/
  lib/
    supabase/
    auth/
    validation/
  hooks/
  types/
  tests/
  public/
```

The staff UI will adapt AppShell, breadcrumb, notification, profile, theme, toast, loading, and error patterns. NMD branding and logistics copy will not be reused.

## 4. Recommended Mobile Structure

Replace the Expo-Go workflow with a bare React Native CLI Android application:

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

Android is the required initial target. iOS scaffolding or push notification support will not be added unless separately approved.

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

No hosted database or migration status change occurs until approval and credentials are available. No reset or data modification is allowed without explicit authorization.

## 16. Environment Variables

Create separate templates:

**Web**

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `NEXT_PUBLIC_APP_URL`
- Optional server-only provider credentials.

**Mobile**

- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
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

1. Scaffold the isolated Next.js staff application.
2. Scaffold the bare React Native Android application.
3. Initialize separate Supabase local configuration and core migrations.
4. Implement auth, staff profiles, roles, organization/beach scope, and RLS.
5. Implement beaches, zones, shifts, patrols, and staff assignments.
6. Implement incident lifecycle, rescue/medical timelines, reassignment, and audit history.
7. Implement private evidence uploads and signed URLs.
8. Implement Supabase Realtime and polling fallbacks.
9. Integrate the existing YOLO detection service safely.
10. Implement focused web/mobile tests and migration tests.
11. Verify production web build and Android APK.
12. Provide staged migration, rollback, deployment, and operations documentation.

## 19. Explicit Assumptions

- A new CoastVision Supabase project or credentials will be provided.
- The staff web app does not need to preserve Vite route/component behavior.
- Bare React Native CLI is preferred over Expo because standalone APK and Expo Go independence are explicit requirements.
- Public status access is disabled until approved.
- Push notifications, background location, and geofencing are not in the initial implementation.
- Email/password or organization-managed identity is preferred; a final sign-in provider choice is still needed.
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

