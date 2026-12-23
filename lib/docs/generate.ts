import 'server-only';
import { GenerateInput, scriptPrompt, STYLE_GUIDE } from '@/lib/docs/prompt';
import { cleanContent, DocContent } from '@/lib/docs/types';

const MODEL = process.env.DOCS_AI_MODEL || 'claude-sonnet-5-6';
export const MAX_SOURCE = 350_000; // characters of script source sent per page

const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['title', 'emoji', 'tagline', 'badges', 'cardDesc', 'sections'],
  properties: {
    title: { type: 'string', description: 'e.g. "Flake Loading Screen"' },
    emoji: { type: 'string', description: 'One emoji that fits the script' },
    tagline: { type: 'string', description: 'One sentence saying what the script does' },
    badges: { type: 'array', items: { type: 'string' }, description: '3 to 5 short labels: FiveM, supported frameworks, key libraries' },
    cardDesc: { type: 'string', description: 'Under 110 characters, for the card on the docs home page' },
    sections: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['id', 'title', 'body'],
        properties: { id: { type: 'string' }, title: { type: 'string' }, body: { type: 'string', description: 'Markdown' } },
      },
    },
  },
};

/** Sends one request to Claude and returns the whole answer as text. */
export async function askClaude({ system, prompt, maxTokens, schema }: { system: string; prompt: string; maxTokens: number; schema?: object }): Promise<string> {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY ?? '',
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: maxTokens,
      stream: true,
      system,
      messages: [{ role: 'user', content: prompt }],
      ...(schema && { output_config: { format: { type: 'json_schema', schema } } }),
    }),
    cache: 'no-store',
  });
  if (!res.ok || !res.body) {
    const detail = await res.json().catch(() => null);
    console.error('[Docs AI]', res.status, detail);
    if (res.status === 401) throw new Error('The ANTHROPIC_API_KEY in Vercel was not accepted. Check that it was copied correctly.');
    if (res.status === 429 || res.status === 529) throw new Error('The AI is busy right now. Wait a minute and try again.');
    throw new Error(detail?.error?.message ?? `The AI service returned an error (HTTP ${res.status}).`);
  }

  // Collect the streamed answer
  let text = '', stop = '', buffer = '';
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += value;
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      if (!line.startsWith('data:')) continue;
      const event = JSON.parse(line.slice(5));
      if (event.type === 'content_block_delta' && event.delta?.type === 'text_delta') text += event.delta.text;
      if (event.type === 'message_delta') stop = event.delta?.stop_reason ?? stop;
      if (event.type === 'error') throw new Error(event.error?.message ?? 'The AI stopped unexpectedly. Try again.');
    }
  }
  if (stop === 'refusal') throw new Error('The AI declined to write about this script. Use the basic version instead.');
  if (stop === 'max_tokens') throw new Error('This script is too big to write about at once. Upload a smaller part of it, or use the basic version.');
  return text;
}

export async function generateDoc(input: GenerateInput): Promise<{ content: DocContent; partial: boolean }> {
  const { prompt, partial } = scriptPrompt(input, MAX_SOURCE);
  const text = await askClaude({ system: STYLE_GUIDE, prompt, maxTokens: 32_000, schema: SCHEMA });

  let parsed: unknown;
  try { parsed = JSON.parse(text); } catch { throw new Error('The AI returned an unreadable answer. Try again.'); }
  const content = cleanContent(parsed);
  if (content.sections.length === 0) throw new Error('The AI returned an empty page. Try again.');
  return { content, partial };
}
