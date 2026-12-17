import http from 'node:http';
import https from 'node:https';

export interface HttpResponse {
  status: number;
  statusText: string;
  body: string;
}

/**
 * Build-time HTTP GET using Node's own http/https clients.
 *
 * Next.js patches global fetch to track static/dynamic rendering and to persist
 * responses in its Data Cache. This frontend needs the opposite: every build
 * must read fresh content from the API (an unavailable API must fail the build,
 * never fall back to a cached response). Using Node's client directly keeps the
 * build uncached while remaining statically exportable.
 */
export function httpGet(
  url: string,
  options: { timeoutMs: number; accept: string },
): Promise<HttpResponse> {
  return new Promise((resolve, reject) => {
    const target = new URL(url);
    const client = target.protocol === 'https:' ? https : http;
    const request = client.get(target, { headers: { accept: options.accept } }, (response) => {
      const chunks: Buffer[] = [];
      response.on('data', (chunk: Buffer) => chunks.push(chunk));
      response.on('error', (error) => reject(error));
      response.on('end', () => {
        resolve({
          status: response.statusCode ?? 0,
          statusText: response.statusMessage ?? '',
          body: Buffer.concat(chunks).toString('utf8'),
        });
      });
    });

    const timer = setTimeout(() => {
      request.destroy(new Error(`timeout after ${options.timeoutMs}ms`));
    }, options.timeoutMs);

    request.on('error', (error) => {
      clearTimeout(timer);
      reject(error);
    });
    request.on('close', () => clearTimeout(timer));
  });
}
