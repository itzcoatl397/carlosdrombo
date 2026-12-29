// Supabase de mentira para las pruebas: corre la migración real en Postgres (PGlite) y responde lo mínimo del API.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { PGlite } from '@electric-sql/pglite';

export async function crear() {
  const db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create schema auth; create schema storage;
    create table auth.users (id uuid primary key, email text, email_confirmed_at timestamptz);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.uid', true), '')::uuid $$;
    create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects (id uuid default gen_random_uuid(), bucket_id text, name text); alter table storage.objects enable row level security;
    grant usage on schema auth, storage, public to anon, authenticated; grant insert, select on storage.objects to authenticated, anon; grant execute on function auth.uid() to anon, authenticated;`);
  await db.exec(await readFile(new URL('../supabase/migrations/20261229160000_panel.sql', import.meta.url), 'utf8'));
  // Consulta como lo haría el API: con el rol y el usuario de la petición.
  const como = (uid, q, p = []) => db.transaction(async t => {
    await t.query("select set_config('request.uid', $1, true)", [uid || '']);
    await t.exec(`set local role ${uid ? 'authenticated' : 'anon'}`);
    return (await t.query(q, p)).rows;
  });
  const usuario = async (email, confirmado = true) => { const id = randomUUID(); await db.query('insert into auth.users values ($1,$2,$3)', [id, email, confirmado ? new Date() : null]); return id; };
  return { db, como, usuario };
}

export async function servir({ db, como, usuario }) {
  const claves = new Map(), archivos = new Map(), ganchos = [];
  const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
  const srv = createServer(async (q, r) => {
    const partes = []; for await (const x of q) partes.push(x);
    const cuerpo = Buffer.concat(partes), u = new URL(q.url, 'http://x');
    const json = (c, o) => { r.writeHead(c, { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' }); r.end(o === undefined ? '' : JSON.stringify(o)); };
    if (q.method === 'OPTIONS') return json(200);
    let uid = null; try { uid = JSON.parse(Buffer.from((q.headers.authorization || '').split('.')[1], 'base64url')).sub; } catch {}
    const datos = () => JSON.parse(cuerpo.toString() || '{}');
    const sesion = (id, email) => ({ access_token: `${b64({ alg: 'HS256' })}.${b64({ sub: id, email, exp: Date.now() / 1e3 + 3600, role: 'authenticated' })}.x`, token_type: 'bearer', expires_in: 3600, refresh_token: 'r', user: { id, email, aud: 'authenticated' } });
    try {
      if (u.pathname === '/gancho') { ganchos.push(cuerpo.toString()); return json(200, {}); }
      if (u.pathname === '/auth/v1/signup') { const d = datos(), id = await usuario(d.email, false); claves.set(d.email, { id, p: d.password }); return json(200, { id, email: d.email, aud: 'authenticated' }); }
      if (u.pathname === '/auth/v1/token') { const d = datos(), c = claves.get(d.email); if (c?.p !== d.password) return json(400, { code: 'invalid_credentials', error_code: 'invalid_credentials', msg: 'no' });
        const [x] = (await db.query('select email_confirmed_at e from auth.users where id=$1', [c.id])).rows; return x.e ? json(200, sesion(c.id, d.email)) : json(400, { code: 'email_not_confirmed', error_code: 'email_not_confirmed', msg: 'no' }); }
      if (u.pathname === '/auth/v1/logout') return json(204);
      const m = u.pathname.match(/^\/rest\/v1\/rpc\/(\w+)$/);
      if (m) { const d = datos(), k = Object.keys(d); const f = await como(uid, `select to_json(public.${m[1]}(${k.map((n, i) => `${n} => $${i + 1}`)})) v`, k.map(n => d[n])); return json(200, f[0].v); }
      if (u.pathname === '/rest/v1/sitio') { const f = await como(uid, 'select borrador, to_json(borrador_en) borrador_en, publicado_en from public.sitio'); return f.length ? json(200, f[0]) : json(406, { code: 'PGRST116' }); }
      if (u.pathname === '/rest/v1/versiones') { const id = u.searchParams.get('id'); const f = await como(uid, 'select * from public.versiones order by id desc'); return json(200, id ? f.find(x => 'eq.' + x.id === id) : f); }
      if (u.pathname.startsWith('/storage/v1/object/public/')) { const a = archivos.get(u.pathname.split('/').pop()); r.writeHead(a ? 200 : 404, { 'content-type': a?.tipo || 'text/plain' }); return r.end(a?.datos); }
      if (u.pathname.startsWith('/storage/v1/object/imagenes/')) {
        const n = u.pathname.split('/').pop(); await como(uid, "insert into storage.objects (bucket_id,name) values ('imagenes',$1)", [n]);
        const ini = cuerpo.indexOf(Buffer.from([0xff, 0xd8, 0xff])); archivos.set(n, { tipo: 'image/jpeg', datos: ini < 0 ? cuerpo : cuerpo.subarray(ini) }); return json(200, { Key: n, Id: n });
      }
      json(404, {});
    } catch (e) { json(e.code === '42501' ? 403 : 400, { code: e.code, message: e.message }); }
  });
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
  return { srv, url: `http://127.0.0.1:${srv.address().port}`, ganchos };
}
