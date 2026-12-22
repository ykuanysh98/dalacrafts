// Minimal ambient declarations for the Node.js built-ins used in server/
// (keeps devDependencies unchanged; remove if @types/node is installed later).
declare namespace NodeJS {
  interface ErrnoException extends Error {
    code?: string
  }
  interface ProcessEnv {
    [key: string]: string | undefined
  }
  interface Process {
    env: ProcessEnv
    pid: number
    cwd(): string
  }
}

declare const process: NodeJS.Process

interface Buffer extends Uint8Array {
  toString(encoding?: 'utf8' | 'base64url'): string
}

declare const Buffer: {
  from(input: string, encoding?: 'utf8' | 'base64url'): Buffer
}

declare module 'node:crypto' {
  interface Hash {
    update(data: string): Hash
    digest(): Buffer
    digest(encoding: 'base64url'): string
  }
  export function createHash(algorithm: string): Hash
  export function createHmac(algorithm: string, key: string | Buffer): Hash
  export function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean
  export function randomUUID(): string
}

declare module 'node:fs' {
  export function createReadStream(path: string, options?: { start?: number; end?: number }): unknown
  export function rmSync(path: string, options?: { recursive?: boolean; force?: boolean }): void
}

declare module 'node:fs/promises' {
  export interface FileStats {
    size: number
    mtimeMs: number
    mtime: Date
    isFile(): boolean
    isDirectory(): boolean
  }
  export function copyFile(src: string, dest: string): Promise<void>
  export function mkdir(path: string, options?: { recursive?: boolean }): Promise<string | undefined>
  export function readdir(path: string): Promise<string[]>
  export function readFile(path: string, encoding: 'utf8'): Promise<string>
  export function rename(oldPath: string, newPath: string): Promise<void>
  export function rm(path: string, options?: { recursive?: boolean; force?: boolean }): Promise<void>
  export function stat(path: string): Promise<FileStats>
  export function unlink(path: string): Promise<void>
  export function writeFile(path: string, data: string, encoding: 'utf8'): Promise<void>
  export function writeFile(path: string, data: Uint8Array): Promise<void>
}

declare module 'node:path' {
  const path: {
    sep: string
    basename(p: string): string
    dirname(p: string): string
    extname(p: string): string
    join(...paths: string[]): string
    resolve(...paths: string[]): string
  }
  export default path
}
