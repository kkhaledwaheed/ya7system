export const API_URL = '/api/db';

export function buildApiUrl(query?: string): string {
  if (!query) return API_URL;
  return `${API_URL}${query.startsWith('?') ? query : `?${query}`}`;
}
