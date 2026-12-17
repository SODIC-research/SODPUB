# Optional PostgreSQL Operational Audit

SODPUB 1.3.0 introduced the optional PostgreSQL audit layer. The current Unreleased implementation adds a [retained local audit ledger and asynchronous delivery](operational-audit-ledger.md). PostgreSQL remains an optional operational projection; existing audit calls are also retained when it is disabled.

## Purpose

The evidence package remains the canonical scientific output. PostgreSQL is used only as an operational audit index for deployed systems.

## What is stored

The API can persist:

- job metadata
- status transitions
- workflow events
- review decisions
- package download events

## Configuration

PostgreSQL is enabled when either `DATABASE_URL` or the following variables are set:

```text
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_DB=sodpub
POSTGRES_USER=sodpub
POSTGRES_PASSWORD=sodpub
```

The schema is available in:

```text
infra/db/003_optional_operational_audit.sql
```

## API

Audit events can be queried with:

```text
GET /api/jobs/:jobId/audit-events
```

If PostgreSQL is not configured, the endpoint now returns retained local events with `enabled: false` and `retained: true`. When reachable, bounded historical PostgreSQL events are merged with local events by stable event ID. Source/availability/truncation fields distinguish this view from a complete retained history. The new operator endpoints and paginated local record history are documented in the [ledger architecture](operational-audit-ledger.md).

Local retention defaults to 512 MiB of committed record JSON via `SODPUB_AUDIT_MAX_MB`; existing records are not automatically deleted. A new/changed database destination with retained history requires explicit scope confirmation in the service dashboard. Database outages leave retained records pending for retry instead of requiring direct SQL success for each audit call. Domain actions and audit storage do not share a transaction. Functional/replay verification remains deferred.

## Scientific Role

The file-based evidence package is still the stable artifact for reproducibility. PostgreSQL helps operators monitor runs across a deployed instance and supports process analysis across multiple jobs.
