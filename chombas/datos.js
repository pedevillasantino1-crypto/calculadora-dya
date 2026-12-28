// Productos, precios y opciones. Este es el archivo para cambiar textos y valores.
export const WHATSAPP = ''; // número con código de país, solo dígitos (ej. 5491100000000). Vacío = se copia el pedido.
export const EXTRA = {iniciales: 4500, regalo: 3000};
export const TALLES = ['S', 'M', 'L', 'XL', 'XXL'];
export const CUELLOS = [['Crema', '#fff3d9'], ['Negro', '#17161a'], ['Rojo', '#e0142c'], ['Amarillo', '#ffc917'], ['Azul', '#2233e6'], ['Verde', '#067a3a']];
export const CHOMBAS = [
  {id: 'cancha', nombre: 'Verde cancha', corto: 'Cancha', lema: 'Del club al asado, sin escalas.', texto: 'Piqué verde con cuello y puños crema. La clásica, con más ganas.', precio: 38900,
    fondo: '#058a3e', luz: '#33cf6e', acento: '#e4f73c', sobre: '#0b2a15', tela: '#0a8a40', cuello: '#fff3d9', boton: '#fff3d9', patron: 'lisa', cinta: '#d8f03a',
    cosas: [['pelota', -.56, .62, -.4, .42], ['pelota', .5, -.62, .9, .5], ['boton', .47, .5, .2, .24, '#fff3d9'], ['hilo', -.5, -.7, .5, .45, '#e4f73c']]},
  {id: 'ladrillo', nombre: 'Polvo de ladrillo', corto: 'Ladrillo', lema: 'A rayas y a cinco sets.', texto: 'Terracota con rayas crema tejidas, no estampadas. Se banca el sol de enero.', precio: 41900,
    fondo: '#a8330f', luz: '#e8662f', acento: '#ffc94d', sobre: '#3a1204', tela: '#b93c14', cuello: '#fff3d9', boton: '#5c2410', patron: 'rayas', bordado: '#3a1204', cinta: '#ff8a3c',
    cosas: [['pelota', .52, .58, -.2, .4], ['percha', -.6, -.6, .6, .85], ['boton', -.5, .6, .1, .26, '#ffc94d'], ['hilo', .5, -.68, .6, .42, '#fff3d9']]},
  {id: 'chicle', nombre: 'Rosa chicle', corto: 'Chicle', lema: 'No pasa desapercibida. Ni quiere.', texto: 'Rosa pleno con cuello rojo. Para el que ya tiene la azul.', precio: 38900,
    fondo: '#f04fb4', luz: '#ff9bdc', acento: '#d90b2b', sobre: '#ffffff', tela: '#ff6cc4', cuello: '#e0142c', boton: '#ffffff', patron: 'lisa', cinta: '#e0142c', oscuro: '#4a0628',
    cosas: [['lentes', -.55, .6, .2, .6], ['boton', .5, .55, 0, .3, '#e0142c'], ['hilo', .52, -.66, .7, .5, '#e0142c'], ['boton', -.52, -.66, .8, .34, '#ffffff']]},
  {id: 'limonada', nombre: 'Limonada', corto: 'Limonada', lema: 'Verano todo el año.', texto: 'Amarillo limón con cuello crema y franja en el pecho.', precio: 39900,
    fondo: '#f7b500', luz: '#ffe45c', acento: '#d6260f', sobre: '#ffffff', tela: '#ffcf1a', cuello: '#fffaf0', boton: '#d6260f', patron: 'franja', cinta: '#fffaf0', oscuro: '#4a1a00',
    cosas: [['limon', -.56, .5, 0, .62], ['limon', .54, -.6, .9, .72], ['boton', .5, .62, 0, .26, '#d6260f'], ['hilo', -.52, -.72, .5, .42, '#d6260f']]},
  {id: 'electrica', nombre: 'Azul eléctrico', corto: 'Eléctrica', lema: 'Enchufada desde la mañana.', texto: 'Azul saturado, cuello lila y una franja que marca la cancha.', precio: 41900,
    fondo: '#1a1fd6', luz: '#4c62ff', acento: '#c3cbff', sobre: '#0b0e5c', tela: '#2632f0', cuello: '#c3cbff', boton: '#ffffff', patron: 'franja', cinta: '#8f7bff',
    cosas: [['boton', -.54, .62, 0, .32, '#c3cbff'], ['lentes', .52, .6, 0, .6], ['pelota', -.54, -.66, .6, .4], ['hilo', .52, -.66, .7, .48, '#c3cbff']]},
  {id: 'noche', nombre: 'Negro noche', corto: 'Noche', lema: 'Para cuando la chomba es el traje.', texto: 'Negro profundo, vivos dorados y botones al tono. Entra a cualquier lado.', precio: 44900,
    fondo: '#2b1520', luz: '#7a3450', acento: '#ffd98a', sobre: '#2b1520', tela: '#1d1b22', cuello: '#e8b95a', boton: '#e8b95a', patron: 'lisa', cinta: '#e8b95a',
    cosas: [['percha', .56, .55, -.2, .8], ['boton', -.52, .6, .1, .3, '#e8b95a'], ['hilo', -.52, -.68, .6, .48, '#e8b95a'], ['boton', .5, -.66, .9, .34, '#c22a4a']]}
];
export const pesos = n => '$ ' + String(n).replace(/\B(?=(\d{3})+$)/g, '.');
