# CronNhost

GitHub Actions cron job for running a small CRUD cycle against Nhost.

## Schedule

The workflow runs at 05:12, 11:12, 17:12, and 23:12 Asia/Taipei every day.

GitHub Actions uses UTC, so the cron expression is:

```cron
12 21,3,9,15 * * *
```

## Required GitHub settings

Add these repository secrets:

- `NHOST_GRAPHQL_URL`: Nhost Hasura GraphQL endpoint.
- `NHOST_ADMIN_SECRET`: Hasura admin secret.

Optional repository variables:

- `NHOST_CRUD_TABLE`: table name to CRUD. Defaults to `cron_pings`.
- `NHOST_KEEP_RECORD`: set to `1` to keep inserted rows. Defaults to `0`, which deletes the row after create/read/update.

## Default table

The default script expects a table named `cron_pings` with these columns:

- `id uuid` primary key with a default value.
- `message text`.
- `run_at timestamptz`.

Run manually from GitHub Actions with `workflow_dispatch`, or locally with:

```sh
NHOST_GRAPHQL_URL="https://PROJECT.nhost.run/v1/graphql" \
NHOST_ADMIN_SECRET="secret" \
npm run cron
```
