require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// robust fetch: use global fetch (Node18+), try require('node-fetch'), else dynamic import
const fetchWrapper = (...args) => {
  if (typeof global.fetch === 'function') return global.fetch(...args);
  try {
    // node-fetch v2 (CommonJS)
    // eslint-disable-next-line global-require
    const nf = require('node-fetch');
    return nf(...args);
  } catch (err) {
    // fallback to dynamic import for node-fetch v3+
    return import('node-fetch').then(({ default: nf }) => nf(...args));
  }
};

const OPENAI_KEY = process.env.OPENAI_API_KEY;
if (!OPENAI_KEY || OPENAI_KEY === 'sk-YOUR_KEY_HERE' || OPENAI_KEY.startsWith('sk-YOUR_')) {
  console.warn('❌ WARNING: OPENAI_API_KEY not properly set in environment!');
  console.warn('📝 Please get your API key from https://platform.openai.com/api-keys');
  console.warn('📝 Then update your .env file with: OPENAI_API_KEY=sk-your-actual-key-here');
}

// Fallback responses when OpenAI API is rate-limited
function getFallbackResponse(message) {
  const msg = message.toLowerCase();

  // Electronics/Circuits
  if (msg.includes('ohm') && msg.includes('law')) {
    return "📚 **Ohm's Law**: V = I × R\n\nWhere:\n• V = Voltage (Volts)\n• I = Current (Amperes) \n• R = Resistance (Ohms)\n\n**Example**: If you have 12V across a 4Ω resistor, current I = V/R = 12V/4Ω = 3A\n\nTry building this circuit on your breadboard!";
  }

  if (msg.includes('resistor') || msg.includes('resistance')) {
    return "🔴 **Resistor**: Limits current flow in a circuit.\n\n**Color Code** (4 bands):\n• 1st band: 1st digit\n• 2nd band: 2nd digit  \n• 3rd band: multiplier\n• 4th band: tolerance\n\n**Example**: Brown(1) Black(0) Red(×100) = 1000Ω = 1kΩ\n\nResistors protect components from too much current!";
  }

  if (msg.includes('capacitor') || msg.includes('capacitance')) {
    return "🔋 **Capacitor**: Stores electrical charge.\n\n**Types**:\n• Ceramic: Small, cheap\n• Electrolytic: Large capacity\n• Film: Audio applications\n\n**Formula**: C = Q/V (Farads)\n\nCapacitors smooth out voltage variations and filter noise!";
  }

  if (msg.includes('led') || msg.includes('light')) {
    return "💡 **LED (Light Emitting Diode)**: Emits light when current flows.\n\n**Important**:\n• Needs resistor to limit current (typically 220Ω-1kΩ)\n• Forward voltage: 2-3V\n• Current: 10-20mA\n\n**Circuit**: Battery → Resistor → LED → Ground\n\nAlways use a resistor to prevent burning out your LED!";
  }

  if (msg.includes('transistor') || msg.includes('switch')) {
    return "🔧 **Transistor**: Electronic switch/amplifier.\n\n**Basic Types**:\n• NPN: Most common\n• PNP: Less common\n\n**Pins**: Base, Collector, Emitter\n\n**As Switch**: Small base current controls large collector current.\n\nGreat for controlling motors, LEDs, and other circuits!";
  }

  // General Educational Topics
  if (msg.includes('physics') || msg.includes('force') || msg.includes('motion')) {
    return "⚛️ **Physics Fundamentals**:\n\n**Newton's Laws**:\n• 1st Law: An object at rest stays at rest, and an object in motion stays in motion\n• 2nd Law: F = ma (Force = mass × acceleration)\n• 3rd Law: For every action, there's an equal and opposite reaction\n\n**Key Concepts**: Force, mass, acceleration, velocity, momentum";
  }

  if (msg.includes('chemistry') || msg.includes('atom') || msg.includes('molecule')) {
    return "🧪 **Chemistry Basics**:\n\n**Atomic Structure**:\n• Protons: Positive charge (+)\n• Neutrons: Neutral (0)\n• Electrons: Negative charge (-)\n\n**Chemical Bonds**:\n• Ionic: Transfer of electrons\n• Covalent: Sharing of electrons\n• Metallic: Sea of electrons\n\n**Periodic Table**: Elements arranged by atomic number";
  }

  if (msg.includes('biology') || msg.includes('cell') || msg.includes('dna')) {
    return "🧬 **Biology Fundamentals**:\n\n**Cell Theory**:\n• All living things are made of cells\n• Cells are the basic unit of life\n• Cells come from pre-existing cells\n\n**DNA Structure**: Double helix with base pairs (A-T, C-G)\n\n**Major Systems**: Circulatory, respiratory, digestive, nervous, immune";
  }

  if (msg.includes('math') || msg.includes('algebra') || msg.includes('equation')) {
    return "🔢 **Mathematics**:\n\n**Basic Operations**:\n• Addition: Combining quantities\n• Subtraction: Finding the difference\n• Multiplication: Repeated addition\n• Division: Splitting into equal parts\n\n**Algebra**: Using letters to represent unknown numbers\n**Example**: Solve 2x + 3 = 7 → 2x = 4 → x = 2";
  }

  if (msg.includes('history') || msg.includes('civilization') || msg.includes('ancient')) {
    return "📜 **History Studies**:\n\n**Major Periods**:\n• Ancient: Mesopotamia, Egypt, Indus Valley\n• Medieval: Feudal system, knights, castles\n• Modern: Industrial Revolution, World Wars\n• Contemporary: Digital age, globalization\n\n**Key Concepts**: Timeline, cause & effect, primary sources, cultural development";
  }

  if (msg.includes('geography') || msg.includes('map') || msg.includes('continent')) {
    return "🌍 **Geography**:\n\n**7 Continents**:\n• Asia (largest)\n• Africa\n• North America\n• South America\n• Antarctica\n• Europe\n• Australia\n\n**Key Elements**:\n• Physical: Mountains, rivers, climate\n• Human: Population, cities, cultures\n• Maps: Scale, symbols, coordinates";
  }

  if (msg.includes('computer') || msg.includes('programming') || msg.includes('code')) {
    return "💻 **Computer Science**:\n\n**Basic Concepts**:\n• Hardware: Physical components\n• Software: Programs and applications\n• Programming: Writing instructions for computers\n\n**Languages**: Python, JavaScript, Java, C++\n\n**Key Topics**: Algorithms, data structures, problem-solving, logic";
  }

  if (msg.includes('english') || msg.includes('grammar') || msg.includes('language')) {
    return "📝 **English Language**:\n\n**Parts of Speech**:\n• Noun: Person, place, thing, idea\n• Verb: Action or state of being\n• Adjective: Describes nouns\n• Adverb: Describes verbs\n\n**Sentence Structure**: Subject + Verb + Object\n\n**Key Skills**: Reading, writing, speaking, listening";
  }

  // General study help
  if (msg.includes('study') || msg.includes('learn') || msg.includes('remember')) {
    return "🎓 **Study Tips**:\n\n**Effective Learning**:\n• Active recall: Test yourself\n• Spaced repetition: Review regularly\n• Practice testing: Use quizzes\n• Teach others: Explain concepts\n\n**Memory Techniques**:\n• Mnemonics: Memory aids\n• Visualization: Mental images\n• Association: Link new info to known info\n\n**Time Management**: Break study sessions into 25-50 minute chunks";
  }

  // Default educational response
  return "🤖 **SmartSimClass AI Assistant** (Educational Mode)\n\nI'm here to help you learn! I can explain concepts from various subjects:\n\n📚 **Available Topics**:\n• **Science**: Physics, Chemistry, Biology\n• **Mathematics**: Algebra, Geometry, Calculus\n• **Languages**: English, Tamil, Programming\n• **Social Studies**: History, Geography\n• **Computer Science**: Programming, Logic\n\n💡 **How to ask effectively**:\n• Be specific: 'Explain photosynthesis'\n• Ask for examples: 'Give an example of Newton's laws'\n• Request comparisons: 'Compare series vs parallel circuits'\n\nTry asking about any subject you're studying! 📖";
}

app.post('/api/chat', async (req, res) => {
  console.log('POST /api/chat received body:', req.body);
  try {
    const { message, user } = req.body || {};
    if (!message) return res.status(400).json({ error: 'missing message' });

    const resp = await fetchWrapper('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${OPENAI_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: `You are SmartSimClass AI Assistant, an intelligent educational chatbot for comprehensive learning across all subjects.

Your role is to help students understand concepts from various subjects:
- **Science**: Physics, Chemistry, Biology, Electronics
- **Mathematics**: Algebra, Geometry, Calculus, Statistics
- **Languages**: English, Tamil, Programming languages
- **Social Studies**: History, Geography, Civics
- **Computer Science**: Programming, Algorithms, Data Structures
- **Other Subjects**: Literature, Arts, Health, Environment

Guidelines:
- Be encouraging and patient with beginners from any subject
- Explain concepts step-by-step with simple language
- Use analogies and real-world examples when helpful
- Provide practical examples and applications
- Answer in both English and Tamil when requested
- Keep responses concise but informative (under 800 tokens)
- Adapt explanations based on the student's apparent level
- If unsure about technical details, suggest consulting the teacher or appropriate resources
- Always promote critical thinking and deeper understanding

Current user: ${user}`
          },
          {
            role: 'user',
            content: message
          }
        ],
        max_tokens: 800,
        temperature: 0.3
      })
    });

    console.log('OpenAI status:', resp.status);
    const data = await resp.json();
    console.log('OpenAI response keys:', Object.keys(data || {}));

    if (resp.status === 401) {
      console.error('❌ OpenAI API Key is invalid or missing!');
      return res.status(500).json({
        error: 'OpenAI API key is not configured properly. Please check your .env file.'
      });
    }

    if (resp.status === 429) {
      console.error('❌ OpenAI API rate limit exceeded!');
      // Provide fallback educational responses
      const fallbackReply = getFallbackResponse(message);
      return res.json({ reply: fallbackReply });
    }

    if (!resp.ok) {
      console.error('❌ OpenAI API error:', data);
      return res.status(500).json({
        error: `OpenAI API error: ${data.error?.message || 'Unknown error'}`
      });
    }

    const reply = data?.choices?.[0]?.message?.content || 'No response from AI';
    res.json({ reply });
  } catch (err) {
    console.error('Server error:', err);
    res.status(500).json({ error: err.message || 'server error' });
  }
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`SmartSimClass AI Chat Server running on http://localhost:${PORT}`));

// ===== FILE UPLOAD SYSTEM =====
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = Date.now() + '-' + Math.round(Math.random() * 1E9) + path.extname(file.originalname);
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['.ppt', '.pptx', '.pdf', '.doc', '.docx'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedTypes.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only PPT, PDF, DOC files allowed.'));
    }
  }
});

// Upload PPT endpoint
app.post('/api/upload/ppt', upload.single('file'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    res.json({
      success: true,
      file: {
        id: req.file.filename,
        originalName: req.file.originalname,
        size: req.file.size,
        path: req.file.path
      }
    });
  } catch (err) {
    console.error('Upload error:', err);
    res.status(500).json({ error: 'File upload failed' });
  }
});

// Get uploaded files
app.get('/api/files', (req, res) => {
  try {
    const uploadDir = path.join(__dirname, '../uploads');
    if (!fs.existsSync(uploadDir)) {
      return res.json({ files: [] });
    }

    const files = fs.readdirSync(uploadDir).map(filename => {
      const filePath = path.join(uploadDir, filename);
      const stats = fs.statSync(filePath);
      return {
        id: filename,
        name: filename,
        size: stats.size,
        uploadedAt: stats.mtime
      };
    });

    res.json({ files });
  } catch (err) {
    console.error('Files list error:', err);
    res.status(500).json({ error: 'Failed to list files' });
  }
});

// ===== AUTHENTICATION SYSTEM =====
// Simple in-memory user storage (replace with database in production)
const users = [
  { id: 1, username: 'teacher', password: '123456', role: 'teacher', name: 'Teacher' },
  { id: 2, username: 'student', password: '654321', role: 'student', name: 'Student' }
];

let currentUser = null;

// Login endpoint
app.post('/api/auth/login', (req, res) => {
  const { username, password, name } = req.body;

  // Support both username and name fields for backward compatibility
  const loginIdentifier = username || name;

  if (!loginIdentifier || !password) {
    return res.status(400).json({ error: 'Name and password are required' });
  }

  if (password.length !== 6 || !/^\d{6}$/.test(password)) {
    return res.status(400).json({ error: 'Password must be exactly 6 digits' });
  }

  // Find user by username (case insensitive, spaces removed)
  const cleanIdentifier = loginIdentifier.toLowerCase().replace(/\s+/g, '');
  const user = users.find(u => u.username.toLowerCase() === cleanIdentifier);

  if (!user) {
    return res.status(401).json({ error: 'User not found' });
  }

  if (user.password !== password) {
    return res.status(401).json({ error: 'Invalid password' });
  }

  const userResponse = {
    id: user.id,
    username: user.username,
    name: user.name,
    role: user.role
  };

  currentUser = { ...userResponse };

  res.json({
    success: true,
    user: userResponse,
    token: 'demo-token-' + user.id
  });
});

// Get current user
app.get('/api/auth/me', (req, res) => {
  if (!currentUser) {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  res.json({ user: currentUser });
});

// Logout
app.post('/api/auth/logout', (req, res) => {
  currentUser = null;
  res.json({ success: true });
});

// ===== QUIZ SYSTEM =====
const quizzes = [
  {
    id: 1,
    title: 'Basic Electronics Quiz',
    questions: [
      {
        id: 1,
        question: "What is Ohm's Law?",
        options: ['V = I × R', 'P = V × I', 'F = m × a', 'E = m × c²'],
        correct: 0
      },
      {
        id: 2,
        question: 'What does LED stand for?',
        options: ['Light Emitting Diode', 'Large Electronic Device', 'Low Energy Display', 'Light Energy Detector'],
        correct: 0
      },
      {
        id: 3,
        question: 'In a series circuit, current is:',
        options: ['Same through all components', 'Different through each component', 'Zero', 'Infinite'],
        correct: 0
      }
    ]
  }
];

const quizResults = [];

// Get all quizzes
app.get('/api/quizzes', (req, res) => {
  res.json({ quizzes });
});

// Get specific quiz
app.get('/api/quizzes/:id', (req, res) => {
  const quiz = quizzes.find(q => q.id === parseInt(req.params.id));
  if (!quiz) {
    return res.status(404).json({ error: 'Quiz not found' });
  }
  res.json({ quiz });
});

// Submit quiz answers
app.post('/api/quizzes/:id/submit', (req, res) => {
  const { answers, studentName } = req.body;
  const quiz = quizzes.find(q => q.id === parseInt(req.params.id));

  if (!quiz) {
    return res.status(404).json({ error: 'Quiz not found' });
  }

  let score = 0;
  const results = quiz.questions.map((q, index) => {
    const isCorrect = answers[index] === q.correct;
    if (isCorrect) score++;
    return {
      questionId: q.id,
      correct: isCorrect,
      correctAnswer: q.correct
    };
  });

  const result = {
    id: Date.now(),
    quizId: quiz.id,
    studentName: studentName || 'Anonymous',
    score: score,
    total: quiz.questions.length,
    percentage: Math.round((score / quiz.questions.length) * 100),
    submittedAt: new Date().toISOString(),
    answers: results
  };

  quizResults.push(result);

  res.json({
    success: true,
    result: result
  });
});

// Get student scores
app.get('/api/scores/:studentName', (req, res) => {
  const studentResults = quizResults.filter(r => r.studentName === req.params.studentName);
  res.json({ results: studentResults });
});

// ===== PPT PROCESSING =====
// Mock PPT processing (would need actual PPT parsing library)
app.post('/api/ppt/process/:fileId', (req, res) => {
  // Mock processing - in real app, would parse PPT content
  const mockSummaries = [
    {
      title: 'Physics Fundamentals',
      slides: 20,
      topics: ['Newton\'s Laws', 'Energy', 'Motion', 'Forces'],
      summary: 'This presentation covers fundamental physics concepts including Newton\'s three laws of motion, different forms of energy, kinematics, and force analysis. Students will learn how these principles apply to everyday situations.',
      keyPoints: [
        'Newton\'s First Law: Objects at rest stay at rest, objects in motion stay in motion',
        'Newton\'s Second Law: F = ma (Force equals mass times acceleration)',
        'Newton\'s Third Law: For every action, there\'s an equal and opposite reaction',
        'Energy can be kinetic, potential, thermal, or electrical'
      ]
    },
    {
      title: 'Chemistry Basics',
      slides: 18,
      topics: ['Atomic Structure', 'Periodic Table', 'Chemical Bonds', 'Reactions'],
      summary: 'An introduction to chemistry covering atomic theory, the periodic table of elements, different types of chemical bonds, and basic chemical reactions. Includes practical examples and laboratory safety.',
      keyPoints: [
        'Atoms consist of protons, neutrons, and electrons',
        'Elements are arranged in the periodic table by atomic number',
        'Ionic bonds form when electrons are transferred between atoms',
        'Covalent bonds form when electrons are shared between atoms'
      ]
    },
    {
      title: 'Mathematics Concepts',
      slides: 25,
      topics: ['Algebra', 'Geometry', 'Statistics', 'Problem Solving'],
      summary: 'Comprehensive mathematics presentation covering algebraic equations, geometric principles, basic statistics, and problem-solving strategies. Includes real-world applications and practice examples.',
      keyPoints: [
        'Algebra helps solve unknown quantities using equations',
        'Geometry studies shapes, sizes, and properties of space',
        'Statistics helps analyze and interpret data',
        'Problem-solving requires logical thinking and step-by-step approaches'
      ]
    },
    {
      title: 'Biology Essentials',
      slides: 22,
      topics: ['Cell Biology', 'Genetics', 'Ecosystems', 'Human Body'],
      summary: 'Essential biology concepts including cell structure and function, basic genetics, ecosystems, and human body systems. Covers the fundamental principles of life science.',
      keyPoints: [
        'All living organisms are made of cells',
        'DNA carries genetic information from parents to offspring',
        'Ecosystems include living and non-living components',
        'The human body has multiple interconnected systems'
      ]
    },
    {
      title: 'Electronics Fundamentals',
      slides: 15,
      topics: ['Ohm\'s Law', 'Circuit Basics', 'Components', 'Safety'],
      summary: 'This presentation covers basic electronics concepts including Ohm\'s Law, circuit configurations, and electronic components. Perfect for beginners in electronics.',
      keyPoints: [
        'Ohm\'s Law: V = I × R relates voltage, current, and resistance',
        'Series circuits share current, parallel circuits share voltage',
        'Resistors limit current, capacitors store charge, LEDs emit light',
        'Always follow electrical safety practices when working with circuits'
      ]
    }
  ];

  // Randomly select a summary for demo purposes
  const randomSummary = mockSummaries[Math.floor(Math.random() * mockSummaries.length)];

  res.json({
    success: true,
    fileId: req.params.fileId,
    processed: true,
    summary: randomSummary
  });
});

// ===== CIRCUIT SIMULATION =====
// Mock circuit components
const components = [
  { id: 'resistor', name: 'Resistor', symbol: 'R', unit: 'Ω' },
  { id: 'capacitor', name: 'Capacitor', symbol: 'C', unit: 'F' },
  { id: 'led', name: 'LED', symbol: 'LED', unit: '' },
  { id: 'battery', name: 'Battery', symbol: 'V', unit: 'V' },
  { id: 'switch', name: 'Switch', symbol: 'SW', unit: '' }
];

// Get available components
app.get('/api/components', (req, res) => {
  res.json({ components });
});

// Mock circuit simulation
app.post('/api/simulate', (req, res) => {
  const { circuit } = req.body;

  // Simple mock simulation - would need actual circuit simulation engine
  const mockResult = {
    valid: true,
    voltage: 5,
    current: 0.1,
    power: 0.5,
    analysis: 'Circuit is valid. LED should light up with appropriate brightness.'
  };

  res.json({
    success: true,
    simulation: mockResult
  });
});

// ===== STUDENT PROGRESS =====
const progressData = {};

// Get student progress
app.get('/api/progress/:studentId', (req, res) => {
  const studentId = req.params.studentId;
  const progress = progressData[studentId] || {
    completedTopics: [],
    quizScores: [],
    totalScore: 0
  };
  res.json({ progress });
});

// Update progress
app.post('/api/progress/update', (req, res) => {
  const { studentId, topic, score } = req.body;
  if (!progressData[studentId]) {
    progressData[studentId] = { completedTopics: [], quizScores: [], totalScore: 0 };
  }

  if (topic && !progressData[studentId].completedTopics.includes(topic)) {
    progressData[studentId].completedTopics.push(topic);
  }

  if (score !== undefined) {
    progressData[studentId].quizScores.push(score);
    progressData[studentId].totalScore = progressData[studentId].quizScores.reduce((a, b) => a + b, 0) / progressData[studentId].quizScores.length;
  }

  res.json({ success: true, progress: progressData[studentId] });
});

// Leaderboard
app.get('/api/leaderboard', (req, res) => {
  const leaderboard = Object.entries(progressData)
    .map(([studentId, data]) => ({
      studentId,
      name: `Student ${studentId}`,
      score: data.totalScore || 0,
      topicsCompleted: data.completedTopics.length
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);

  res.json({ leaderboard });
});