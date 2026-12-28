// Colores, precios y opciones. Este es el archivo para cambiar textos y valores.
export const MARCA = 'Helguera';
export const WHATSAPP = ''; // número con código de país, solo dígitos (ej. 5491100000000). Vacío = se copia el pedido.
export const REGALO = 3000;
export const TALLES = ['S', 'M', 'L', 'XL', 'XXL'];
// tela: color de la chomba · logo y boton: color del bordado y los botones · fondo y luz: pared · acento y sobre: botones de la página
export const CHOMBAS = [
  {id: 'verde', nombre: 'Verde inglés', lema: 'Del club al asado, sin escalas.', precio: 38900, tela: '#0c5a30', logo: '#efe6d2', boton: '#efe6d2', fondo: '#1f5c3b', luz: '#5d9f78', acento: '#f3ead6', sobre: '#123a25'},
  {id: 'ladrillo', nombre: 'Ladrillo', lema: 'El color de la cancha a las seis de la tarde.', precio: 38900, tela: '#a83a1c', logo: '#f3e6d0', boton: '#f0e0c8', fondo: '#8c3d22', luz: '#d58561', acento: '#fbeadb', sobre: '#5b2210'},
  {id: 'rosa', nombre: 'Rosa', lema: 'Para el que ya tiene la azul.', precio: 38900, tela: '#e27a9c', logo: '#6d1733', boton: '#fff6f2', fondo: '#e295ab', luz: '#f9d3dc', acento: '#4d1226', sobre: '#ffffff', oscuro: '#4d1226'},
  {id: 'mostaza', nombre: 'Mostaza', lema: 'Combina con jean y con hambre.', precio: 38900, tela: '#d8960f', logo: '#43290a', boton: '#fbeccb', fondo: '#dba53a', luz: '#f7d98f', acento: '#43290a', sobre: '#ffffff', oscuro: '#43290a'},
  {id: 'francia', nombre: 'Azul Francia', lema: 'La que siempre sale primero.', precio: 38900, tela: '#1638ab', logo: '#ffffff', boton: '#eef1fb', fondo: '#24428f', luz: '#7892dd', acento: '#ffffff', sobre: '#1b3277'},
  {id: 'celeste', nombre: 'Celeste', lema: 'Domingo, mate y partido.', precio: 38900, tela: '#86b9e2', logo: '#ffffff', boton: '#ffffff', fondo: '#8dbcdc', luz: '#d9ecf7', acento: '#12324b', sobre: '#ffffff', oscuro: '#12324b'},
  {id: 'blanco', nombre: 'Blanco', lema: 'Limpia, simple, imposible de errar.', precio: 38900, tela: '#efece4', logo: '#1b2a4a', boton: '#f7f4ec', fondo: '#b9b1a2', luz: '#e3ddd1', acento: '#1b2a4a', sobre: '#ffffff', oscuro: '#1b2a4a'},
  {id: 'negro', nombre: 'Negro', lema: 'Para cuando la chomba es el traje.', precio: 38900, tela: '#141417', logo: '#efe6d2', boton: '#2a2a2e', fondo: '#3b3b40', luz: '#87878d', acento: '#efe6d2', sobre: '#1c1c20'}
];
export const pesos = n => '$ ' + String(n).replace(/\B(?=(\d{3})+$)/g, '.');
