import { promises as fs } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { randomUUID } from 'crypto';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', '..', 'data');

// One promise chain per collection so writes happen one at a time
const queues = new Map();

function runExclusive(name, task) {
  const previous = queues.get(name) || Promise.resolve();
  const result = previous.then(task);
  queues.set(name, result.catch(() => {}));
  return result;
}

export class Collection {
  constructor(name) {
    this.name = name;
    this.file = path.join(DATA_DIR, `${name}.json`);
  }

  async #read() {
    try {
      const raw = await fs.readFile(this.file, 'utf-8');
      return raw.trim() ? JSON.parse(raw) : [];
    } catch (err) {
      if (err.code === 'ENOENT') {
        await fs.mkdir(DATA_DIR, { recursive: true });
        await fs.writeFile(this.file, '[]');
        return [];
      }
      throw err;
    }
  }

  async #write(records) {
    const json = JSON.stringify(records, null, 2);
    const tmp = `${this.file}.tmp`;
    await fs.writeFile(tmp, json);

    const MAX_ATTEMPTS = 5;
    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      try {
        await fs.rename(tmp, this.file);
        return;
      } catch (err) {
        // Windows may briefly lock the file (antivirus, indexer, editor)
        if (!['EPERM', 'EBUSY', 'EACCES'].includes(err.code)) throw err;

        if (attempt === MAX_ATTEMPTS) {
          // Last resort: write directly to the real file
          await fs.writeFile(this.file, json);
          await fs.rm(tmp, { force: true });
          return;
        }
        await new Promise((resolve) => setTimeout(resolve, 50 * attempt));
      }
    }
  }

  // ---------- READ operations ----------
  async findAll(filterFn = null) {
    const records = await this.#read();
    return filterFn ? records.filter(filterFn) : records;
  }

  async findById(id) {
    const records = await this.#read();
    return records.find((r) => r.id === id) || null;
  }

  async findOne(filterFn) {
    const records = await this.#read();
    return records.find(filterFn) || null;
  }

  // ---------- WRITE operations ----------
  create(data) {
    return runExclusive(this.name, async () => {
      const records = await this.#read();
      const now = new Date().toISOString();
      const record = { id: randomUUID(), ...data, createdAt: now, updatedAt: now };
      records.push(record);
      await this.#write(records);
      return record;
    });
  }

  update(id, changes) {
    return runExclusive(this.name, async () => {
      const records = await this.#read();
      const index = records.findIndex((r) => r.id === id);
      if (index === -1) return null;
      records[index] = {
        ...records[index],
        ...changes,
        id, // id can never be changed
        updatedAt: new Date().toISOString(),
      };
      await this.#write(records);
      return records[index];
    });
  }

  remove(id) {
    return runExclusive(this.name, async () => {
      const records = await this.#read();
      const filtered = records.filter((r) => r.id !== id);
      if (filtered.length === records.length) return false;
      await this.#write(filtered);
      return true;
    });
  }

  // Remove every record matching the filter. Returns how many were removed.
  removeWhere(filterFn) {
    return runExclusive(this.name, async () => {
      const records = await this.#read();
      const remaining = records.filter((r) => !filterFn(r));
      const removedCount = records.length - remaining.length;
      if (removedCount > 0) await this.#write(remaining);
      return removedCount;
    });
  }
}
