import { lazy, Suspense, useEffect } from 'react';
import { createBrowserRouter, createMemoryRouter, Outlet, RouterProvider, ScrollRestoration, useLocation, useRouteError } from 'react-router-dom';
import { isDemo } from './lib/shared';
import { AccountProvider } from './state/Account';
import { CartProvider } from './state/Cart';
import { StoreProvider, useStore } from './state/Store';
import { ToastProvider } from './state/Toast';
import { CartDrawer } from './components/CartDrawer';
import { Footer, WhatsAppFloat } from './components/Footer';
import { Header } from './components/Header';
import Home from './pages/Home';
import Catalog from './pages/Catalog';
import ProductPage from './pages/Product';
import Checkout from './pages/Checkout';
import PaymentDemo from './pages/PaymentDemo';
import OrderPage, { Track } from './pages/OrderPage';
import AccountPage from './pages/AccountPage';
import { About, Contact, Faq, Returns, ShippingInfo, Wholesale } from './pages/Info';
import NotFound from './pages/NotFound';

// El panel se descarga aparte: quien compra nunca baja ese código.
const AdminApp = lazy(() => import('./admin/AdminApp'));

const TITLES: Record<string, string> = {
  '/carteras': 'Carteras', '/nuevos-ingresos': 'Nuevos ingresos', '/promociones': 'Promociones', '/sobre-nosotros': 'Sobre nosotros',
  '/contacto': 'Contacto', '/mayoristas': 'Ventas mayoristas', '/envios': 'Envíos', '/cambios-y-devoluciones': 'Cambios y devoluciones',
  '/preguntas-frecuentes': 'Preguntas frecuentes', '/seguimiento': 'Seguí tu pedido', '/cuenta': 'Mi cuenta', '/checkout': 'Finalizar compra',
};

function Shop() {
  const { settings: { brand } } = useStore();
  const { pathname } = useLocation();
  useEffect(() => {
    if (!pathname.startsWith('/producto/')) document.title = TITLES[pathname] ? `${TITLES[pathname]} | ${brand.name}` : `${brand.name} ${brand.tagline}`;
  }, [pathname, brand]);
  return (
    <CartProvider>
      <a className="skip" href="#contenido" onClick={(e) => { e.preventDefault(); document.getElementById('contenido')?.focus(); }}>Ir al contenido</a>
      <Header />
      <main id="contenido" tabIndex={-1} key={pathname}><Outlet /></main>
      <Footer />
      <WhatsAppFloat />
      <CartDrawer />
      {!isDemo && <ScrollRestoration />}
      <ScrollTop />
    </CartProvider>
  );
}
function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => { if (isDemo) window.scrollTo(0, 0); }, [pathname]);
  return null;
}
const ShopRoot = () => <StoreProvider><AccountProvider><Shop /></AccountProvider></StoreProvider>;

function Crash() {
  console.error(useRouteError());
  return <div className="splash"><span className="wordmark">MILA</span><p>Algo salió mal al mostrar esta página.</p><button className="btn" onClick={() => window.location.reload()}>Recargar</button></div>;
}

const routes = [
  {
    element: <ShopRoot />, errorElement: <Crash />,
    children: [
      { path: '/', element: <Home /> },
      { path: '/carteras', element: <Catalog key="todas" /> },
      { path: '/nuevos-ingresos', element: <Catalog key="nuevos" preset="nuevos" /> },
      { path: '/promociones', element: <Catalog key="promos" preset="promos" /> },
      { path: '/producto/:id', element: <ProductPage /> },
      { path: '/checkout', element: <Checkout /> },
      { path: '/pago-demo/:code', element: <PaymentDemo /> },
      { path: '/pedido/:code', element: <OrderPage /> },
      { path: '/seguimiento', element: <Track /> },
      { path: '/cuenta', element: <AccountPage /> },
      { path: '/sobre-nosotros', element: <About /> },
      { path: '/contacto', element: <Contact /> },
      { path: '/mayoristas', element: <Wholesale /> },
      { path: '/envios', element: <ShippingInfo /> },
      { path: '/cambios-y-devoluciones', element: <Returns /> },
      { path: '/preguntas-frecuentes', element: <Faq /> },
      { path: '*', element: <NotFound /> },
    ],
  },
  { path: '/admin/*', errorElement: <Crash />, element: <Suspense fallback={<div className="splash" />}><AdminApp /></Suspense> },
];
// La demo se muestra dentro de otra página, donde no se puede cambiar la dirección.
const router = isDemo ? createMemoryRouter(routes) : createBrowserRouter(routes);

export const App = () => <ToastProvider><RouterProvider router={router} /></ToastProvider>;
