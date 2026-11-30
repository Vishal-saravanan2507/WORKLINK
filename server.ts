import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

const VALID_CATEGORIES = [
  'Plumber',
  'Carpenter',
  'Electrician',
  'House Maid',
  'Painter',
  'AC Repair',
  'Cook',
  'Other',
];

function getGenAIClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in environment secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'worklink-api' });
  });

  app.post('/api/ai-assist', async (req: Request, res: Response) => {
    try {
      const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
      const language = req.body?.language === 'ta' ? 'Tamil' : 'English';

      if (!rawText) {
        res.status(400).json({ error: 'Please describe your household issue first.' });
        return;
      }

      if (rawText.length > 500) {
        res.status(400).json({ error: 'Description is too long (maximum 500 characters).' });
        return;
      }

      const ai = getGenAIClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `A customer in an Indian neighborhood wrote this household problem: "${rawText}".
Classify it into one exact category from [${VALID_CATEGORIES.join(', ')}], determine urgency ("Now" for active leaks/power/safety issues, "Today" for same-day repairs, or "Schedule" for routine work), and write a short, crystal-clear 1-2 sentence problem description in ${language} that helps a local technician know what tools or spare parts to bring.`,
        config: {
          systemInstruction:
            'You are a practical neighborhood home-repair dispatcher for WorkLink. Keep responses concise, helpful, and grounded in everyday Indian home repairs.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              category: {
                type: Type.STRING,
                description: `Must be one of: ${VALID_CATEGORIES.join(', ')}`,
              },
              urgency: {
                type: Type.STRING,
                description: 'Must be one of: Now, Today, Schedule',
              },
              refinedDescription: {
                type: Type.STRING,
                description: 'Clear 1-2 sentence technician-ready problem summary.',
              },
              suggestedToolsOrTip: {
                type: Type.STRING,
                description: 'Short 1-sentence safety or preparation tip for the customer.',
              },
            },
            required: ['category', 'urgency', 'refinedDescription', 'suggestedToolsOrTip'],
          },
        },
      });

      const rawJson = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawJson) as {
        category?: string;
        urgency?: string;
        refinedDescription?: string;
        suggestedToolsOrTip?: string;
      };

      const safeCategory = VALID_CATEGORIES.includes(parsed.category ?? '')
        ? (parsed.category as string)
        : 'Other';
      const safeUrgency =
        parsed.urgency === 'Now' || parsed.urgency === 'Today' || parsed.urgency === 'Schedule'
          ? parsed.urgency
          : 'Now';

      res.json({
        category: safeCategory,
        urgency: safeUrgency,
        refinedDescription: parsed.refinedDescription || rawText,
        suggestedToolsOrTip:
          parsed.suggestedToolsOrTip || 'Share a photo if possible so the worker brings the right parts.',
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unable to analyze problem right now.';
      console.error('AI assist error:', message);
      const status =
        message.includes('GEMINI_API_KEY') || message.includes('API_KEY')
          ? 503
          : message.includes('RESOURCE_EXHAUSTED')
            ? 429
            : 500;
      res.status(status).json({
        error:
          status === 503
            ? 'AI helper requires a Gemini API key in Settings > Secrets. You can still pick a category manually.'
            : message,
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`WorkLink server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start WorkLink server:', err);
  process.exit(1);
});
