import type {
  ClassifyDatasetResponse,
  Dataset,
  Doc,
  DocSummary,
  DownloadResponse,
  DownloadSourcesResponse,
  EvaluateResponse,
  Health,
  ModelSummary,
  Notebook,
  NotebookSummary,
  Overview,
  ParsedDatasetResponse,
  PredictResponse,
  RowsResponse,
  SearchResult,
  UnifyPreviewResponse,
} from './types'

const BASE = '/api'

export class ApiError extends Error {
  status: number
  extra: Record<string, unknown>
  constructor(message: string, status = 500, extra: Record<string, unknown> = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.extra = extra
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(`${BASE}${path}`, {
      headers: init?.body ? { 'Content-Type': 'application/json' } : undefined,
      ...init,
    })
  } catch {
    throw new ApiError('Não foi possível contactar o servidor. Verifique se a API está em execução.', 0)
  }
  const contentType = response.headers.get('content-type') || ''
  const payload = contentType.includes('application/json') ? await response.json() : await response.text()
  if (!response.ok) {
    const message = typeof payload === 'object' && payload?.error ? payload.error : `Pedido falhou (${response.status})`
    const extra = typeof payload === 'object' && payload ? { ...payload } : {}
    delete (extra as { error?: unknown }).error
    throw new ApiError(message, response.status, extra as Record<string, unknown>)
  }
  return payload as T
}

function query(params: Record<string, string | number | undefined>) {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') search.set(key, String(value))
  }
  const text = search.toString()
  return text ? `?${text}` : ''
}

export const api = {
  health: () => request<Health>('/health'),
  overview: () => request<Overview>('/overview'),
  models: () => request<{ models: ModelSummary[] }>('/models'),
  model: (id: string) => request<{ model: ModelSummary }>(`/models/${encodeURIComponent(id)}`),
  datasets: () => request<{ datasets: Dataset[] }>('/datasets'),
  dataset: (id: string) => request<{ dataset: Dataset }>(`/datasets/${encodeURIComponent(id)}`),
  rows: (
    id: string,
    options: { page?: number; pageSize?: number; search?: string; label?: string; sort?: string; dir?: string },
  ) => request<RowsResponse>(`/datasets/${encodeURIComponent(id)}/rows${query(options)}`),
  notebooks: () => request<{ notebooks: NotebookSummary[] }>('/notebooks'),
  notebook: (id: string) => request<{ notebook: Notebook }>(`/notebooks/${encodeURIComponent(id)}`),
  docs: () => request<{ docs: DocSummary[] }>('/docs'),
  doc: (id: string) => request<{ doc: Doc }>(`/docs/${encodeURIComponent(id)}`),
  artifacts: () => request<{ artifacts: Array<{ name: string; size: number; modified: string | null }> }>('/artifacts'),
  search: (term: string) => request<{ results: SearchResult[] }>(`/search${query({ q: term })}`),
  predict: (body: { texts: string[]; models: string[]; threshold?: number }) =>
    request<PredictResponse>('/predict', { method: 'POST', body: JSON.stringify(body) }),
  evaluate: (body: { dataset: string; model: string; limit?: number }) =>
    request<EvaluateResponse>('/evaluate', { method: 'POST', body: JSON.stringify(body) }),
  classifyDataset: (body: { dataset: string; model: string; limit?: number; offset?: number }) =>
    request<ClassifyDatasetResponse>('/classify-dataset', { method: 'POST', body: JSON.stringify(body) }),
  parseDataset: (body: { filename: string; content: string }) =>
    request<ParsedDatasetResponse>('/parse-dataset', { method: 'POST', body: JSON.stringify(body) }),
  classifyUpload: (body: { filename: string; content: string; model: string; limit?: number; offset?: number }) =>
    request<ClassifyDatasetResponse>('/classify-upload', { method: 'POST', body: JSON.stringify(body) }),
  unifyPreview: (body: { datasets: string[]; balance?: boolean }) =>
    request<UnifyPreviewResponse>('/unify-preview', { method: 'POST', body: JSON.stringify(body) }),
  downloadSources: () => request<DownloadSourcesResponse>('/downloads/sources'),
  downloadDataset: (body: { source: string; limit?: number; filename: string; overwrite?: boolean }) =>
    request<DownloadResponse>('/downloads', { method: 'POST', body: JSON.stringify(body) }),
  deleteDownload: (id: string) =>
    request<{ ok: boolean; id: string }>(`/downloads/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  downloadFileUrl: (id: string) => `${BASE}/downloads/${encodeURIComponent(id)}/file`,
  exportUrl: (id: string, options: { search?: string; label?: string }) =>
    `${BASE}/datasets/${encodeURIComponent(id)}/export${query(options)}`,
}
