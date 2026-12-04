export interface Link {
  send(message: unknown): void;
  close(): void;
  readonly open: boolean;
}
