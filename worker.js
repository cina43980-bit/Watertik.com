export default {
    async fetch(request, env) {
        const corsHeaders = {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type'
        };
        
        if (request.method === 'OPTIONS') {
            return new Response(null, { headers: corsHeaders });
        }
        
        const url = new URL(request.url);
        
        // Health check
        if (url.pathname === '/api/health') {
            return new Response(JSON.stringify({
                status: 'ok',
                groq: !!env.GROQ_API_KEY,
                rapidapi: !!env.RAPIDAPI_KEY
            }), {
                headers: { 'Content-Type': 'application/json', ...corsHeaders }
            });
        }
        
        // AI endpoint
        if (url.pathname === '/api/ask-ai' && request.method === 'POST') {
            try {
                const { question, systemPrompt } = await request.json();
                if (!question) {
                    return new Response(JSON.stringify({ status: 'error', message: 'Question wajib' }), {
                        status: 400, headers: { 'Content-Type': 'application/json', ...corsHeaders }
                    });
                }
                
                const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${env.GROQ_API_KEY}`
                    },
                    body: JSON.stringify({
                        model: 'llama-3.3-70b-versatile',
                        messages: [
                            { role: 'system', content: systemPrompt || 'Asisten ramah.' },
                            { role: 'user', content: question }
                        ],
                        temperature: 0.7,
                        max_tokens: 1024
                    })
                });
                
                const data = await groqRes.json();
                const answer = data.choices?.[0]?.message?.content || 'Tidak ada respon.';
                
                return new Response(JSON.stringify({ status: 'success', answer }), {
                    headers: { 'Content-Type': 'application/json', ...corsHeaders }
                });
            } catch (e) {
                return new Response(JSON.stringify({ status: 'error', message: e.message }), {
                    status: 500, headers: { 'Content-Type': 'application/json', ...corsHeaders }
                });
            }
        }
        
        return new Response(JSON.stringify({ status: 'error', message: 'Endpoint tidak ditemukan.' }), {
            status: 404, headers: { 'Content-Type': 'application/json', ...corsHeaders }
        });
    }
};
