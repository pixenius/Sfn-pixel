import * as fs from "fs";
import * as path from "path";

export interface StoredUser {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  newsletter: boolean;
  createdAt: string;
}

export interface StoredSession {
  token: string;
  userId: string;
  createdAt: string;
  expiresAt: string;
}

export interface StoredExportEvent {
  id: string;
  userId: string;
  payload: unknown;
  createdAt: string;
}

interface DatabaseShape {
  users: StoredUser[];
  sessions: StoredSession[];
  exports: StoredExportEvent[];
}

const emptyDatabase = (): DatabaseShape => ({
  users: [],
  sessions: [],
  exports: [],
});

export class JsonFileStore {
  private readonly filePath: string;

  constructor(dataDir: string) {
    fs.mkdirSync(dataDir, { recursive: true });
    this.filePath = path.join(dataDir, "sfn-ink-suite-api.json");

    if (!fs.existsSync(this.filePath)) {
      this.write(emptyDatabase());
    }
  }

  findUserByEmail(email: string): StoredUser | undefined {
    return this.read().users.find((user) => user.email.toLowerCase() === email.toLowerCase());
  }

  findUserById(userId: string): StoredUser | undefined {
    return this.read().users.find((user) => user.id === userId);
  }

  insertUser(user: StoredUser): void {
    const database = this.read();
    database.users.push(user);
    this.write(database);
  }

  insertSession(session: StoredSession): void {
    const database = this.read();
    database.sessions = database.sessions.filter((item) => new Date(item.expiresAt).getTime() > Date.now());
    database.sessions.push(session);
    this.write(database);
  }

  findSession(token: string): StoredSession | undefined {
    const database = this.read();
    const session = database.sessions.find((item) => item.token === token);

    if (!session || new Date(session.expiresAt).getTime() <= Date.now()) {
      return undefined;
    }

    return session;
  }

  insertExport(event: StoredExportEvent): void {
    const database = this.read();
    database.exports.push(event);
    this.write(database);
  }

  private read(): DatabaseShape {
    return JSON.parse(fs.readFileSync(this.filePath, "utf8")) as DatabaseShape;
  }

  private write(database: DatabaseShape): void {
    fs.writeFileSync(this.filePath, `${JSON.stringify(database, null, 2)}\n`);
  }
}
