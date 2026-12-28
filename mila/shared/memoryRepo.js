// Repositorio en memoria con guardado opcional. Lo usan la versión demo sin
// servidor (persistiendo en el navegador) y las pruebas.
// Implementa la misma interfaz que server/db/sqliteRepo.js.
const clone = (x) => (x === undefined ? undefined : structuredClone(x));

export function createMemoryRepo(initial = null, persist = () => {}) {
  let data = initial ?? { products: [], promotions: [], orders: [], customers: [], messages: [], settings: null };
  let depth = 0;
  const saved = () => { if (depth === 0) persist(data); };
  const collection = (name) => ({
    all: () => clone(data[name]),
    get: (id) => clone(data[name].find((x) => x.id === id)) ?? null,
    put(doc) {
      const i = data[name].findIndex((x) => x.id === doc.id);
      if (i < 0) data[name].push(clone(doc)); else data[name][i] = clone(doc);
      saved();
    },
    del(id) { data[name] = data[name].filter((x) => x.id !== id); saved(); },
  });
  return {
    products: collection('products'), promotions: collection('promotions'),
    orders: collection('orders'), customers: collection('customers'), messages: collection('messages'),
    settings: { get: () => clone(data.settings), set(v) { data.settings = clone(v); saved(); } },
    tx(fn) {
      const before = clone(data);
      depth++;
      try {
        const result = fn();
        depth--;
        saved();
        return result;
      } catch (e) { data = before; if (depth > 0) depth--; throw e; }
    },
  };
}
