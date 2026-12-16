import { ApiError, parseApiError } from '~/web/api/http';

/**
 * POST a JSON body and consume a Server-Sent Events stream (`data:` frames).
 * Calls `onMessage` with each parsed JSON payload; domain errors are handled by callers.
 */
export async function postEventStream(
  input: string,
  body: unknown,
  onMessage: (payload: unknown) => void,
  headers: Record<string, string> = {},
  signal?: AbortSignal,
): Promise<void> {
  let response: Response;
  try {
    response = await fetch(input, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'text/event-stream', ...headers },
      body: JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new ApiError('Could not reach the MarketPilot server. Check that the server is still running.', { code: 'network' });
  }
  if (!response.ok) throw await parseApiError(response);
  if (!response.body) throw new ApiError('This browser does not support streaming responses.', { code: 'stream_unsupported' });

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  const handleChunk = (chunk: string) => {
    const dataLines = chunk
      .split('\n')
      .filter((line) => line.startsWith('data:'))
      .map((line) => line.slice(5).trimStart());
    if (dataLines.length === 0) return;
    try {
      onMessage(JSON.parse(dataLines.join('\n')));
    } catch {
      // Ignore malformed frames from partial chunks.
    }
  };

  try {
    while (true) {
      const { done, value } = await reader.read();
      buffer += decoder.decode(value ?? new Uint8Array(), { stream: !done });
      buffer = buffer.replace(/\r\n/g, '\n');
      let boundary = buffer.indexOf('\n\n');
      while (boundary !== -1) {
        handleChunk(buffer.slice(0, boundary));
        buffer = buffer.slice(boundary + 2);
        boundary = buffer.indexOf('\n\n');
      }
      if (done) break;
    }
    if (buffer.trim()) handleChunk(buffer);
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new ApiError('The connection to the server was interrupted during analysis. Please try again.', {
      code: 'stream_interrupted',
    });
  }
}
