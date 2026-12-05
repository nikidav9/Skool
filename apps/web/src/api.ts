import type { ApiErrorBody, AuthPayload } from '../../../packages/contracts/src/index';
import { previewAuth, previewDashboard, previewFinance, previewHomework, previewLessons, previewStudents } from './staticPreview';

const API_PREFIX = '/api/v1';
export const isStaticPreview = import.meta.env.VITE_STATIC_PREVIEW === 'true';
let csrfToken = '';

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export function setCsrfToken(token: string): void {
  csrfToken = token;
}

function staticPreviewRequest<T>(path: string, method: string): T {
  if (method.toUpperCase() !== 'GET') {
    throw new ApiError('Это публичный статический предпросмотр: данные синтетические, изменения отключены и не сохраняются.', 405, 'STATIC_PREVIEW_READ_ONLY');
  }

  const [route, queryString = ''] = path.split('?');
  const query = new URLSearchParams(queryString);
  if (route === '/students') {
    const search = query.get('search')?.trim().toLocaleLowerCase('ru') ?? '';
    const status = query.get('status');
    const items = previewStudents.filter((student) => {
      const matchesSearch = !search || `${student.fullName} ${student.subject} ${student.level}`.toLocaleLowerCase('ru').includes(search);
      return matchesSearch && (!status || student.status === status);
    });
    return { items, nextCursor: null } as T;
  }

  if (route.startsWith('/students/')) {
    const student = previewStudents.find(item => item.id === route.slice('/students/'.length));
    if (!student) throw new ApiError('Ученик не найден.', 404, 'STUDENT_NOT_FOUND');
    return { ...student, privateNotes: student.fullName === 'София Петрова' ? 'Хорошо решает задачи на сохранение энергии. На следующем уроке повторить выбор системы отсчёта.' : '' } as T;
  }
  const responses: Record<string, unknown> = {
    '/auth/me': previewAuth,
    '/dashboard/summary': previewDashboard,
    '/lessons': { items: previewLessons },
    '/homework': { items: previewHomework },
    '/finance/summary': previewFinance,
  };
  if (!(route in responses)) {
    throw new ApiError('Для этого маршрута нет данных в статическом предпросмотре.', 404, 'STATIC_PREVIEW_ROUTE_NOT_FOUND');
  }
  return responses[route] as T;
}

export async function api<T>(path: string, options: { method?: string; body?: unknown; headers?: Record<string, string> } = {}): Promise<T> {
  const method = options.method ?? 'GET';
  if (isStaticPreview) return staticPreviewRequest<T>(path, method);
  const mutating = !['GET', 'HEAD', 'OPTIONS'].includes(method.toUpperCase());
  const headers: Record<string, string> = { Accept: 'application/json', ...options.headers };
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (mutating && !path.startsWith('/auth/')) {
    if (!csrfToken) throw new ApiError('Сессия устарела. Обновите страницу и войдите снова.', 403, 'CSRF_TOKEN_MISSING');
    headers['X-CSRF-Token'] = csrfToken;
  }

  let response: Response;
  try {
    response = await fetch(`${API_PREFIX}${path}`, {
      method,
      credentials: 'same-origin',
      headers,
      ...(options.body === undefined ? {} : { body: JSON.stringify(options.body) }),
    });
  } catch {
    throw new ApiError('Не удалось связаться с сервером. Проверьте подключение и повторите попытку.', 0, 'NETWORK_ERROR');
  }

  if (response.status === 204) return undefined as T;
  const json = await response.json().catch(() => null) as Record<string, unknown> | ApiErrorBody | null;
  if (!response.ok) {
    const error = json && typeof json === 'object' && 'error' in json ? (json as ApiErrorBody).error : undefined;
    throw new ApiError(
      error?.message ?? 'Не удалось выполнить запрос.',
      response.status,
      error?.code ?? 'REQUEST_FAILED',
      error?.details,
    );
  }
  if (json && typeof json === 'object' && 'csrfToken' in json && typeof json.csrfToken === 'string') {
    setCsrfToken(json.csrfToken);
  }
  return json as T;
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Произошла неизвестная ошибка.';
}

export type AuthResponse = AuthPayload;
