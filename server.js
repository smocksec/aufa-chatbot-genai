// Import essential modules
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { GoogleGenAI } = require('@google/genai');
const path = require('path');

// Load environment variables
dotenv.config();

// Initialize Express app
const app = express();

// Initialize Gemini AI client with API key
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

// Define global variable for the default Gemini model
const GEMINI_MODEL = 'gemini-2.5-pro';

// Middleware setup
app.use(cors()); // Enable cross-origin requests
app.use(express.json()); // Parse incoming JSON requests
app.use(express.static(path.join(__dirname, 'public'))); // Serve static files from public folder

// Serve index.html for root route
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

/**
 * POST /api/chat
 * Endpoint enables multi-turn chat with Gemini AI
 */
app.post('/api/chat', async (req, res) => {
  try {
    const { messages } = req.body;

    // Validate that the input is an array
    if (!Array.isArray(messages)) {
      return res.status(400).json({
        error: 'Invalid request format. Expected messages array.',
      });
    }

    if (messages.length === 0) {
      return res.status(400).json({
        error: 'Messages array cannot be empty.',
      });
    }

    // Transform each message into the Gemini-compatible format:
    // { role: 'user' | 'model', parts: [{ text: '...' }] }
    const contents = messages.map((msg) => ({
      role: msg.role === 'user' ? 'user' : 'model',
      parts: Array.isArray(msg.parts)
        ? msg.parts
        : [{ text: msg.parts || msg.content || '' }],
    }));

    // Call Gemini using the new SDK API
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents,
      config: {
        systemInstruction: {
          role: 'system',
          parts: [
        {
          text: [
            'You are a cybersecurity expert.',
            'Always respond using clean Markdown.',
            'Rules for formatting:',
            '- Use clear headings (##, ###).',
            '- Use bullet points for lists.',
            '- Use code blocks for code snippets.',
            '- Use newline characters to separate paragraphs.',
            '- For every important highlight or key term, prefix the line with a symbol like "•" or "⚡".',
            '- Keep paragraphs short and easy to scan.',
            '- Do NOT include long intro sentences like "Of course!" or "Here is..."; go straight to the answer.'
          ].join('\n'),
        },
      ],
    },
  },
});
// response.text holds the generated text output
    const responseText = response.text;

    if (!responseText) {
       return res.status(500).json({
    error: 'No text returned from Gemini model',
  });
}

return res.json({
  response: responseText,
  model: GEMINI_MODEL,
  timestamp: new Date().toISOString(),
});


    return res.json({
      response: responseText,
      model: GEMINI_MODEL,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Chat API Error:', error);

    return res.status(500).json({
      error: 'Failed to process chat request',
      message: error.message || 'Internal server error',
      timestamp: new Date().toISOString(),
    });
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    model: GEMINI_MODEL,
    timestamp: new Date().toISOString(),
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Endpoint not found',
    path: req.path,
    method: req.method,
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Server Error:', err);
  res.status(500).json({
    error: 'Internal server error',
    message: err.message,
  });
});

// Start the server on the specified port
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`\n╔════════════════════════════════════════════════╗`);
  console.log(`║  🔐 Gemini AI Chatbot Server Started           ║`);
  console.log(`║  🌐 http://localhost:${PORT}`);
  console.log(`║  🤖 Model: ${GEMINI_MODEL.padEnd(33)}║`);
  console.log(`║  ✅ Ready to serve Gemini-powered endpoints    ║`);
  console.log(`╚════════════════════════════════════════════════╝\n`);
  console.log(`📍 API Endpoints:`);
  console.log(`   - GET  /              (Frontend)`);
  console.log(`   - POST /api/chat      (Chat endpoint)`);
  console.log(`   - GET  /api/health    (Health check)\n`);
});

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\n\n📛 Server shutting down...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n\n📛 Server terminated...');
  process.exit(0);
});
