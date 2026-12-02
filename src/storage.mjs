import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { MongoClient } from 'mongodb';

export function sqliteStore(path) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 3000;
    CREATE TABLE IF NOT EXISTS companies (id TEXT PRIMARY KEY, data TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS rooms (code TEXT PRIMARY KEY, data TEXT NOT NULL);
    BEGIN IMMEDIATE;
  `);
  try {
    const legacy = !db.prepare("SELECT 1 FROM sqlite_master WHERE name='sessions'").get();
    db.exec(`
      CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, company_id TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS save_keys (company_id TEXT PRIMARY KEY, digest TEXT NOT NULL UNIQUE);
    `);
    if (legacy) db.exec('INSERT INTO sessions SELECT id, id FROM companies');
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    db.close();
    throw error;
  }

  const tables = {
    companies: ['id', 'data'],
    rooms: ['code', 'data'],
    sessions: ['token', 'company_id'],
    save_keys: ['company_id', 'digest'],
  };
  const access = Object.fromEntries(Object.entries(tables).map(([table, [key, field]]) => {
    const read = db.prepare(`SELECT ${field} AS value FROM ${table} WHERE ${key} = ?`);
    const write = db.prepare(`INSERT INTO ${table} (${key}, ${field}) VALUES (?, ?)
      ON CONFLICT(${key}) DO UPDATE SET ${field}=excluded.${field}`);
    const remove = db.prepare(`DELETE FROM ${table} WHERE ${key} = ?`);
    return [table, {
      read(id) {
        const value = read.get(id)?.value;
        return field === 'data' && value !== undefined ? JSON.parse(value) : value;
      },
      write: (id, value) => write.run(id, field === 'data' ? JSON.stringify(value) : value),
      remove: (id) => remove.run(id),
    }];
  }));
  const lookup = db.prepare('SELECT company_id AS id FROM save_keys WHERE digest = ?');
  const operations = { ...access, findSave: (digest) => lookup.get(digest)?.id };
  let tail = Promise.resolve();
  return {
    transact(run) {
      const task = tail.then(async () => {
        db.exec('BEGIN IMMEDIATE');
        try {
          const result = await run(operations);
          db.exec('COMMIT');
          return result;
        } catch (error) {
          db.exec('ROLLBACK');
          throw error;
        }
      });
      tail = task.catch(() => {});
      return task;
    },
    close: () => db.close(),
  };
}

export async function mongoStore(uri, name) {
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 6500 });
  try {
    await client.connect();
    const db = client.db(name);
    await db.command({ ping: 1 });
    await db.collection('save_keys').createIndex({ value: 1 }, { unique: true });
    return {
      transact(run) {
        return client.withSession((session) => session.withTransaction(async () => {
          const access = Object.fromEntries(['companies', 'rooms', 'sessions', 'save_keys'].map((table) => {
            const collection = db.collection(table);
            return [table, {
              read: async (id) => (await collection.findOne({ _id: id }, { session }))?.value,
              write: (id, value) => collection.updateOne({ _id: id }, { $set: { value } }, { upsert: true, session }),
              remove: (id) => collection.deleteOne({ _id: id }, { session }),
            }];
          }));
          const findSave = async (value) => (await db.collection('save_keys').findOne({ value }, { session }))?._id;
          return run({ ...access, findSave });
        }, { readConcern: { level: 'snapshot' }, writeConcern: { w: 'majority' } }));
      },
      close: () => client.close(),
    };
  } catch (error) {
    await client.close();
    throw error;
  }
}
