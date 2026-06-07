const graphqlUrl = process.env.NHOST_GRAPHQL_URL;
const adminSecret = process.env.NHOST_ADMIN_SECRET;
const table = process.env.NHOST_CRUD_TABLE || 'cron_pings';
const keepRecord = process.env.NHOST_KEEP_RECORD === '1';

if (!graphqlUrl) {
  throw new Error('Missing NHOST_GRAPHQL_URL.');
}

if (!adminSecret) {
  throw new Error('Missing NHOST_ADMIN_SECRET.');
}

if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(table)) {
  throw new Error('NHOST_CRUD_TABLE must be a valid GraphQL identifier.');
}

const now = new Date().toISOString();
const message = `CronNhost ${now}`;

async function graphql(operationName, query, variables = {}) {
  const response = await fetch(graphqlUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-hasura-admin-secret': adminSecret
    },
    body: JSON.stringify({ operationName, query, variables })
  });

  const responseText = await response.text();
  let payload = null;

  try {
    payload = JSON.parse(responseText);
  } catch {
    payload = null;
  }

  if (!response.ok || payload?.errors?.length) {
    const details = payload ? JSON.stringify(payload) : responseText;
    throw new Error(`${operationName} failed: ${details}`);
  }

  return payload.data;
}

const insertQuery = `
  mutation InsertCronPing($message: String!, $runAt: timestamptz!) {
    insert_${table}_one(object: { message: $message, run_at: $runAt }) {
      id
      message
      run_at
    }
  }
`;

const readQuery = `
  query ReadCronPing($id: uuid!) {
    ${table}_by_pk(id: $id) {
      id
      message
      run_at
    }
  }
`;

const updateQuery = `
  mutation UpdateCronPing($id: uuid!, $message: String!) {
    update_${table}_by_pk(pk_columns: { id: $id }, _set: { message: $message }) {
      id
      message
      run_at
    }
  }
`;

const deleteQuery = `
  mutation DeleteCronPing($id: uuid!) {
    delete_${table}_by_pk(id: $id) {
      id
    }
  }
`;

const inserted = await graphql('InsertCronPing', insertQuery, {
  message,
  runAt: now
});
const id = inserted[`insert_${table}_one`].id;

const read = await graphql('ReadCronPing', readQuery, { id });
if (!read[`${table}_by_pk`]) {
  throw new Error(`Inserted row ${id} was not readable.`);
}

await graphql('UpdateCronPing', updateQuery, {
  id,
  message: `${message} updated`
});

if (!keepRecord) {
  await graphql('DeleteCronPing', deleteQuery, { id });
}

console.log(JSON.stringify({
  ok: true,
  table,
  id,
  kept: keepRecord,
  runAt: now
}, null, 2));
