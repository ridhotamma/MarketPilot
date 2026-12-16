import type { LlmErrorCode } from '~/shared/types';

export class LlmError extends Error {
  readonly code: LlmErrorCode;
  readonly status?: number;
  readonly details?: string;
  readonly providerId?: string;

  constructor(code: LlmErrorCode, message: string, options: { status?: number; details?: string; providerId?: string } = {}) {
    super(message);
    this.name = 'LlmError';
    this.code = code;
    this.status = options.status;
    this.details = options.details;
    this.providerId = options.providerId;
  }
}
