/**
 * API client base URL.
 * Next.js rewrites /api/* to NEXT_PUBLIC_API_URL/api/* (backend).
 */
const getApiBase = () =>
  typeof window !== 'undefined' ? '' : process.env.NEXT_PUBLIC_API_URL || '';

export function apiUrl(path: string): string {
  const base = getApiBase();
  const p = path.startsWith('/') ? path : `/${path}`;
  return base ? `${base}${p}` : p;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface Quote {
  id: string;
  from_currency: string;
  from_network: string;
  to_currency: string;
  to_network: string;
  from_amount: string;
  to_amount: string;
  exchange_rate: string;
  service_fee: string;
  network_fee: string;
  valid_until: number;
  estimated_time_minutes: number;
  provider: string;
}

export interface Order {
  order_id: string;
  status: string;
  from_currency: string;
  to_currency: string;
  from_amount: string;
  to_amount?: string;
  deposit_address: string;
  recipient_address: string;
  expires_at: string;
  privacy_level?: string;
  [key: string]: unknown;
}

export async function getQuote(params: {
  from_currency: string;
  to_currency: string;
  amount: string;
  rate_type?: string;
  from_network?: string;
  to_network?: string;
}): Promise<Quote | null> {
  const search = new URLSearchParams({
    from_currency: params.from_currency,
    to_currency: params.to_currency,
    amount: params.amount,
    ...(params.rate_type && { rate_type: params.rate_type }),
    ...(params.from_network && { from_network: params.from_network }),
    ...(params.to_network && { to_network: params.to_network }),
  });
  const res = await fetch(apiUrl(`/api/v1/quotes?${search}`));
  const json: ApiResponse<Quote> = await res.json();
  if (!res.ok || !json.success || !json.data) return null;
  return json.data;
}

export async function createOrder(body: {
  from_currency: string;
  to_currency: string;
  from_amount: string;
  recipient_address: string;
  from_network?: string;
  to_network?: string;
  refund_address?: string;
  privacy_level?: string;
}): Promise<Order | null> {
  const res = await fetch(apiUrl('/api/v1/orders'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const json: ApiResponse<Order> = await res.json();
  if (!res.ok || !json.success || !json.data) return null;
  return json.data;
}

export async function createPrivacySwap(body: {
  from_currency: string;
  to_currency: string;
  from_amount: string;
  recipient_address: string;
  from_network?: string;
  to_network?: string;
  refund_address?: string;
  privacy_level?: string;
}): Promise<Order | null> {
  const res = await fetch(apiUrl('/api/v1/privacy-swaps'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...body,
      privacy_level: body.privacy_level || 'Enhanced',
    }),
  });
  const json: ApiResponse<Order> = await res.json();
  if (!res.ok || !json.success || !json.data) return null;
  return json.data;
}

export async function getOrder(orderId: string): Promise<Order | null> {
  const res = await fetch(apiUrl(`/api/v1/orders/${encodeURIComponent(orderId)}`));
  const json: ApiResponse<Order> = await res.json();
  if (!res.ok || !json.success || !json.data) return null;
  return json.data;
}
