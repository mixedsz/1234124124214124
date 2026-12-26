import { marked } from 'marked';

// Configure marked for safe rendering
marked.use({
  breaks: true,
  gfm: true,
});

// Helper to parse description - handles both HTML and markdown
export function renderDescription(description: string): string {
  if (!description) return '';

  // HTML from Tebex — convert any leftover **bold** markdown, let .prose CSS handle the rest
  if (description.includes('<p>') || description.includes('<br') || description.includes('<ul>')) {
    return description.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  }

  // Markdown / plain text — ensure blank line before list items so marked parses them correctly
  const processed = description.replace(/(?<!\n)\n([-*] )/g, '\n\n$1');
  return marked.parse(processed, { async: false }) as string;
}
