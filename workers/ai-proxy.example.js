/**
 * OPTIONAL Cloudflare Worker AI Proxy Template for CreatorOS AI
 * -------------------------------------------------------------
 * Use this ONLY when you want server-side API keys (for example,
 * Cloudflare Workers AI's free 10,000 Neurons/day tier or hiding
 * provider keys from browser DevTools).
 *
 * This file is NOT bundled into the static dist/ build, so direct
 * Cloudflare Pages ZIP uploads remain 100% static and unaffected.
 *
 * Setup (requires Wrangler or Cloudflare Dashboard Worker editor):
 * 1. Create a Worker in Cloudflare Dashboard -> Workers & Pages.
 * 2. Bind "AI" (Workers AI) or add secret env vars (e.g. GEMINI_API_KEY).
 * 3. Paste this script and set ALLOWED_ORIGIN to your Pages domain.
 * 4. Point CreatorOS AI Settings -> Custom Endpoint URL to your Worker URL.
 */

export default {
  async fetch(request, env) {
    const allowedOrigin = env.ALLOWED_ORIGIN || '*';
    const corsHeaders = {
      'Access-Control-Allow-Origin': allowedOrigin,
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    if (request.method !== 'POST') {
      return new Response(JSON.stringify({ error: 'Use POST with OpenAI-compatible JSON body.' }), {
        status: 405,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    try {
      const body = await request.json();
      const messages = Array.isArray(body?.messages) ? body.messages : [];
      if (!messages.length) {
        return new Response(JSON.stringify({ error: 'Missing messages array.' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      if (!env.AI) {
        return new Response(
          JSON.stringify({
            error: 'Workers AI binding "AI" is not configured on this Worker.',
          }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Free-tier-compatible Llama model on Cloudflare Workers AI
      const model = env.WORKERS_AI_MODEL || '@cf/meta/llama-3.1-8b-instruct';
      const result = await env.AI.run(model, { messages });
      const text = result?.response || '';

      return new Response(
        JSON.stringify({
          choices: [{ message: { role: 'assistant', content: text } }],
          provider: 'cloudflare-workers-ai',
          model,
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    } catch (err) {
      return new Response(
        JSON.stringify({ error: err?.message || 'Worker execution failed.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
  },
};
