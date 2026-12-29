// Guarda y publica. Con Supabase configurado usa cuentas reales; sin configurar, el navegador.
import config from './config.js';

const TIPOS = { 'image/jpeg': 'jpg', 'image/png': 'png' };
const fallo = (e, texto) => { if (e) { console.error(e); throw Object.assign(new Error(texto), { causa: e }); } };

function local() {
  const leer = k => { try { return JSON.parse(localStorage.getItem('panel-' + k)); } catch { return null; } };
  const poner = (k, v) => { try { localStorage.setItem('panel-' + k, JSON.stringify(v)); } catch { throw new Error('Este navegador ya no tiene espacio para guardar la prueba.'); } };
  return {
    prueba: true,
    async usuario() { return { email: 'Modo de prueba' }; },
    async permitido() { return true; },
    async cargar() { return { borrador: leer('borrador'), publicadoEn: leer('versiones')?.[0]?.creado || null }; },
    async guardar(c) { poner('borrador', c); },
    async subir(blob) {
      return new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(new Error('No se pudo leer la imagen.')); r.readAsDataURL(blob); });
    },
    async publicar(c) {
      const v = leer('versiones') || [];
      v.unshift({ id: Date.now(), creado: new Date().toISOString(), contenido: c });
      poner('versiones', v.slice(0, 5));
      return { sitio: false };
    },
    async versiones() { return leer('versiones') || []; },
    async version(id) { return (leer('versiones') || []).find(v => v.id === id)?.contenido; },
  };
}

function remoto() {
  const sb = window.supabase.createClient(config.supabaseUrl, config.supabaseClave);
  let marca = null;
  const vuelta = () => location.origin + location.pathname;
  return {
    prueba: false,
    alRecuperar(f) { sb.auth.onAuthStateChange(e => { if (e === 'PASSWORD_RECOVERY') setTimeout(f); }); },
    async usuario() { const { data } = await sb.auth.getSession(); return data.session?.user || null; },
    async entrar(email, password) {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error?.code === 'email_not_confirmed') throw new Error('Falta confirmar tu correo. Abre el enlace que te enviamos.');
      if (error?.code === 'invalid_credentials') throw new Error('El correo o la contraseña no coinciden.');
      fallo(error, 'No se pudo entrar. Intenta de nuevo en unos minutos.');
    },
    async crear(email, password) {
      const { data, error } = await sb.auth.signUp({ email, password, options: { emailRedirectTo: vuelta() } });
      if (error?.code === 'weak_password') throw new Error('Esa contraseña es muy fácil de adivinar. Usa una más larga.');
      fallo(error, 'No se pudo crear la cuenta. Intenta de nuevo en unos minutos.');
      return !!data.session;
    },
    async recuperar(email) { const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: vuelta() }); fallo(error, 'No se pudo enviar el correo. Intenta más tarde.'); },
    async cambiarClave(password) { const { error } = await sb.auth.updateUser({ password }); fallo(error, 'No se pudo cambiar la contraseña. Usa una distinta y más larga.'); },
    async salir() { await sb.auth.signOut(); },
    async permitido() { const { data, error } = await sb.rpc('es_editor'); fallo(error, 'No se pudo revisar tu permiso.'); return data === true; },
    async cargar() {
      const { data, error } = await sb.from('sitio').select('borrador, borrador_en, publicado_en').eq('id', 1).single();
      fallo(error, 'No se pudo abrir tu página.');
      marca = data.borrador_en;
      return { borrador: data.borrador, publicadoEn: data.publicado_en };
    },
    async guardar(c) {
      const { data, error } = await sb.rpc('guardar_borrador', { p_contenido: c, p_marca: marca });
      fallo(error, 'No se pudo guardar. Revisa tu conexión.');
      if (!data) throw Object.assign(new Error('La página se editó en otra ventana. Recarga para ver lo más reciente.'), { conflicto: true });
      marca = data;
    },
    async subir(blob) {
      const ruta = `${crypto.randomUUID()}.${TIPOS[blob.type] || 'jpg'}`;
      const { error } = await sb.storage.from('imagenes').upload(ruta, blob, { contentType: blob.type, cacheControl: '31536000' });
      fallo(error, 'No se pudo subir la imagen.');
      return sb.storage.from('imagenes').getPublicUrl(ruta).data.publicUrl;
    },
    async publicar() {
      const { data: gancho, error } = await sb.rpc('publicar', { p_marca: marca });
      if (error?.message?.includes('conflicto')) throw Object.assign(new Error('La página se editó en otra ventana. Recarga para ver lo más reciente.'), { conflicto: true });
      fallo(error, 'No se pudo publicar.');
      if (!gancho) return { sitio: false };
      // El servicio de hosting no da permiso de leer la respuesta desde el navegador; basta con enviar la petición.
      await fetch(gancho, { method: 'POST', mode: 'no-cors', body: '{}' });
      return { sitio: true };
    },
    async versiones() { const { data, error } = await sb.from('versiones').select('id, creado').order('id', { ascending: false }).limit(30); fallo(error, 'No se pudo abrir el historial.'); return data; },
    async version(id) { const { data, error } = await sb.from('versiones').select('contenido').eq('id', id).single(); fallo(error, 'No se pudo abrir esa versión.'); return data.contenido; },
  };
}

export default config.supabaseUrl ? remoto() : local();
