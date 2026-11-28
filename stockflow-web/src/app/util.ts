import { HttpErrorResponse } from '@angular/common/http';

export function errorMessage(err: unknown, fallback: string): string {
  const e = err as HttpErrorResponse;

  if (e?.status === 0) return 'Cannot reach the server. Is the API running?';
  if (e?.status === 403) return 'You do not have permission to do this.';

  // The API returns plain text for 400 and 409 errors
  const body = e?.error;
  if (typeof body === 'string' && body.length > 0) return body;
  if (body?.title) return body.title;

  return fallback;
}
// Saves a downloaded file (for example a CSV report) on the user's computer
export function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();

  // Give the browser a moment to start the download before releasing the file
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}