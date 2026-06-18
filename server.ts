import express from "express";
import path from "path";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini SDK with telemetry header
const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.warn("Warning: GEMINI_API_KEY is not defined. AI weaving endpoints will fail.");
  }
  return new GoogleGenAI({
    apiKey: apiKey || "",
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
};

const ai = getGeminiClient();

// The API endpoint for weaving mental dumps into a structured list of tasks
app.post("/api/weave", async (req, res) => {
  try {
    const { dump } = req.body;
    if (!dump || typeof dump !== "string" || dump.trim().length === 0) {
      return res.status(400).json({ error: "Mental brain dump content is required" });
    }

    const systemInstruction = `You are a Zen productivity coach and Master Weaver of focus. 
Your task is to take a messy, conversational, or unstructured "brain dump" of thoughts, tasks, and feelings, and extract a clean list of structured tasks.
Focus on extracting the real underlying tasks. Group them logically, phrase them as actionable short sentences, and estimate three supporting subtasks for each.

For each extracted task, classify it into one of these physical/energy profiles:
- "⚡ High Energy" (for complex, action-heavy, movement, or daunting tasks)
- "🧠 Deep Work" (for coding, writing, solving, or intense focused thinking)
- "🍃 Low Energy" (for low-friction tasks, organization, chores, or administration)
- "🛒 Light Rhythm" (for grocery runs, household maintenance, simple physical tasks, or breaks)

Estimate the time duration sensible for the activity (e.g. "15 mins", "30 mins", "45 mins", "60 mins" or similar).
Provide 3 logical step-by-step subtasks for each task to facilitate a 'deep dive'.
Limit output to a maximum of 5 highly curated tasks to preserve focus and mental clarity (do not overwhelm the user).`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `Weave this brain dump into clear, organized actionable items:\n\n"${dump}"`,
      config: {
        systemInstruction,
        temperature: 0.4,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            tasks: {
              type: Type.ARRAY,
              description: "The list of extracted daily focus tasks",
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING, description: "Actionable title of the task (humble, literal, human-labeled, brief)" },
                  energy: { type: Type.STRING, description: "Energy profile matching the criteria ('⚡ High Energy', '🧠 Deep Work', '🍃 Low Energy', or '🛒 Light Rhythm')" },
                  time: { type: Type.STRING, description: "Time duration string (e.g., '20 mins', '45 mins')" },
                  subtasks: {
                    type: Type.ARRAY,
                    description: "3 simple, consecutive, logical progressive subtasks for deep diving",
                    items: { type: Type.STRING }
                  }
                },
                required: ["title", "energy", "time", "subtasks"]
              }
            }
          },
          required: ["tasks"]
        }
      }
    });

    const textResponse = response.text;
    if (!textResponse) {
      throw new Error("Empty response from Gemini API");
    }

    const parsedData = JSON.parse(textResponse);
    return res.json(parsedData);
  } catch (error: any) {
    console.error("AI Weave Error:", error);
    return res.status(500).json({
      error: "Failed to weave the mental dump with AI",
      details: error.message || error
    });
  }
});

// Configure Vite middleware or static serving
async function setupVite() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Loom Server running on http://localhost:${PORT}`);
  });
}

setupVite();
