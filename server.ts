import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config({ path: '.env.local' });
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json());

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.warn("WARNING: GEMINI_API_KEY environment variable is not defined!");
}

app.post('/api/schedule', async (req, res) => {
  try {
    const { maxWeeklyBudget, staff } = req.body;

    if (maxWeeklyBudget === undefined || !Array.isArray(staff)) {
      return res.status(400).json({ error: "Invalid payload format. Expected maxWeeklyBudget and staff array." });
    }

    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is not defined. Please configure it in your environment variables.");
    }

    const systemInstruction = `You are an expert restaurant operations manager.
Your task is to assign shifts across a 7-day week (Monday to Sunday) based on the provided staff list, hourly wages, unavailable days, and max weekly budget.

You must follow these hard constraints:
1. Assign shifts across a 7-day week (Monday to Sunday).
2. Do NOT schedule an employee on any day listed in their 'unavailableDays' array.
3. Calculate total weekly hours multiplied by hourly wages for all assigned shifts. This total labor cost MUST remain strictly below or equal to the 'maxWeeklyBudget' value provided.
4. Return the finalized calendar schedule strictly formatted as a clean, structured JSON object so our frontend layout can parse it seamlessly.
5. Shift names must be strictly chosen from: "Opening", "Mid", "Closing".
6. Create realistic schedules. Each day should have some staff assigned (typically 1 to 3 staff per day depending on the availability), and each shift is typically 4 to 8 hours. Make sure to stay within the maxWeeklyBudget.
7. If the budget is too small to accommodate minimum shifts, schedule what you can while keeping the totalLaborCost strictly under maxWeeklyBudget.`;

    const prompt = `Here is the current staff list and budget configuration. Please generate the weekly schedule:
${JSON.stringify(req.body, null, 2)}`;

    const daySchema = {
      type: "array",
      items: {
        type: "object",
        properties: {
          employeeName: { type: "string" },
          shift: { type: "string", enum: ["Opening", "Mid", "Closing"] },
          hours: { type: "integer" }
        },
        required: ["employeeName", "shift", "hours"]
      }
    };

    const requestBody = {
      contents: [
        {
          parts: [
            { text: prompt }
          ]
        }
      ],
      systemInstruction: {
        parts: [
          { text: systemInstruction }
        ]
      },
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "object",
          properties: {
            schedule: {
              type: "object",
              properties: {
                Monday: daySchema,
                Tuesday: daySchema,
                Wednesday: daySchema,
                Thursday: daySchema,
                Friday: daySchema,
                Saturday: daySchema,
                Sunday: daySchema
              },
              required: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
            },
            laborSummary: {
              type: "object",
              properties: {
                totalHours: { type: "integer" },
                totalCost: { type: "number" },
                budgetStatus: { type: "string" },
                employeeCosts: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      employeeName: { type: "string" },
                      hours: { type: "integer" },
                      cost: { type: "number" }
                    },
                    required: ["employeeName", "hours", "cost"]
                  }
                }
              },
              required: ["totalHours", "totalCost", "budgetStatus", "employeeCosts"]
            }
          },
          required: ["schedule", "laborSummary"]
        }
      }
    };

    // Construct the endpoint URL strictly incorporating the API key as a URL parameter
    // and completely omitting/suppressing any 'Authorization' header to avoid credentials conflict.
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey
      },
      body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Gemini API error: ${response.status} ${response.statusText} - ${errorText}`);
    }

    const responseData = await response.json();
    const resultText = responseData.candidates?.[0]?.content?.parts?.[0]?.text;
    
    if (!resultText) {
      throw new Error("No response content from Gemini API.");
    }

    res.json(JSON.parse(resultText));
  } catch (error: any) {
    console.error("Error generating schedule:", error);
    res.status(500).json({ error: error.message || "Failed to generate schedule from Gemini API" });
  }
});

// Serve static assets in production mode
if (process.env.NODE_ENV === 'production') {
  const distPath = path.join(__dirname, 'dist');
  app.use(express.static(distPath));
  app.get('*', (req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
