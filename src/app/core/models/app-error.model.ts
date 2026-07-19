export type AppErrorKind = 'network' | 'not-found' | 'invalid-id' | 'server' | 'unknown';

export interface AppError {
  kind: AppErrorKind;
  message: string;
  status?: number;
}
