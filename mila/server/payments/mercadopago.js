// Mercado Pago Checkout Pro. Se activa solo cuando hay credenciales en .env.
// El Access Token vive únicamente acá, en el servidor.
//   1. createPreference: crea la preferencia y devuelve la URL donde paga el cliente.
//   2. Mercado Pago avisa por webhook; se valida la firma.
//   3. fetchPayment consulta el pago a la API: recién ese dato puede acreditarlo.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { AppError } from '../../shared/validation.js';

export function createMercadoPago({ accessToken, webhookSecret, apiBase }, publicUrl) {
  async function call(path, options = {}) {
    let res;
    try {
      res = await fetch(apiBase + path, {
        ...options, signal: AbortSignal.timeout(12000),
        headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json', ...options.headers },
      });
    } catch (e) {
      console.error('[mercadopago] sin respuesta:', e.message);
      throw new AppError(502, 'No pudimos conectar con Mercado Pago. Probá de nuevo en un momento.');
    }
    if (!res.ok) {
      console.error('[mercadopago]', res.status, path, (await res.text()).slice(0, 400));
      throw new AppError(502, 'Mercado Pago no pudo procesar el pedido. Probá de nuevo en un momento.');
    }
    return res.json();
  }

  async function createPreference(order) {
    const back = `${publicUrl}/pedido/${order.code}?token=${order.token}`;
    const [name, ...rest] = order.buyer.name.split(' ');
    const pref = await call('/checkout/preferences', {
      method: 'POST',
      headers: { 'X-Idempotency-Key': `${order.id}-${order.updatedAt}` },
      body: JSON.stringify({
        external_reference: order.id,
        items: order.items.map((i) => ({ id: i.productId, title: `${i.name} (${i.color})`, quantity: i.qty, unit_price: i.unit, currency_id: 'ARS' })),
        shipments: { cost: order.shippingCost ?? 0, mode: 'not_specified' },
        payer: { name, surname: rest.join(' '), email: order.buyer.email },
        back_urls: { success: back, pending: back, failure: back },
        auto_return: 'approved',
        notification_url: `${publicUrl}/api/webhooks/mercadopago`,
        statement_descriptor: 'MILA',
      }),
    });
    return pref.init_point;
  }

  /** Firma x-signature: HMAC-SHA256 de "id:…;request-id:…;ts:…;". */
  function verifySignature({ signature, requestId, dataId }) {
    const parts = Object.fromEntries(String(signature ?? '').split(',').map((p) => p.trim().split('=')));
    if (!parts.ts || !parts.v1 || !dataId) return false;
    const manifest = `id:${String(dataId).toLowerCase()};${requestId ? `request-id:${requestId};` : ''}ts:${parts.ts};`;
    const expected = createHmac('sha256', webhookSecret).update(manifest).digest();
    const got = Buffer.from(parts.v1, 'hex');
    return got.length === expected.length && timingSafeEqual(got, expected);
  }

  return { createPreference, verifySignature, fetchPayment: (id) => call(`/v1/payments/${encodeURIComponent(id)}`) };
}
