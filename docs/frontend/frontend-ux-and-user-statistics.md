# Frontend UX and User Statistics

SODPUB 1.141.0 adds a redesigned frontend and optional user statistics tracking.

## UI Goals

- Make the workflow action-oriented.
- Keep progress visible at all times.
- Make upload, review, artifact inspection, and package download understandable.
- Keep the Research Core prominent.
- Keep Operational Support out of the main scientific workflow.
- Make interactions keyboard-accessible and screen-reader-visible.

## Visual Design

Palette:

```text
#311d1b
#472120
#5d2524
#732928
#892c2c
```

The frontend uses glassmorphism, neumorphic shadows, dark mode, large cards, animated progress, and toast feedback.

## Tracking

The frontend sends anonymous interaction events to:

```text
POST /api/user-statistics/events
```

The schema endpoint is:

```text
GET /api/user-statistics/schema
```

The database table is:

```text
sodpub_frontend_user_statistics
```

Init script:

```text
infra/db/004_frontend_user_statistics.sql
```

Tracked event fields include session id, event name, event category, duration, viewport size, device type, route path, clicked element id/text, optional job id, click coordinates, user agent, metadata, and server timestamp.

## Guided Tour Videos

Local tutorial videos are stored in:

```text
apps/frontend/public/tutorials/upload-guide.mp4
apps/frontend/public/tutorials/progress-guide.mp4
apps/frontend/public/tutorials/review-guide.mp4
```

## Accessibility

The frontend includes:

- skip link
- visible focus styles
- live-region status messages
- keyboard-usable upload control
- semantic button and section labeling
- responsive layout
- reduced-motion media query
