import Database from 'better-sqlite3';
export declare const db: Database.Database;
export type Role = 'admin' | 'user';
export interface UserRow {
    id: number;
    username: string;
    password_hash: string;
    role: Role;
}
export declare function countUsers(): number;
export declare function createUser(username: string, passwordHash: string, role: Role): UserRow;
export declare function findUserByUsername(username: string): UserRow | undefined;
export declare function findUserById(id: number): UserRow | undefined;
export interface FileRow {
    id: number;
    owner_id: number;
    stored_name: string;
    original_name: string;
    uploaded_at: string;
}
export interface FileWithOwner {
    id: number;
    originalName: string;
    owner: string;
    uploadedAt: string;
}
export declare function insertFile(ownerId: number, storedName: string, originalName: string): number;
export declare function listAllFiles(): FileWithOwner[];
export declare function listFilesForUser(ownerId: number): FileWithOwner[];
export declare function getFileById(id: number): FileRow | undefined;
//# sourceMappingURL=db.d.ts.map