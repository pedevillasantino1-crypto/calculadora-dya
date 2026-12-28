/** Resuelve rutas de imágenes para que funcionen también si el sitio vive en una subcarpeta. */
export const src = (url: string) => (url.startsWith('/') ? import.meta.env.BASE_URL + url.slice(1) : url);

/** Las fotos incluidas traen una versión chica (-sm) para tarjetas y celulares. */
export const srcSet = (url: string) =>
  url.startsWith('/img/products/') ? `${src(url.replace(/\.webp$/, '-sm.webp'))} 480w, ${src(url)} 896w` : undefined;

/** Achica y convierte a WebP en el navegador antes de subir. */
export async function prepareImage(file: File, max = 1200): Promise<Blob> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error('Elegí una imagen JPG, PNG o WebP.');
  if (file.size > 25e6) throw new Error('La imagen supera los 25 MB.');
  const bitmap = await createImageBitmap(file).catch(() => { throw new Error('No pudimos leer esa imagen.'); });
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const out = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/webp', 0.84));
  if (!out) throw new Error('No pudimos procesar esa imagen.');
  return out;
}
