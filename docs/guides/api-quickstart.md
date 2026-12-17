# SODPUB API Quickstart

## Upload a CSV

```bash
curl -F file=@examples/datasets/accidents-sample.csv -F title='Accidents sample' http://localhost:8080/api/jobs
```

## Read OpenAPI

```bash
curl http://localhost:8080/api/docs/openapi.json
```

## Read developer guides

```bash
curl http://localhost:8080/api/docs/guides
```

## Validate a job package

```bash
curl http://localhost:8080/api/jobs/<jobId>/validation
```
