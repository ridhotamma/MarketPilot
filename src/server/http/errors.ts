/** Format Elysia validation errors into compact API detail items. */
export function validationDetails(error: unknown): { path?: string; message: string }[] {
  const all = (error as { all?: { path?: string; summary?: string; message?: string }[] })?.all;
  if (Array.isArray(all)) {
    return all.slice(0, 8).map((item) => ({ path: item.path, message: item.summary ?? item.message ?? 'Invalid value' }));
  }
  return [{ message: error instanceof Error ? error.message : 'Invalid request' }];
}
