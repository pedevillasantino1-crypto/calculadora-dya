// Rutas de la API que solo dependen de la lógica de negocio. El servidor las monta
// sobre Express y la demo las resuelve en el navegador: así no pueden divergir.
// ctx = { params, query, body, account }
export const publicRoutes = (store) => [
  ['GET', '/store', () => store.catalog()],
  ['POST', '/quote', (c) => store.quote(c.body)],
  ['POST', '/orders', (c) => store.createOrder(c.body, { account: c.account })],
  ['POST', '/orders/track', (c) => store.track(c.body)],
  ['GET', '/orders/:code', (c) => store.order(c.params.code, c.query.token)],
  ['POST', '/orders/:code/simulate-payment', (c) => store.simulatePayment(c.params.code, c.body?.token, c.body?.outcome)],
  ['POST', '/contact', (c) => store.addMessage(c.body)],
];

export const adminRoutes = (store) => [
  ['GET', '/admin/dashboard', () => store.dashboard()],
  ['GET', '/admin/products', () => store.adminProducts()],
  ['POST', '/admin/products', (c) => store.saveProduct(c.body)],
  ['PUT', '/admin/products/:id', (c) => store.saveProduct(c.body, c.params.id)],
  ['PATCH', '/admin/products/:id', (c) => store.patchProduct(c.params.id, c.body)],
  ['DELETE', '/admin/products/:id', (c) => store.deleteProduct(c.params.id)],
  ['GET', '/admin/orders', () => store.adminOrders()],
  ['PATCH', '/admin/orders/:id', (c) => store.setOrderStatus(c.params.id, c.body?.status)],
  ['DELETE', '/admin/demo-orders', () => store.deleteDemoOrders()],
  ['GET', '/admin/promotions', () => store.adminPromotions()],
  ['POST', '/admin/promotions', (c) => store.savePromotion(c.body)],
  ['PUT', '/admin/promotions/:id', (c) => store.savePromotion(c.body, c.params.id)],
  ['PATCH', '/admin/promotions/:id', (c) => store.togglePromotion(c.params.id, c.body?.active)],
  ['DELETE', '/admin/promotions/:id', (c) => store.deletePromotion(c.params.id)],
  ['GET', '/admin/customers', () => store.customers()],
  ['GET', '/admin/messages', () => store.messages()],
  ['PATCH', '/admin/messages/:id', (c) => store.markMessage(c.params.id, c.body?.read)],
  ['GET', '/admin/settings', () => store.settings()],
  ['PUT', '/admin/settings', (c) => store.saveSettings(c.body)],
];
