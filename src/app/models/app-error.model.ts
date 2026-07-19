export type AppErrorKind = 'network' | 'not-found' | 'server' | 'unknown';

export interface AppError {
  kind: AppErrorKind;
  message: string;
  status?: number;
}
