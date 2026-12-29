// Datos públicos de Supabase (la clave publicable puede estar en el navegador; los permisos los pone la base de datos).
// Vacío = modo de prueba: los cambios se guardan solo en este navegador.
export default {
  supabaseUrl: '',
  supabaseClave: '',
  raiz: '../',            // dónde están las imágenes del sitio respecto al panel
  base: 'base.html',      // copia de la página original que genera herramientas/construir.mjs
};
