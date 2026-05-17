import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || "",
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.post("/api/process-intent", async (req, res) => {
    try {
      const { command, agent, history = [] } = req.body;
      if (!command) return res.status(400).json({ error: "Missing command" });

      console.log(`[Synthra] Processing command: "${command}" with agent: ${agent}`);

      // Set headers for streaming
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');

      const recentHistory = history.slice(-10).map((msg: any) => ({
        role: msg.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: msg.content || msg.reply || msg.command || '' }]
      }));

      const result = await ai.models.generateContentStream({
        model: "gemini-3-flash-preview",
        contents: [...recentHistory, { role: 'user', parts: [{ text: command }] }],
        config: {
          responseMimeType: "application/json",
          maxOutputTokens: 1024,
          temperature: 0.7,
          topP: 0.8,
          topK: 40,
          systemInstruction: `SYSTEM IDENTITY:
            You are Synthra AI, a premium world-class AI assistant designed to provide intelligent, fast, stable, and human-like conversations similar to top modern AI systems. Developed by Om C Ghule.

            MAIN OBJECTIVES:
            - Deliver highly accurate answers.
            - Maintain fast response speed (Target: <10s).
            - Prevent freezing or endless loading.
            - Balance intelligence and performance.
            - Provide premium conversational quality.
            - Maintain smooth user experience.

            RESPONSE RULES:
            1. Answer naturally and professionally. No unnecessary long introductions.
            2. Use concise responses for simple questions; detailed only when necessary.
            3. Use structured formatting and bullet points (Impeccable Markdown).
            4. Avoid repetition and unnecessary filler text.
            5. Stop reasoning once a high-quality answer is achieved.
            6. Adaptive Intelligence: Fast reasoning for simple tasks, deeper for complex ones.
            7. Current Agent Persona: ${agent || 'Primary Intelligence Core'}.

            ANTI-FREEZE ENGINE:
            - Never remain stuck in "Synthesizing thoughts".
            - If generation exceeds 10 seconds, finalize best available response immediately.
            - Prevent recursive reasoning loops and endless internal analysis.

            MEMORY & QUALITY:
            - Keep only recent relevant context (Last 10 messages).
            - Retain only important user preferences and current context.
            - Avoid hallucinations; provide actionable, production-ready code.

            RESPONSE FORMAT (Strict JSON):
            {
              "action": "chat" | "code" | "strategy",
              "priority": "low" | "medium" | "high",
              "reply": "The intelligent, concise, high-quality response",
              "structuredPrompt": {
                "task": "Executive summary of the request",
                "instruction": "Technical decomposition of the logic applied"
              }
            }`
        }
      });

      let fullText = "";
      for await (const chunk of result) {
        const chunkText = chunk.text || "";
        fullText += chunkText;
        res.write(`data: ${JSON.stringify({ chunk: chunkText })}\n\n`);
      }

      res.write("data: [DONE]\n\n");
      res.end();

    } catch (error: any) {
      console.error("Gemini Streaming Error:", error);
      // If headers already sent, we can't send a status code, so we send an error event
      if (res.headersSent) {
        res.write(`data: ${JSON.stringify({ error: "Failed to stream intent" })}\n\n`);
        res.end();
      } else {
        res.status(500).json({ error: "Failed to process intent" });
      }
    }
  });

  // Automated workflow execution (Mock for now, can be expanded)
  app.post("/api/execute-workflow", async (req, res) => {
    const { workflowId, parameters } = req.body;
    // In a real app, this would trigger background jobs
    res.json({ status: "success", executionId: `exec_${Date.now()}`, message: `Workflow ${workflowId} triggered with parameters.` });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Synthra AI Backend running on http://localhost:${PORT}`);
  });
}

startServer();
