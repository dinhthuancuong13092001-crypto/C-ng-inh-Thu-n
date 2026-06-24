import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = 3000;

// Initialize GoogleGenAI SDK on the server with recommended User-Agent
const ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

app.use(express.json());

// Helper to ensure directory structure exists
function ensureDirectories() {
  const dirs = [
    path.join(process.cwd(), 'math_game_app'),
    path.join(process.cwd(), 'math_game_app', 'data'),
    path.join(process.cwd(), 'math_game_app', 'data', 'questions'),
    path.join(process.cwd(), 'math_game_app', 'data', 'database'),
    path.join(process.cwd(), 'math_game_app', 'config'),
    path.join(process.cwd(), 'math_game_app', 'core'),
    path.join(process.cwd(), 'math_game_app', 'games'),
    path.join(process.cwd(), 'math_game_app', 'ai'),
    path.join(process.cwd(), 'math_game_app', 'ui'),
    path.join(process.cwd(), 'math_game_app', 'utils'),
  ];
  dirs.forEach(dir => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  });
}
ensureDirectories();

// Path to dynamic scores file
const SCORES_FILE = path.join(process.cwd(), 'math_game_app', 'data', 'database', 'scores.json');

// Seed sample scores initially if not exists
function seedScoresFile() {
  if (!fs.existsSync(SCORES_FILE)) {
    const demoScores = [
      { id: 1, player_name: "Phong Trần", game_name: "Space Math Defender", grade: 3, score: 120, correct_answers: 12, wrong_answers: 2, date_played: "2026-06-19 14:32:10" },
      { id: 2, player_name: "Minh Thư", game_name: "Snake Math", grade: 4, score: 95, correct_answers: 8, wrong_answers: 1, date_played: "2026-06-19 18:45:15" },
      { id: 3, player_name: "Gia Bảo", game_name: "Math Racing", grade: 6, score: 150, correct_answers: 10, wrong_answers: 0, date_played: "2026-06-20 09:12:00" },
      { id: 4, player_name: "Anh Thư", game_name: "Quiz Battle", grade: 5, score: 80, correct_answers: 8, wrong_answers: 4, date_played: "2026-06-20 10:30:22" }
    ];
    fs.writeFileSync(SCORES_FILE, JSON.stringify(demoScores, null, 2), 'utf-8');
  }
}
seedScoresFile();

// --- API ROUTES ---

// 1. Get List of question files and categories available in the system
app.get('/api/questions', (req, res) => {
  try {
    const qDir = path.join(process.cwd(), 'math_game_app', 'data', 'questions');
    const files = fs.readdirSync(qDir).filter(f => f.endsWith('.json'));
    const questionSets = files.map(filename => {
      const filePath = path.join(qDir, filename);
      const content = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
      return {
        filename,
        grade: content.metadata?.grade || "Unknown",
        topic: content.metadata?.topic || "Unknown",
        difficulty: content.metadata?.difficulty || "medium",
        game_mode: content.metadata?.game_mode || "normal",
        questionCount: content.questions?.length || 0,
        content: content
      };
    });
    res.json({ success: true, questionSets });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 2. Generate questions dynamically using Gemini API on the Server
app.post('/api/generate-questions', async (req, res) => {
  try {
    const { grade, topic, difficulty, question_count, game_mode, client_api_keys } = req.body;

    if (!grade || !topic) {
      return res.status(400).json({ success: false, error: "Missing grade or topic coefficients." });
    }

    const count = question_count || 5;
    const mode = game_mode || "normal";
    const diff = difficulty || "medium";

    // Chuẩn bị danh sách API Keys bao gồm env key và client-side keys được truyền lên
    const allKeys: string[] = [];
    if (process.env.GEMINI_API_KEY) {
      allKeys.push(process.env.GEMINI_API_KEY);
    }
    if (client_api_keys && Array.isArray(client_api_keys)) {
      client_api_keys.forEach((k: any) => {
        const val = String(k).trim();
        if (val && !allKeys.includes(val)) {
          allKeys.push(val);
        }
      });
    }

    if (allKeys.length === 0) {
      return res.status(500).json({
        success: false,
        error: "Hệ thống chưa cấu hình bất kỳ GEMINI_API_KEY nào. Vui lòng thêm API Key trong phần Cài đặt nâng cao để chơi game mượt mà!"
      });
    }

    const systemInstruction = `Bạn là MathGame AI Generator, chuyên gia tinh hoa về giáo dục toán học tiểu học và trung học.
Nhiệm vụ tối thượng của bạn là xây dựng bộ câu hỏi bám sát 100% theo đúng chủ đề "${topic}" yêu cầu.
Yêu cầu bắt buộc tuyệt đối:
- Chủ đề là: "${topic}". Bạn phải dùng toàn bộ chuyên môn toán học để sinh ra bộ câu hỏi thuộc đúng chủ đề "${topic}" này. Tuyệt đối KHÔNG tự ý đổi sang chủ đề khác hoặc đơn giản hóa nó thành các số tự nhiên thông thường nếu chủ đề yêu cầu về phân số.
- Nếu chủ đề chứa từ khóa liên quan đến "phân số" (hoặc fractions, dfrac, a/b): TẤT CẢ các câu hỏi sản sinh ra BẮT BUỘC phải là phân số. Tất cả phân số nằm trong câu hỏi, các đáp án lựa chọn (choices), đáp án đúng (correct_answer) và lời giải (explanation) bạt ngàn PHẢI được viết dưới định dạng LaTeX là \\dfrac{a}{b}. Tuyệt đối không dùng gạch chéo / hay số tự nhiên thường nếu chủ đề là phân số. Ví dụ: \\dfrac{3}{5} thay vì 3/5.
- Mức độ phức tạp: Định hướng phù hợp cho học sinh lớp ${grade}.
- Độ khó là: ${diff}.
- Không tạo câu hỏi trùng lặp hoặc mập mờ.
- Chỉ duy nhất 1 câu trả lời là chính xác trong danh sách choices.
- choices có đúng 4 phần tử dạng chuỗi.
- Đáp án sai phải có tính bẫy toán học gợi nhớ quy tắc đúng sai (ví dụ nhầm cộng tử cộng mẫu, nhầm dấu, v.v.).
- Có giải thích ngắn gọn, xúc tích bằng tiếng Việt trong trường 'explanation'.
- Nếu game_mode là 'speed', câu hỏi phải ngắn, tính nhẩm nhanh dễ nhìn.
- Nếu game_mode là 'survival', câu hỏi vừa sức và tăng dần áp lực.
- Trả về cấu trúc JSON hợp lệ hoàn toàn. KHÔNG markdown tam giác ký tự lạ, KHÔNG giải thích dông dài ngoài JSON.`;

    const prompt = `Hãy tạo danh sách câu hỏi theo JSON Schema quy định sau.
Thông số yêu cầu từ người dùng:
- grade: "${grade}"
- topic: "${topic}"
- difficulty: "${diff}"
- question_count: ${count}
- game_mode: "${mode}"

Nếu chủ đề yêu cầu về phân số (Fraction), tất cả câu hỏi phải biểu diễn phân số dạng "\\dfrac{numerator}{denominator}". Ví dụ câu hỏi: "Tính kết quả phép tính: \\dfrac{1}{5} + \\dfrac{2}{5} = ?", đáp án đúng: "\\dfrac{3}{5}", các đáp án lựa chọn phải đều là định dạng \\dfrac{a}{b}.

Định dạng JSON bắt buộc:
{
  "metadata": {
    "grade": "${grade}",
    "topic": "${topic}",
    "difficulty": "${diff}",
    "game_mode": "${mode}",
    "language": "vi"
  },
  "questions": [
    {
      "id": 1,
      "grade": ${parseInt(grade) || 3},
      "topic": "${topic}",
      "difficulty": "${diff}",
      "question": "Tính: \\dfrac{2}{7} + \\dfrac{3}{7} = ?",
      "choices": ["\\dfrac{5}{7}", "\\dfrac{5}{14}", "\\dfrac{6}{7}", "\\dfrac{1}{7}"],
      "correct_answer": "\\dfrac{5}{7}",
      "explanation": "Cộng hai phân số cùng mẫu số: Ta cộng hai tử số và giữ nguyên mẫu số: 2 + 3 = 5, mẫu số là 7. Kết quả thu được là \\dfrac{5}{7}.",
      "reward_points": 15,
      "time_limit_seconds": 25
    }
  ]
}`;

    // Xáo trộn danh sách keys ngẫu nhiên (Fisher-Yates shuffle) để phân phối tải
    const shuffledKeys = [...allKeys];
    for (let i = shuffledKeys.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffledKeys[i], shuffledKeys[j]] = [shuffledKeys[j], shuffledKeys[i]];
    }

    let responseText: string | null = null;
    let successKeyIndex = -1;
    let successModelUsed = "";
    const errors: string[] = [];

    // Duyệt qua từng key để tìm key hoạt động tốt nhất
    for (let kIdx = 0; kIdx < shuffledKeys.length; kIdx++) {
      const activeKey = shuffledKeys[kIdx];
      const shortenedKeyForLog = activeKey.substring(0, 8) + "..." + activeKey.substring(activeKey.length - 4);
      
      const activeAi = new GoogleGenAI({
        apiKey: activeKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      // Thử dùng model tối tân hoặc model fallback thông dụng để tối ưu hoá khả năng sống sót của cuộc gọi
      const modelsToTry = [
        "gemini-2.0-flash",
        "gemini-1.5-flash",
        "gemini-2.5-flash",
        "gemini-3.5-flash",
        "gemini-3.1-flash-lite"
      ];
      
      let keySucceeded = false;
      for (const modelToTry of modelsToTry) {
        try {
          console.log(`[Rotator] Thử dùng Key #${kIdx + 1} (${shortenedKeyForLog}) với Model: ${modelToTry}...`);
          const response = await activeAi.models.generateContent({
            model: modelToTry,
            contents: prompt,
            config: {
              systemInstruction,
              temperature: 0.8,
              responseMimeType: "application/json",
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  metadata: {
                    type: Type.OBJECT,
                    properties: {
                      grade: { type: Type.STRING },
                      topic: { type: Type.STRING },
                      difficulty: { type: Type.STRING },
                      game_mode: { type: Type.STRING },
                      language: { type: Type.STRING }
                    },
                    required: ["grade", "topic", "difficulty", "game_mode", "language"]
                  },
                  questions: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        id: { type: Type.INTEGER },
                        grade: { type: Type.INTEGER },
                        topic: { type: Type.STRING },
                        difficulty: { type: Type.STRING },
                        question: { type: Type.STRING },
                        choices: {
                          type: Type.ARRAY,
                          items: { type: Type.STRING }
                        },
                        correct_answer: { type: Type.STRING },
                        explanation: { type: Type.STRING },
                        reward_points: { type: Type.INTEGER },
                        time_limit_seconds: { type: Type.INTEGER }
                      },
                      required: ["id", "grade", "topic", "difficulty", "question", "choices", "correct_answer", "explanation", "reward_points", "time_limit_seconds"]
                    }
                  }
                },
                required: ["metadata", "questions"]
              }
            }
          });

          if (response && response.text) {
            responseText = response.text;
            successKeyIndex = kIdx;
            successModelUsed = modelToTry;
            keySucceeded = true;
            console.log(`[Rotator] Key #${kIdx + 1} (${shortenedKeyForLog}) thành công rực rỡ với Model: ${modelToTry}`);
            break;
          }
        } catch (err: any) {
          const errMsg = err?.message || String(err);
          console.warn(`[Rotator] Thử nghiệm thất bại với Model ${modelToTry} bằng Key #${kIdx + 1}: ${errMsg}`);
          errors.push(`Key #${kIdx + 1} (${shortenedKeyForLog}) [Model ${modelToTry}]: ${errMsg}`);
        }
      }

      if (keySucceeded) {
        break;
      }
    }

    if (!responseText) {
      console.error("[Rotator] Toàn bộ danh sách các API Key được thử đều thất bại.");
      return res.status(500).json({
        success: false,
        error: `Tất cả các API Key của bạn đều không khả dụng hoặc bị lỗi giới hạn. Nhật ký chi tiết lỗi:\n${errors.join("\n")}`
      });
    }

    const data = JSON.parse(responseText);

    // Save the generated questions to dynamic JSON in data/questions
    const safeTopicName = topic.toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "") // remove Vietnamese diacritics
      .replace(/[^a-z0-9]+/g, "_")
      .trim();
    const filename = `grade_${grade}_${safeTopicName || 'topic'}_ai.json`;
    const fullPath = path.join(process.cwd(), 'math_game_app', 'data', 'questions', filename);

    fs.writeFileSync(fullPath, JSON.stringify(data, null, 2), 'utf-8');

    res.json({
      success: true,
      filename,
      dataset: data
    });

  } catch (error: any) {
    console.error("AI Generation Error: ", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// 3. Get score history / rankings
app.get('/api/scores', (req, res) => {
  try {
    if (fs.existsSync(SCORES_FILE)) {
      const data = JSON.parse(fs.readFileSync(SCORES_FILE, 'utf-8'));
      res.json({ success: true, scores: data });
    } else {
      res.json({ success: true, scores: [] });
    }
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 4. Save player score
app.post('/api/scores', (req, res) => {
  try {
    const { player_name, game_name, grade, score, correct_answers, wrong_answers } = req.body;
    let scores = [];
    if (fs.existsSync(SCORES_FILE)) {
      scores = JSON.parse(fs.readFileSync(SCORES_FILE, 'utf-8'));
    }

    const newScore = {
      id: Date.now(),
      player_name: player_name || "Vô danh",
      game_name: game_name || "Math Racing",
      grade: parseInt(grade) || 3,
      score: parseInt(score) || 0,
      correct_answers: parseInt(correct_answers) || 0,
      wrong_answers: parseInt(wrong_answers) || 0,
      date_played: new Date().toISOString().replace('T', ' ').substring(0, 19)
    };

    scores.unshift(newScore); // add to top
    fs.writeFileSync(SCORES_FILE, JSON.stringify(scores, null, 2), 'utf-8');
    res.json({ success: true, score: newScore });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 5. Get file tree & read specific Python codebase files for Workspace viewer UI
app.get('/api/workspace-files', (req, res) => {
  try {
    const rootDir = path.join(process.cwd(), 'math_game_app');
    
    // Recursive directory reader
    function scanDirectory(dirPath: string, relativePrefix = ''): any[] {
      if (!fs.existsSync(dirPath)) return [];
      const items = fs.readdirSync(dirPath);
      const results: any[] = [];

      items.forEach(item => {
        const fullPath = path.join(dirPath, item);
        const relPath = relativePrefix ? `${relativePrefix}/${item}` : item;
        const stat = fs.statSync(fullPath);

        if (stat.isDirectory()) {
          // Skip databases or virtualenv if any
          if (item === '__pycache__' || item === 'database' && relPath.includes('data/database')) {
            // Keep scores inside database directory
            results.push({ name: item, isDirectory: true, path: relPath, children: scanDirectory(fullPath, relPath) });
          } else {
            results.push({ name: item, isDirectory: true, path: relPath, children: scanDirectory(fullPath, relPath) });
          }
        } else {
          results.push({ name: item, isDirectory: false, path: relPath, size: stat.size });
        }
      });
      return results;
    }

    const filesTree = [
      { name: 'main.py', isDirectory: false, path: 'main.py' },
      { name: 'requirements.txt', isDirectory: false, path: 'requirements.txt' },
      { name: 'README.md', isDirectory: false, path: 'README.md' },
      { name: '.env.example', isDirectory: false, path: '.env.example' },
      { name: 'config', isDirectory: true, path: 'config', children: scanDirectory(path.join(rootDir, 'config'), 'config') },
      { name: 'core', isDirectory: true, path: 'core', children: scanDirectory(path.join(rootDir, 'core'), 'core') },
      { name: 'games', isDirectory: true, path: 'games', children: scanDirectory(path.join(rootDir, 'games'), 'games') },
      { name: 'ai', isDirectory: true, path: 'ai', children: scanDirectory(path.join(rootDir, 'ai'), 'ai') },
      { name: 'ui', isDirectory: true, path: 'ui', children: scanDirectory(path.join(rootDir, 'ui'), 'ui') },
      { name: 'utils', isDirectory: true, path: 'utils', children: scanDirectory(path.join(rootDir, 'utils'), 'utils') },
      { name: 'data', isDirectory: true, path: 'data', children: scanDirectory(path.join(rootDir, 'data'), 'data') }
    ];

    res.json({ success: true, tree: filesTree });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 6. Read specific Python file content
app.get('/api/workspace-file-content', (req, res) => {
  try {
    const relPath = req.query.path as string;
    if (!relPath) return res.status(400).json({ success: false, error: "Missing file path" });

    // Prevent path traversal
    const cleanPath = path.normalize(relPath).replace(/^(\.\.(\/|\\))+/, '');
    const fullPath = path.join(process.cwd(), 'math_game_app', cleanPath);

    if (fs.existsSync(fullPath)) {
      const content = fs.readFileSync(fullPath, 'utf-8');
      res.json({ success: true, content });
    } else {
      res.status(404).json({ success: false, error: "File not found: " + relPath });
    }
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Vite & Static file handling setup
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server is booted and running securely on port http://0.0.0.0:${PORT}`);
  });
}

startServer();
