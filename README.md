# CoastVision

AI-powered coastal safety and surveillance system for real-time multi-zone monitoring, drowning-risk detection, crowd analysis, and lifeguard response tracking.

This project combines a Python Flask backend, Ultralytics YOLO-based detection, a Vite + React web dashboard, and an Expo mobile app for lifeguards. It is designed for coastal and swimming-pool safety scenarios where fast alerting, clear response tracking, and visual monitoring are critical.

![COASTVISION Banner](docs/screenshots/banner.png)

![Python](https://img.shields.io/badge/Python-3.10%2B-blue)
![Flask](https://img.shields.io/badge/Backend-Flask-black)
![React](https://img.shields.io/badge/Frontend-React%20%2B%20Vite-61dafb)
![Expo](https://img.shields.io/badge/Mobile-Expo%20React%20Native-6e59ff)
![YOLO](https://img.shields.io/badge/Model-Ultralytics%20YOLO-111827)
![Platform](https://img.shields.io/badge/Platform-Windows%20focused-2563eb)

---

## Table of Contents

- [Overview](#overview)
- [Project Goals](#project-goals)
- [System Architecture](#system-architecture)
- [End-to-End Workflow](#end-to-end-workflow)
- [Core Features](#core-features)
- [Project Structure](#project-structure)
- [How It Works](#how-it-works)
- [Quick Start](#quick-start)
- [Environment Variables](#environment-variables)
- [Future Supabase Integration](#future-supabase-integration)
- [Production Roadmap](#production-roadmap)
- [Key API Endpoints](#key-api-endpoints)
- [Documentation](#documentation)
- [Future Enhancements](#future-enhancements)
- [License](#license)

---

## Overview

CoastVision is an end-to-end safety monitoring system built to detect risky situations in water and support quick human intervention. The system monitors zone-based video feeds, processes frames with computer vision models, raises alerts when suspicious activity is detected, and routes those alerts to lifeguards via the dashboard and mobile app.

The solution is not limited to detection alone; it also supports:

- real-time monitoring dashboards,
- crowd analysis,
- lifeguard assignment and zone tracking,
- alert acknowledgements and response status updates,
- analytics for response times and operational activity.

This makes the project useful both as a computer vision system and as an incident-response platform for safety teams.

---

## Project Goals

1. Detect potential drowning or emergency risks in monitored areas.
2. Monitor multiple zones independently and in real time.
3. Provide a clear dashboard for live surveillance and analytics.
4. Provide a mobile command interface for lifeguards.
5. Record alert events and lifeguard responses for review and reporting.
6. Reduce human dependency by making the system assistive rather than fully autonomous.

-----

## Demo Video

[![Watch the demo video here](https://img.youtube.com/vi/mvWzru49PcA/hqdefault.jpg)](https://youtu.be/mvWzru49PcA)

This demo video shows the core system flow: live monitoring, zone detection, alert generation, and dashboard response workflow.

---

## Screenshots

The project includes several screenshots that show the live monitoring dashboard, analytics view, event logs, and lifeguard operations.

### Dashboard overview
![Dashboard overview](docs/screenshots/DASHBOARD.png)

### Analytics overview
![Analytics overview](docs/screenshots/ANALYTICS.png)

### Analytics dashboard
![Analytics dashboard](docs/screenshots/ANALYTICSDASHBOARD.png)

### Event log
![Event log](docs/screenshots/Eventlog.png)

### Lifeguard operations
![Lifeguard operations](docs/screenshots/LIFEGUARDS.png)

> Screenshot details and naming are documented in [docs/screenshots/README.md](docs/screenshots/README.md).

---

## System Architecture

```mermaid
flowchart LR
    A[Video feeds / camera inputs] --> B[Zone workers]
    B --> C[Frame preprocessing]
    C --> D[YOLO inference engine]
    D --> E[Detected objects and risk classification]
    E --> F[Alert engine]
    F --> G[Backend API + event log store]
    G --> H[Web dashboard]
    G --> I[Mobile lifeguard app]
    G --> J[Telegram / notifications]

    H --> H1[Live zone view]
    H --> H2[Analytics dashboard]
    H --> H3[Recent alerts and responses]

    I --> I1[Assigned zones]
    I --> I2[Alert notifications]
    I --> I3[Lifeguard response actions]

    I3 --> K[Response lifecycle update]
    K --> G
    H3 --> G
```

### Architecture explanation

The system is built as a real-time safety pipeline. Camera feeds enter the backend, where each zone is processed independently. The YOLO model detects objects and risk conditions, and the alert engine decides whether a case should become a recorded event. That event is then pushed to both the dashboard and the mobile app, each serving a different operational purpose: the dashboard is used for live monitoring, analytics, and overview reporting, while the mobile app focuses on assigned lifeguard actions, alert acknowledgment, and response tracking.

---

## End-to-End Workflow

```mermaid
flowchart TD
    A[Camera / video input] --> B[Zone worker receives frame]
    B --> C[Frame preprocessing + resizing]
    C --> D[YOLO model detects people / crowd / risk activity]
    D --> E{Risk condition matches threshold?}
    E -- No --> F[Continue monitoring]
    E -- Yes --> G[Generate alert with zone, timestamp, label, confidence]
    G --> H[Store alert in event logs and history]
    H --> I[Dashboard updates live alert feed]
    H --> J[Mobile app receives assigned alert]
    I --> K[Admin / supervisor sees overview and analytics]
    J --> L[Lifeguard opens alert and responds]
    L --> M{Response accepted / resolved?}
    M -- Yes --> N[Update response status and mark as handled]
    M -- No --> O[Keep alert active and continue monitoring]
    N --> P[Dashboard + mobile app analytics refresh]
    O --> P
```

### Workflow explanation

This workflow covers both the dashboard and the mobile app. The backend detects a risky event and pushes the alert to all relevant clients. The dashboard is used for broader monitoring, analytics, and event review, while the mobile app focuses on the lifeguard’s active response workflow. Once a lifeguard responds, the backend updates the alert status, and both interfaces refresh with the new incident status so the whole operation remains synchronized.

---

## Core Features

### Live monitoring
- Multi-zone surveillance layout
- Real-time frame processing
- Detection overlays on frames
- Zone-based views with current status

### AI detection and classification
- YOLO-based object detection for drowning-related activities
- Tracking of people and crowd density
- Risk-aware alerting based on confidence and label category

### Alert system
- Event creation with timestamps and zone data
- Alert log storage for review and reporting
- Classification into drowning, crowd, or emergency-related events

### Lifeguard interaction
- Zone-specific assignment for lifeguards
- Alert acknowledgment and response status updates
- Mobile access for assigned lifeguard actions
- Response timing and resolution tracking

### Dashboard analytics
- Historical alert analytics
- Response summaries by zone or lifeguard
- Crowd activity trends and incident counts
- Zone-wise operational monitoring

### Streaming reliability
- HLS-first live streaming
- Automatic fallback to MJPEG or frame polling
- Stable video serving even under limited network conditions

---

## Project Structure

```text
COASTVISION/
├── backend/
│   ├── server.py                 # Core Flask API and detection engine
│   ├── server_old.py            # Previous backend version
│   └── __init__.py
├── frontend/
│   ├── web/                     # React + Vite admin dashboard
│   ├── mobile/                  # Expo lifeguard mobile app
│   ├── dashboard/               # Legacy dashboard assets
│   └── legacy_te_proj/          # Older prototype / archived UI
├── models/
│   ├── best.pt                  # Trained main model weights
│   └── drowning/
├── dataset/
│   ├── train/                   # Training images and labels
│   ├── valid/                   # Validation set
│   ├── test/                    # Test split
│   └── data.yaml                # Dataset configuration
├── scripts/
│   ├── train_yolov8.py          # Training entry point
│   ├── inference_yolov8.py      # Batch or live inference helper
│   ├── extract_frames.py        # Frame extraction utility
│   └── check_class_distribution.py
├── data/
│   ├── alerts/                  # Alert snapshots and CSV logs
│   ├── raw_videos/              # Camera/video samples
│   ├── frames/                  # Extracted and stored frames
│   ├── logs/                    # Runtime or backend logs
│   └── ...
├── docs/
│   ├── COASTVISION_SYSTEM_DESIGN.md
│   ├── project_plan.md
│   ├── dashboard_integration.md
│   ├── mobile_dev_client_workflow.md
│   ├── screenshots/
│   └── ...
├── runs/
│   └── detect/
├── yolov5/                     # Reference YOLOv5 code and utilities
├── YOLOv8/                     # YOLOv8 reference code and model assets
├── requirements.txt            # Python dependencies
├── README.md
├── run_backend.ps1             # Backend startup script
├── run_frontend.ps1            # Frontend startup script
├── sample.py
├── yolo11n.pt                  # Base YOLO model file
├── yolov8n.pt                  # Base YOLOv8 model file
└── ...
```

This structure reflects the actual system flow: model assets and training data support inference, backend handles alerts and API services, web dashboard provides monitoring and analytics, and the mobile app supports lifeguard response and live operational awareness.

> **Current persistence:** The backend currently uses local JSON/CSV files and in-memory runtime state for several records. Supabase and production deployment described below are plans, not currently configured services.

---

## How It Works

### 1. Zone monitoring
The system identifies one or more camera/video zones and creates a monitoring worker for each area. These workers process incoming frames continuously.

### 2. Inference process
Each frame is resized and passed to the YOLO model for object detection. The model identifies relevant classes and confidence values, which are then interpreted by the backend logic.

### 3. Decision-making layer
After detection, the backend checks if the confidence and class match a risky condition. If yes, it creates an alert and stores metadata such as zone, timestamp, label, and confidence.

### 4. Notification and response
The alert is sent to assigned lifeguards and visible in the dashboard. The lifeguard responds by acknowledging, confirming arrival, or marking the incident resolved.

### 5. Analytics and reporting
The system stores response status, timing, and severity information so that users can analyse response performance, audit incidents, and improve operational efficiency.

---

## Quick Start

### 1) Create a virtual environment

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

### 2) Install dependencies

```powershell
pip install -r requirements.txt
```

### 3) Start the backend

```powershell
.\run_backend.ps1
```

### 4) Start the dashboard frontend

```powershell
npm --prefix frontend/web install
npm --prefix frontend/web run dev
```

Or use the project launcher:

```powershell
.\run_frontend.ps1
```

### 5) Open the app

- Dashboard: `http://localhost:5173`
- Backend API: `http://127.0.0.1:8000/api/health`

---

## Environment Variables

The backend uses environment configuration for inference and video processing behavior.

| Variable | Purpose | Example |
|---|---|---|
| `COASTVISION_DEVICE` | Set inference device | `cuda:0` |
| `COASTVISION_REQUIRE_CUDA` | Force CUDA requirement for startup | `1` |
| `COASTVISION_HALF` | Use half precision where supported | `1` |
| `COASTVISION_VIDEO_DIR` | Override source video directory | `C:\path\to\videos` |
| `COASTVISION_IMGSZ` | YOLO input resolution | `640` |
| `COASTVISION_FPS` | Processing FPS cap | `12` |
| `COASTVISION_INFER_EVERY` | Infer every Nth frame | `2` |
| `COASTVISION_MAX_DET` | Maximum detection boxes per frame | `100` |
| `COASTVISION_MAX_SIDE` | Resize guard for large frames | `960` |

---

## Future Supabase Integration

Supabase is a planned persistence and identity layer. It is **not currently required to run CoastVision**. The intended design keeps the Python backend responsible for video ingestion, YOLO inference, and alert decisions; Supabase would provide durable application data and selected managed services.

```mermaid
flowchart LR
    A[Camera / video source] --> B[CoastVision Python backend]
    B --> C[YOLO inference and alert engine]
    C --> D[Supabase Postgres]
    C --> E[Supabase Storage: snapshots and media]
    D --> F[Backend REST and realtime events]
    F --> G[Web dashboard]
    F --> H[Mobile lifeguard app]
    G --> I[Authenticated CoastVision API]
    H --> I
    I --> D
```

### Proposed responsibilities

- **Supabase Postgres:** Store organizations/sites, zones, video-source metadata, lifeguard profiles and assignments, alerts, response events, and audit records.
- **Supabase Auth:** Provide managed identity for administrators and lifeguards if it fits the final sign-in workflow. The backend must still authorize each action against the user's role and organization/site assignments.
- **Supabase Storage:** Store alert snapshots and approved profile media. Keep large continuous video streams in a dedicated streaming/media service rather than treating object storage as a live video transport.
- **Supabase Realtime:** Optionally notify clients of committed alert or response changes. The backend remains the source of truth for AI detections and operational state.

### Safe migration sequence

1. Define and review a relational schema, including organization/site ownership, foreign keys, indexes, timestamps, and response-event history.
2. Add a repository/data-access layer in the backend so routes and detection workers do not depend directly on Supabase-specific calls.
3. Migrate JSON/CSV data with an idempotent import tool, validation totals, duplicate checks, and a documented backup/rollback procedure.
4. Run file and database persistence in parallel in a staging environment; compare results before switching reads and writes.
5. Move production traffic only after response transitions, alert delivery, reconnect behavior, and recovery have been tested.

### Security requirements

- Keep Supabase service-role credentials on the backend only; never bundle them into the web or mobile application.
- Store credentials in deployment secrets or environment configuration, not in source control.
- Enable Row Level Security for client-accessible tables and scope policies to the authenticated user and organization/site.
- Prefer backend-mediated writes for safety-critical alerts and response transitions; validate permissions and state transitions server-side.
- Use separate development, staging, and production projects, with least-privilege keys and a credential-rotation procedure.
- Define retention, backup, deletion, and access-audit policies before storing identifiable or sensitive footage.

---

## Production Roadmap

Production deployment is a future phase. The current Quick Start is for local development and should not be treated as a hardened public deployment.

### Phase 1 — Stabilize the application

- Add automated backend, web, and mobile checks for login, assigned-zone access, alert delivery, and the complete response lifecycle.
- Add integration tests for duplicate/out-of-order responses, reconnects, and multiple lifeguards handling the same alert.
- Establish detection quality measurements across representative lighting, weather, camera angles, and water conditions.
- Keep a human responder in the decision loop; AI alerts are decision support, not a substitute for emergency procedures.

### Phase 2 — Externalize and secure data

- Implement and verify the Supabase/database migration described above.
- Move local-only session state and critical alert/response records to durable storage.
- Add role-based access, tenant/site isolation, audit trails, data retention rules, and tested backup restoration.
- Store media outside the application container and restrict access to snapshots and video sources.

### Phase 3 — Deploy safely

- Package the backend and frontends with reproducible builds; deploy inference on hardware with supported GPU resources or a measured CPU fallback.
- Separate video ingest/inference from public API serving where load requires it; use a media gateway for RTSP/RTMP ingest and WebRTC or HLS playback.
- Put public services behind HTTPS and a reverse proxy; configure strict CORS, request limits, health checks, and secret management.
- Use separate staging and production environments, controlled database migrations, and a rollback plan for every release.
- Avoid exposing camera URLs or unauthenticated media endpoints publicly.

### Phase 4 — Operate and improve

- Centralize structured logs, metrics, error reporting, alert-delivery health, inference latency, and stream availability.
- Define on-call ownership, incident response procedures, service-level objectives, and capacity limits per site.
- Test failover, database restore, network loss, stream reconnection, and degraded-mode behavior.
- Review model performance and false-positive/false-negative rates regularly before expanding to new sites.

Track implementation progress in [docs/ROADMAP_ENTERPRISE.md](docs/ROADMAP_ENTERPRISE.md). This README roadmap describes intended work; it does not claim that production controls or Supabase integration are already available.

---

## Key API Endpoints

### Core system endpoints
- `GET /api/health`
- `GET /api/zones`
- `GET /api/analysis`
- `GET /api/alerts`

### Video endpoints
- `GET /api/zones/<zone_id>/frame.jpg`
- `GET /api/zones/<zone_id>/stream.mjpg`
- `GET /api/zones/<zone_id>/hls/stream.m3u8`
- `GET /api/zones/<zone_id>/detections`

### Lifeguard endpoints
- `GET /api/lifeguards`
- `POST /api/lifeguards/register`
- `POST /api/lifeguards/<lg_id>/assign`
- `GET /api/lifeguards/<lg_id>/alerts`
- `POST /api/lifeguards/<lg_id>/respond`
- `POST /api/lifeguards/<lg_id>/heartbeat`

### Analytics endpoints
- `GET /api/analytics/crowd-status`
- `GET /api/analytics/crowd-alerts`
- `GET /api/analytics/response-times`

---

## Documentation

The repository contains several supporting documents for training, implementation detail, and project planning.

- `docs/COASTVISION_SYSTEM_DESIGN.md` — architecture, flow, system design, and report-ready diagrams
- `docs/project_plan.md` — original implementation plan and milestone overview
- `docs/dashboard_integration.md` — dashboard integration guidance
- `docs/colab_training.md` — training workflow instructions
- `docs/colab_training_full_example.md` — full training pipeline example
- `docs/colab_training_with_auto_backup.md` — backup-aware training notes

---

## Future Enhancements

- Multi-frame temporal analysis to reduce false alarms
- More robust model calibration for different water conditions
- Stronger database-backed alert persistence
- Real RTSP stream support for live camera ingestion
- Background push notifications for mobile devices
- Advanced zone heatmaps and risk score mapping
- Better model accuracy through expanded datasets and retraining

---

## License

This project is intended for academic, research, and practical safety-related use unless otherwise specified.

---

## Summary

CoastVision brings together computer vision, monitoring, analytics, and real-world safety response into a single system. It is designed not only to detect risky events but also to support human decision-making and response coordination through a clear dashboard and mobile interface.

The overall idea is simple:

> Video feeds are monitored in real time, risky events are detected by AI, alerts are routed to lifeguards, and response actions are recorded for analytics and operational improvement.

