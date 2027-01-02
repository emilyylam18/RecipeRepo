// Cloudflare Worker: stores the shared recipes and reads the recipe data a page publishes for search engines.
const SITE = "https://YOUR-USERNAME.github.io"; // no trailing slash or repo name

function find(node) {
  if (!node || typeof node !== "object") return null;
  if ([].concat(node["@type"]).includes("Recipe")) return node;
  for (const child of Object.values(node)) {
    const hit = find(child);
    if (hit) return hit;
  }
  return null;
}
const steps = x =>
  !x ? [] : typeof x === "string" ? [x] : Array.isArray(x) ? x.flatMap(steps)
  : x.itemListElement ? steps(x.itemListElement) : [x.text || ""];

export default {
  async fetch(request, env) {
    const headers = {
      "Access-Control-Allow-Origin": SITE,
      "Access-Control-Allow-Methods": "GET, PUT, DELETE",
      "Access-Control-Allow-Headers": "X-Key"
    };
    const fail = (msg, status) => new Response(msg, { status, headers });
    if (request.headers.get("Origin") !== SITE) return fail("Not allowed", 403);
    if (request.method === "OPTIONS") return new Response(null, { headers });
    if (!env.PASSCODE || request.headers.get("X-Key") !== env.PASSCODE) return fail("Wrong passcode", 401);

    const here = new URL(request.url);
    const [, root, col, id] = here.pathname.split("/");
    if (root === "db") {
      if (request.method === "GET") {
        const { results } = await env.DB.prepare("SELECT id, val FROM items WHERE col = ?").bind(col).all();
        return Response.json(results, { headers });
      }
      if (request.method === "PUT") {
        await env.DB.prepare("INSERT OR REPLACE INTO items (col, id, val) VALUES (?, ?, ?)").bind(col, id, await request.text()).run();
      } else if (request.method === "DELETE") {
        await env.DB.prepare("DELETE FROM items WHERE col = ? AND id = ?").bind(col, id).run();
      }
      return new Response("ok", { headers });
    }

    const url = here.searchParams.get("url") || "";
    if (!/^https?:\/\//i.test(url)) return fail("Bad link", 400);
    const page = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 (household recipe box)" } });
    if (!page.ok) return fail("Site refused", 502);
    const html = await page.text();
    for (const m of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
      let recipe = null;
      try { recipe = find(JSON.parse(m[1])); } catch {}
      if (recipe) {
        return Response.json({
          name: recipe.name,
          ing: [].concat(recipe.recipeIngredient || []).join("\n"),
          steps: steps(recipe.recipeInstructions).join("\n")
        }, { headers });
      }
    }
    return fail("No recipe data found", 404);
  }
};
