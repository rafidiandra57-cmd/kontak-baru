import { withSupabase } from "@supabase/server";

export const config = {
  runtime: 'edge',
};

// We use the "publishable" auth mode since the original API was public (no JWT required)
const supabaseHandler = withSupabase({ auth: "publishable" }, async (req, ctx) => {
  const url = new URL(req.url);
  const pathParts = url.pathname.split('/').filter(Boolean);
  
  // url.pathname is typically /api/contacts or /api/contacts/123
  // So pathParts will be ['api', 'contacts', '123']
  const id = pathParts.length > 2 ? pathParts[2] : null;

  if (req.method === 'GET') {
    const { data, error } = await ctx.supabase.from("contacts").select("*").order("name", { ascending: true });
    if (error) return Response.json({ error: error.message }, { status: 500 });
    return Response.json(data);
  }

  if (req.method === 'POST') {
    try {
      const body = await req.json();
      const { name, phone, email, address } = body;
      const { data, error } = await ctx.supabase.from("contacts").insert([{ name, phone, email, address }]).select();
      if (error) throw error;
      return Response.json({ message: 'Kontak berhasil ditambahkan', id: data[0].id }, { status: 201 });
    } catch (err) {
      return Response.json({ error: err.message }, { status: 500 });
    }
  }

  if (req.method === 'PUT') {
    if (!id) return Response.json({ error: 'ID is required' }, { status: 400 });
    try {
      const body = await req.json();
      const { name, phone, email, address } = body;
      const { error } = await ctx.supabase.from("contacts").update({ name, phone, email, address }).eq('id', id);
      if (error) throw error;
      return Response.json({ message: 'Kontak berhasil diperbarui' });
    } catch (err) {
      return Response.json({ error: err.message }, { status: 500 });
    }
  }

  if (req.method === 'DELETE') {
    if (!id) return Response.json({ error: 'ID is required' }, { status: 400 });
    try {
      const { error } = await ctx.supabase.from("contacts").delete().eq('id', id);
      if (error) throw error;
      return Response.json({ message: 'Kontak berhasil dihapus' });
    } catch (err) {
      return Response.json({ error: err.message }, { status: 500 });
    }
  }

  return Response.json({ error: 'Method not allowed' }, { status: 405 });
});

export default async function (req) {
    if (typeof supabaseHandler === 'function') {
        return supabaseHandler(req);
    } else if (supabaseHandler && typeof supabaseHandler.fetch === 'function') {
        return supabaseHandler.fetch(req);
    }
    return new Response('Handler misconfigured', { status: 500 });
}
