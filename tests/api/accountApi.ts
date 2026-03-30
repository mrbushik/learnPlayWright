import { APIRequestContext } from '@playwright/test';

export type DeleteResult = {
  ok: boolean;
  url?: string;
  status?: number;
  body?: string;
  message?: string;
};

export async function deleteAccountApi(
  request: APIRequestContext,
  baseUrl = 'https://www.automationexercise.com',
  data?: Record<string, unknown>
): Promise<DeleteResult> {
  const endpoints = [
    '/api/deleteAccount',
    '/api/delete_account',
    '/delete_account',
    '/api/delete-account',
    '/api/v1/delete_account'
  ];

  for (const ep of endpoints) {
    const url = baseUrl.replace(/\/$/, '') + ep;
    try {
      const resp = await request.post(url, { data });
      const status = resp.status();
      const body = await resp.text();
      if (resp.ok()) {
        return { ok: true, url, status, body };
      }
      return { ok: false, url, status, body };
    } catch(e) {
console.error(`Error calling ${url}:`, e);
    }
  }

  return { ok: false, message: 'No endpoints succeeded or network errors occurred' };
}
