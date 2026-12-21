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

declare module 'node:fs/promises' {
  export function mkdir(path: string, options?: { recursive?: boolean }): Promise<string | undefined>
  export function readFile(path: string, encoding: 'utf8'): Promise<string>
  export function writeFile(path: string, data: string, encoding: 'utf8'): Promise<void>
  export function rename(oldPath: string, newPath: string): Promise<void>
  export function unlink(path: string): Promise<void>
}

declare module 'node:path' {
  const path: {
    dirname(p: string): string
    resolve(...paths: string[]): string
  }
  export default path
}

