import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

dotenv.config();

const app = express();
const PORT = 3000;

// Body parser with 50mb limit for base64 image uploads
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// Lazy init of Gemini API client
let aiInstance: GoogleGenAI | null = null;
function getGemini(): GoogleGenAI {
  if (!aiInstance) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is not defined.");
    }
    aiInstance = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiInstance;
}

// Utility to clean model output of markdown wrappers or whitespace around JSON
function cleanJsonString(str: string): string {
  let cleaned = str.trim();
  if (cleaned.startsWith("```json")) {
    cleaned = cleaned.replace(/^```json/, "");
    if (cleaned.endsWith("```")) {
      cleaned = cleaned.substring(0, cleaned.length - 3);
    }
  } else if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```/, "");
    if (cleaned.endsWith("```")) {
      cleaned = cleaned.substring(0, cleaned.length - 3);
    }
  }
  return cleaned.trim();
}

// Extract base64 clean data and actual mimeType from data URL
function parseBase64Image(imageBase64: string, defaultMime: string = "image/png") {
  let cleanBase64 = imageBase64;
  let detectedMimeType = defaultMime;

  if (imageBase64.startsWith("data:")) {
    const parts = imageBase64.split(",");
    if (parts.length > 1) {
      cleanBase64 = parts[1];
      const mimeMatch = parts[0].match(/:(.*?);/);
      if (mimeMatch) {
        detectedMimeType = mimeMatch[1];
      }
    }
  }
  return { cleanBase64, mimeType: detectedMimeType };
}

// Check if Gemini Key exists so we can display a warning on frontend if not configured
app.get("/api/config-check", (req, res) => {
  res.json({
    geminiConfigured: !!process.env.GEMINI_API_KEY,
  });
});

// API endpoint for Textbook/Picture OCR Material Extraction
app.post("/api/ocr", async (req, res) => {
  try {
    const { imageBase64, mimeType = "image/png" } = req.body;
    if (!imageBase64) {
      return res.status(400).json({ error: "Missing imageBase64 content." });
    }

    const { cleanBase64, mimeType: parsedMime } = parseBase64Image(imageBase64, mimeType);

    const ai = getGemini();
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: [
        {
          inlineData: {
            mimeType: parsedMime,
            data: cleanBase64,
          },
        },
        {
          text: `You are an expert primary school Chinese textbook editor. 
Scan this textbook page, lesson screenshot, or new word table image.
Extract standard 2nd-grade level Chinese learning elements:
1. One lesson title/heading.
2. New characters to write (生字/写字表) — usually short list of single characters.
3. Common words/compounds (生词/词语表) — usually 2-character or 4-character words.
4. Core key sentences (重点句) — typically lines from core poetry, stories or sayings.
5. Provide correct standard Pinyin (with tones, e.g. jiā yuán, fèn fā) for each extracted character, word, and sentence.

Return the result purely in structured JSON with this exact schema:
{
  "title": "Lesson title (or default to '拼音生字学习')",
  "subTitle": "Sub-header or poem name",
  "characters": [{"char": "鲜", "pinyin": "xiān"}, {"char": "邮", "pinyin": "yóu"}],
  "words": [{"word": "鲜花", "pinyin": "xiān huā"}, {"word": "邮递员", "pinyin": "yóu dì yuán"}],
  "sentences": ["草长莺飞二月天，拂堤杨柳醉春烟。"]
}`
        }
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: {
              type: Type.STRING,
              description: "Lesson title or default to '拼音生字学习'",
            },
            subTitle: {
              type: Type.STRING,
              description: "Sub-header or poem name, e.g. '课文内容'",
            },
            characters: {
              type: Type.ARRAY,
              description: "New characters to write (生字/写字表)",
              items: {
                type: Type.OBJECT,
                properties: {
                  char: { type: Type.STRING, description: "A single Chinese character" },
                  pinyin: { type: Type.STRING, description: "Standard Pinyin with tone marks" },
                },
                required: ["char", "pinyin"],
              },
            },
            words: {
              type: Type.ARRAY,
              description: "Common vocabulary words/compounds (生词/词语表)",
              items: {
                type: Type.OBJECT,
                properties: {
                  word: { type: Type.STRING, description: "A 2-4 character Chinese word" },
                  pinyin: { type: Type.STRING, description: "Standard Pinyin with tone marks" },
                },
                required: ["word", "pinyin"],
              },
            },
            sentences: {
              type: Type.ARRAY,
              description: "Core key sentences (重点句)",
              items: { type: Type.STRING },
            },
          },
          required: ["title", "subTitle", "characters", "words", "sentences"],
        }
      }
    });

    const text = cleanJsonString(response.text || "{}");
    res.json(JSON.parse(text));
  } catch (error: any) {
    console.error("OCR API Error:", error);
    res.status(500).json({ error: error.message || "Failed to process textbook OCR." });
  }
});

// API endpoint for Handwritten Correction (拍照批改)
app.post("/api/correct", async (req, res) => {
  try {
    const { imageBase64, mimeType = "image/png", correctAnswers, mode = "ocr-correction" } = req.body;
    if (!imageBase64 || !correctAnswers) {
      return res.status(400).json({ error: "Missing imageBase64 or correctAnswers checklist." });
    }

    const { cleanBase64, mimeType: parsedMime } = parseBase64Image(imageBase64, mimeType);

    const ai = getGemini();
    const prompt = `You are a strict, inspiring primary school Chinese teacher grading a Year 2 student's written dictation paper in this photo.
The paper contains handwritten answers for the dictation.
Here is the correct answers check-list:
${JSON.stringify(correctAnswers, null, 2)}

Mode: ${mode} (If mode is 'pinyin_to_word', student wrote characters; if 'word_to_pinyin', student wrote pinyin with tones).

Please scan the image thoroughly. Identify the student's written input and grade it against each correct answer.
Generate a line-by-line grading sheet:
1. Is it correct? (true/false)
2. What did the student actually write? (studentAnswer)
3. If incorrect, what was the mistake type? Usually one of:
   - "correct" (No error)
   - "wrong_char" (错字: wrong stroke, written as standard lookalike, or wrong character)
   - "missing_char" (漏字: missed characters altogether)
   - "extra_char" (多字: written redundant extra strokes or characters)
   - "pinyin_error" (拼音错误: incorrect spelling, missed initials/finals, or incorrect tone symbols)
4. Highlight where the error is (e.g. for "温暖", if wrote "温缓", highlight "暖" written as "缓"). Provide a child-friendly short correction feedback!`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: [
        {
          inlineData: {
            mimeType: parsedMime,
            data: cleanBase64,
          },
        },
        {
          text: prompt
        }
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            overallScore: {
              type: Type.INTEGER,
              description: "Overall dictation score out of 100",
            },
            corrections: {
              type: Type.ARRAY,
              description: "Correction details for each dictated item",
              items: {
                type: Type.OBJECT,
                properties: {
                  correctItem: { type: Type.STRING, description: "The correct intended hanzi or pinyin" },
                  pinyin: { type: Type.STRING, description: "Standard pinyin for the correct item" },
                  isCorrect: { type: Type.BOOLEAN, description: "Whether the student's handwritten answer was correct" },
                  studentWrite: { type: Type.STRING, description: "What the student actually wrote" },
                  errorType: {
                    type: Type.STRING,
                    description: "The error category",
                    enum: ["correct", "wrong_char", "missing_char", "extra_char", "pinyin_error"],
                  },
                  highlightDiff: { type: Type.STRING, description: "Description highlighting precisely where the mismatch is" },
                  feedback: { type: Type.STRING, description: "A cute, encouraging Chinese primary teacher feedback sentence" },
                },
                required: ["correctItem", "pinyin", "isCorrect", "studentWrite", "errorType", "highlightDiff", "feedback"],
              },
            },
            motivationalWords: {
              type: Type.STRING,
              description: "An overall motivational word or small praise",
            },
          },
          required: ["overallScore", "corrections", "motivationalWords"],
        }
      }
    });

    const text = cleanJsonString(response.text || "{}");
    res.json(JSON.parse(text));
  } catch (error: any) {
    console.error("Correction API Error:", error);
    res.status(500).json({ error: error.message || "Failed to grade handwritten paper." });
  }
});

// API endpoint for AI Explanations and warnings (AI图文讲解)
app.post("/api/explain", async (req, res) => {
  try {
    const { word } = req.body;
    if (!word) {
      return res.status(400).json({ error: "Missing 'word' text." });
    }

    const ai = getGemini();
    const prompt = `You are a famous Chinese character specialist and children's storywriter. 
Generate a comprehensive, magical, highly visual explanation guide for Year 2 primary students about the Chinese word: "${word}".

The explanation MUST consist of the following:
1. Character Origin (字源解释): A lively story describing the character's radical or ancient structure.
2. Memory Trick Formula (拆字记忆 & 记忆口诀): Break down the word into simple elements (e.g. 暖 = 日 + 爫 + 并) and provide a cute, memorable rhyming poem (记忆口诀, e.g., "太阳出来交朋友，天气变得暖洋洋！")
3. Cartoon Illustration (卡通插图): Provide an extremely vivid, detailed child-friendly description of a cartoon drawing depicting the character's meaning (AI uploader prompts like: "阳光照耀着两个小朋友在草地上奔跑交朋友，画面软萌可爱。").
4. Confusion Warning (易错提醒): Highlight character lookalikes that kids easily mistake (e.g., "暖" vs "缓/援/媛"), drawing a distinct side-by-side comparison on their components so they never make that error!
5. Child Collocations (智能组词): 3 standard, cute Year 2 collocations / phrase combinations with standard Chinese Pinyin.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            word: { type: Type.STRING },
            origin: { type: Type.STRING, description: "Lively story explaining character origin and radical components" },
            memoryTips: { type: Type.STRING, description: "Decomposition formula (e.g. 日 + 爫 + 友) and a cute rhyming recipe rhyme for memory" },
            illustrationPrompt: { type: Type.STRING, description: "Vivid cute artistic child cartoon illustration description" },
            warningTips: { type: Type.STRING, description: "Warning comparisons between confusing lookalikes and prone-error strokes" },
            collocations: {
              type: Type.ARRAY,
              description: "3 adorable Chinese Year-2 collocations with standard Pinyin",
              items: { type: Type.STRING },
            },
          },
          required: ["word", "origin", "memoryTips", "illustrationPrompt", "warningTips", "collocations"],
        }
      }
    });

    const text = cleanJsonString(response.text || "{}");
    res.json(JSON.parse(text));
  } catch (error: any) {
    console.error("Explanation API Error:", error);
    res.status(500).json({ error: error.message || "Failed to make AI explanation." });
  }
});

// APIs for generating the AI growth reports
app.post("/api/report", async (req, res) => {
  try {
    const { totalDictatedCount, correctRate, weakCharacters, date = new Date().toISOString() } = req.body;

    const ai = getGemini();
    const prompt = `You are an encouraging educational coach. 
Generate a beautifully personalized Year 2 student daily成长报告 (AI Growth Report) for date: ${date}.
Metrics:
- Total dictated words today: ${totalDictatedCount}
- Overall success rate today: ${correctRate}%
- Weak characters that the student got wrong: ${JSON.stringify(weakCharacters)}

Structure a lovely, motivating commentary targeting the child and parent. Highlight progress (make a creative estimate of today's progress e.g. "+8% better than yesterday"), summarize what easy-to-miss strokes occurred on the weak words, and outline 2 cute actionable review steps for tomorrow. Keep the tone warm, using cute words like "听写小火车" or "汉字大冒险".`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING, description: "Personalized growth analysis comments for parents and students" },
            progressMsg: { type: Type.STRING, description: "A message showing progress relative to yesterday, eg '+8% progress'" },
            encouragement: { type: Type.STRING, description: "Sweet motivational prompt encouraging the student" },
          },
          required: ["summary", "progressMsg", "encouragement"],
        }
      }
    });

    const text = cleanJsonString(response.text || "{}");
    res.json(JSON.parse(text));
  } catch (error: any) {
    console.error("Report API Error:", error);
    res.status(500).json({ error: error.message || "Failed to generate daily growth report." });
  }
});

// Vite Development Middleware or Production Static Handler
async function startServer() {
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
    console.log(`Server running at http://0.0.0.0:${PORT} in ${process.env.NODE_ENV || "development"} mode.`);
  });
}

startServer();
