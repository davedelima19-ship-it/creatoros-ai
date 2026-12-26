import type { AppSettings } from '../types';

export interface GenerationResult {
  text: string;
  mode: 'live-api' | 'local-template';
  providerName: string;
  error?: string;
}

export function getActiveTextProvider(settings: AppSettings): {
  id: string;
  name: string;
  hasKey: boolean;
  isFree: boolean;
} {
  const candidates: Array<{ id: string; name: string; isFree: boolean }> = [
    { id: 'gemini', name: 'Google Gemini API', isFree: true },
    { id: 'groq', name: 'Groq API', isFree: true },
    { id: 'openrouter', name: 'OpenRouter (:free)', isFree: true },
    { id: 'custom-openai', name: 'Custom OpenAI-Compatible', isFree: true },
  ];

  if (settings.providerPriority === 'manual') {
    return { id: 'local', name: 'Local Planning Template', hasKey: false, isFree: true };
  }

  const preferred = candidates.find((c) => c.id === settings.defaultTextProvider);
  if (preferred && settings.apiKeys[preferred.id]?.trim()) {
    return { ...preferred, hasKey: true };
  }

  if (settings.defaultTextProvider === 'custom-openai' && settings.customEndpoint.trim()) {
    return { id: 'custom-openai', name: 'Custom OpenAI-Compatible', hasKey: true, isFree: true };
  }

  const fallback = candidates.find((c) => settings.apiKeys[c.id]?.trim());
  if (fallback) {
    return { ...fallback, hasKey: true };
  }

  return { id: 'local', name: 'Local Planning Template', hasKey: false, isFree: true };
}

export async function generateTextWithFallback(
  prompt: string,
  systemInstruction: string,
  settings: AppSettings,
  buildLocalTemplate: () => string,
  preferredProviderId?: string
): Promise<GenerationResult> {
  const providerId =
    settings.providerPriority === 'manual'
      ? 'local'
      : preferredProviderId && settings.apiKeys[preferredProviderId]?.trim()
        ? preferredProviderId
        : getActiveTextProvider(settings).id;

  if (providerId === 'local') {
    return {
      text: buildLocalTemplate(),
      mode: 'local-template',
      providerName: 'Local Planning Template (No API key configured)',
    };
  }

  try {
    if (providerId === 'gemini') {
      const key = settings.apiKeys.gemini?.trim();
      if (!key) throw new Error('Gemini API key is empty.');
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(key)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemInstruction }] },
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
          }),
        }
      );
      if (!res.ok) {
        const errBody = await res.text();
        throw new Error(`Gemini HTTP ${res.status}: ${errBody.slice(0, 180)}`);
      }
      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) throw new Error('Gemini returned no text output.');
      return { text, mode: 'live-api', providerName: 'Google Gemini API' };
    }

    if (providerId === 'groq') {
      const key = settings.apiKeys.groq?.trim();
      if (!key) throw new Error('Groq API key is empty.');
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${key}`,
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: [
            { role: 'system', content: systemInstruction },
            { role: 'user', content: prompt },
          ],
          temperature: 0.7,
        }),
      });
      if (!res.ok) {
        const errBody = await res.text();
        throw new Error(`Groq HTTP ${res.status}: ${errBody.slice(0, 180)}`);
      }
      const data = await res.json();
      const text = data?.choices?.[0]?.message?.content;
      if (!text) throw new Error('Groq returned no text output.');
      return { text, mode: 'live-api', providerName: 'Groq API' };
    }

    if (providerId === 'openrouter') {
      const key = settings.apiKeys.openrouter?.trim();
      if (!key) throw new Error('OpenRouter API key is empty.');
      const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${key}`,
          'HTTP-Referer': window.location.origin,
          'X-Title': 'CreatorOS AI',
        },
        body: JSON.stringify({
          model: 'openrouter/free',
          messages: [
            { role: 'system', content: systemInstruction },
            { role: 'user', content: prompt },
          ],
        }),
      });
      if (!res.ok) {
        const errBody = await res.text();
        throw new Error(`OpenRouter HTTP ${res.status}: ${errBody.slice(0, 180)}`);
      }
      const data = await res.json();
      const text = data?.choices?.[0]?.message?.content;
      if (!text) throw new Error('OpenRouter returned no text output.');
      return { text, mode: 'live-api', providerName: 'OpenRouter (openrouter/free)' };
    }

    if (providerId === 'custom-openai') {
      const endpoint = settings.customEndpoint.trim();
      if (!endpoint) throw new Error('Custom endpoint URL is empty.');
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (settings.apiKeys['custom-openai']?.trim()) {
        headers.Authorization = `Bearer ${settings.apiKeys['custom-openai'].trim()}`;
      }
      const res = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model: settings.customModel.trim() || 'gpt-4o-mini',
          messages: [
            { role: 'system', content: systemInstruction },
            { role: 'user', content: prompt },
          ],
        }),
      });
      if (!res.ok) {
        const errBody = await res.text();
        throw new Error(`Custom API HTTP ${res.status}: ${errBody.slice(0, 180)}`);
      }
      const data = await res.json();
      const text = data?.choices?.[0]?.message?.content;
      if (!text) throw new Error('Custom API returned no text output.');
      return { text, mode: 'live-api', providerName: 'Custom OpenAI-Compatible API' };
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown API error';
    return {
      text: buildLocalTemplate(),
      mode: 'local-template',
      providerName: 'Local Planning Template (API fallback)',
      error: msg,
    };
  }

  return {
    text: buildLocalTemplate(),
    mode: 'local-template',
    providerName: 'Local Planning Template',
  };
}

export async function generateElevenLabsAudio(
  text: string,
  voiceId: string,
  apiKey: string,
  stability = 0.5,
  similarityBoost = 0.75
): Promise<{ blobUrl: string; mimeType: string }> {
  const res = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'xi-api-key': apiKey.trim(),
        Accept: 'audio/mpeg',
      },
      body: JSON.stringify({
        text,
        model_id: 'eleven_flash_v2_5',
        voice_settings: { stability, similarity_boost: similarityBoost },
      }),
    }
  );
  if (!res.ok) {
    const msg = await res.text();
    throw new Error(`ElevenLabs HTTP ${res.status}: ${msg.slice(0, 160)}`);
  }
  const blob = await res.blob();
  return { blobUrl: URL.createObjectURL(blob), mimeType: blob.type || 'audio/mpeg' };
}

export async function submitAiHordeImage(
  prompt: string,
  negativePrompt: string,
  width: number,
  height: number,
  apiKey?: string
): Promise<string> {
  const key = apiKey?.trim() || '0000000000';
  const fullPrompt = negativePrompt.trim()
    ? `${prompt.trim()} ### ${negativePrompt.trim()}`
    : prompt.trim();

  // AI Horde requires multiples of 64
  const w = Math.max(256, Math.min(1024, Math.round(width / 64) * 64));
  const h = Math.max(256, Math.min(1024, Math.round(height / 64) * 64));

  const res = await fetch('https://aihorde.net/api/v2/generate/async', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: key,
      'Client-Agent': 'CreatorOS-AI:1.0:browser',
    },
    body: JSON.stringify({
      prompt: fullPrompt,
      params: {
        width: w,
        height: h,
        steps: 20,
        n: 1,
      },
      nsfw: false,
      censor_nsfw: true,
    }),
  });
  if (!res.ok) {
    const msg = await res.text();
    throw new Error(`AI Horde HTTP ${res.status}: ${msg.slice(0, 160)}`);
  }
  const data = await res.json();
  if (!data?.id) throw new Error('AI Horde did not return a job ID.');
  return data.id as string;
}

export async function checkAiHordeJob(jobId: string): Promise<{
  done: boolean;
  waitTime: number;
  queuePosition: number;
  imageUrl?: string;
  faulted?: boolean;
}> {
  const statusRes = await fetch(`https://aihorde.net/api/v2/generate/check/${encodeURIComponent(jobId)}`);
  if (!statusRes.ok) throw new Error(`AI Horde check failed: HTTP ${statusRes.status}`);
  const st = await statusRes.json();
  if (st.faulted) {
    return { done: true, waitTime: 0, queuePosition: 0, faulted: true };
  }
  if (!st.done) {
    return {
      done: false,
      waitTime: Number(st.wait_time || 0),
      queuePosition: Number(st.queue_position || 0),
    };
  }
  const finalRes = await fetch(`https://aihorde.net/api/v2/generate/status/${encodeURIComponent(jobId)}`);
  if (!finalRes.ok) throw new Error(`AI Horde status fetch failed: HTTP ${finalRes.status}`);
  const finalData = await finalRes.json();
  const img = finalData?.generations?.[0]?.img;
  return {
    done: true,
    waitTime: 0,
    queuePosition: 0,
    imageUrl: typeof img === 'string' ? img : undefined,
  };
}
