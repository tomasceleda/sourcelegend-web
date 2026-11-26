import { odata, TableClient } from '@azure/data-tables';
import type { TableEntity, TransactionAction } from '@azure/data-tables';
import type { TokenCredential } from '@azure/identity';
import type { Op, Row, Table } from '../deps.ts';

const P = 'r', JSON_SUFFIX = '_json', MAX_OPS = 100;
const SERVICE_FIELDS = new Set(['partitionKey', 'rowKey', 'timestamp', 'etag']);
type Failure = { statusCode?: number; code?: string };

// Strings, numbers and booleans as they are; anything else as JSON text under <field>_json; a null left out.
export function toEntity({ key, etag: _, ...fields }: Row): TableEntity {
  const entity: TableEntity = { partitionKey: P, rowKey: key };
  for (const [name, value] of Object.entries(fields)) {
    if (name.endsWith(JSON_SUFFIX)) throw new Error(`table: the field ${name} ends like the JSON encoding; rename it`);
    if (value === null || value === undefined) continue;
    const plain = typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean';
    entity[plain ? name : `${name}${JSON_SUFFIX}`] = plain ? value : JSON.stringify(value);
  }
  return entity;
}

export function fromEntity(entity: Record<string, unknown>): Row {
  if (typeof entity.etag !== 'string') throw new Error(`table: the row ${String(entity.rowKey)} came back without its etag`);
  const row: Row = { key: String(entity.rowKey), etag: entity.etag };
  for (const [name, value] of Object.entries(entity)) {
    if (SERVICE_FIELDS.has(name) || name.startsWith('odata.')) continue;
    const json = name.endsWith(JSON_SUFFIX) && typeof value === 'string';
    row[json ? name.slice(0, -JSON_SUFFIX.length) : name] = json ? JSON.parse(value) : value;
  }
  return row;
}

// One transaction: at most 100 ops, each row once (Azure's rules), refused here rather than split.
export function actions(ops: Op[]): TransactionAction[] {
  if (ops.length > MAX_OPS) throw new Error(`table: a commit takes at most ${MAX_OPS} ops, not ${ops.length}`);
  const keys = ops.map((op) => ('del' in op ? op.del : 'put' in op ? op.put.key : op.set.key));
  const twice = keys.find((key, i) => keys.indexOf(key) !== i);
  if (twice !== undefined) throw new Error(`table: a commit names the row ${twice} twice`);
  return ops.map((op): TransactionAction => {
    if ('put' in op) return ['create', toEntity(op.put)];
    if ('set' in op) return ['update', toEntity(op.set), 'Replace', { etag: op.set.etag ?? '*' }];
    return ['delete', { partitionKey: P, rowKey: op.del }];
  });
}

// 409: the row exists; 412: its etag is stale; 404: it's gone. A lost race, unlike a missing table, which is an error.
const failed = (err: unknown, statuses: number[]) => statuses.includes((err as Failure).statusCode ?? 0) && (err as Failure).code !== 'TableNotFound';
export const isConflict = (err: unknown) => failed(err, [409, 412, 404]);

// The rows of partition 'r' whose key starts with the prefix: a RowKey range.
export function rangeFilter(prefix: string): string {
  const end = prefix.slice(0, -1) + String.fromCharCode(prefix.charCodeAt(prefix.length - 1) + 1);
  return odata`PartitionKey eq ${P}` + (prefix ? odata` and RowKey ge ${prefix} and RowKey lt ${end}` : '');
}

export function azureTable(credential: TokenCredential, account: string, name: string): Table {
  const client = new TableClient(`https://${account}.table.core.windows.net`, name, credential);
  return {
    get: (key) => client.getEntity(P, key).then(fromEntity, (err) => (failed(err, [404]) ? null : Promise.reject(err))),
    async list(prefix) {
      const rows: Row[] = [];
      for await (const entity of client.listEntities({ queryOptions: { filter: rangeFilter(prefix) } })) rows.push(fromEntity(entity));
      return rows;
    },
    commit: async (ops) => ops.length === 0 || client.submitTransaction(actions(ops)).then(() => true, (err) => (isConflict(err) ? false : Promise.reject(err))),
  };
}
