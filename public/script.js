const chatArea = document.getElementById('chatArea');
const messageInput = document.getElementById('messageInput');
const sendBtn = document.getElementById('sendBtn');
const emptyState = document.querySelector('.empty-state');

let conversationHistory = [];
let isLoading = false;

const API_BASE_URL = 'http://localhost:3000';
const API_CHAT_ENDPOINT = '/api/chat';

document.addEventListener('DOMContentLoaded', () => {
    // Prevent form submission if inside a form
    if (messageInput.form) {
        messageInput.form.addEventListener('submit', e => e.preventDefault());
    }
    messageInput.addEventListener('keypress', handleKeyPress);
    sendBtn.addEventListener('click', sendMessage);
    messageInput.focus();
});

function handleKeyPress(e) {
    if (e.key === 'Enter' && !isLoading) {
        e.preventDefault();
        sendMessage();
    }
}

async function sendMessage() {
    const userMessage = messageInput.value.trim();
    if (!userMessage || isLoading) return;

    // Remove empty state if present
    if (emptyState && emptyState.parentNode) {
        emptyState.remove();
    }

    addMessage(userMessage, 'user');
    messageInput.value = '';
    messageInput.focus();

    conversationHistory.push({
        role: 'user',
        parts: [{ text: userMessage }]
    });

    const typingId = showTypingIndicator();
    try {
        isLoading = true;
        sendBtn.disabled = true;
        messageInput.disabled = true;

        const response = await fetch(`${API_BASE_URL}${API_CHAT_ENDPOINT}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify({
                messages: conversationHistory
            })
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        const aiResponse = data.response;

        if (!aiResponse) {
            throw new Error('No response text received from API');
        }

        removeTypingIndicator(typingId);
        addMessage(aiResponse, 'bot');

        // Add to conversation history
        conversationHistory.push({
            role: 'model',
            parts: [{ text: aiResponse }]
        });

        scrollChatToBottom();
    } catch (error) {
        console.error('Chat Error:', error);
        removeTypingIndicator(typingId);
        let errorMessage = 'Error: Failed to get response.';
        if (error.message.includes('Failed to fetch')) {
            errorMessage = 'Error: Cannot connect to server. Make sure the backend is running on port 3000.';
        } else if (error.message) {
            errorMessage = `Error: ${error.message}`;
        }
        addMessage(errorMessage, 'bot');
    } finally {
        isLoading = false;
        sendBtn.disabled = false;
        messageInput.disabled = false;
        messageInput.focus();
    }
}

function addMessage(text, role) {
    const msgDiv = document.createElement('div');
    msgDiv.className = role === 'user' ? 'msg user' : 'msg bot';
    // User: plain text, Bot: Markdown
    if (role === 'bot') {
        msgDiv.innerHTML = marked.parse(text);
        // Add copy buttons to code blocks
        const codeBlocks = msgDiv.querySelectorAll('pre code');
        codeBlocks.forEach((codeBlock) => {
            const copyBtn = document.createElement('button');
            copyBtn.className = 'copy-code-btn';
            copyBtn.innerText = 'Copy';
            copyBtn.onclick = function() {
                navigator.clipboard.writeText(codeBlock.innerText)
                    .then(() => {
                        copyBtn.innerText = 'Copied!';
                        setTimeout(() => copyBtn.innerText = 'Copy', 1200);
                    });
            };
            // Position above code
            codeBlock.parentNode.style.position = 'relative';
            codeBlock.parentNode.appendChild(copyBtn);
        });
    } else {
        msgDiv.textContent = text;
    }
    chatArea.appendChild(msgDiv);
    scrollChatToBottom();
}

function showTypingIndicator() {
    const msgDiv = document.createElement('div');
    msgDiv.className = 'msg bot';
    msgDiv.id = 'typing-indicator';
    msgDiv.innerHTML = `
      <span class="typing-thinking">
        <span class="thinking-label">Thinking<span class="thinking-dots"><span>.</span><span>.</span><span>.</span></span></span>
      </span>
    `;
    chatArea.appendChild(msgDiv);
    animateThinkingDots();
    scrollChatToBottom();
    return msgDiv.id;
}

// Animation handler for dots
function animateThinkingDots() {
    const label = document.querySelector('.thinking-label .thinking-dots');
    if (!label) return;
    let visible = 1;
    setInterval(() => {
        const dots = label.querySelectorAll('span');
        dots.forEach((dot, i) => {
            dot.style.opacity = i < visible ? '1' : '0.2';
        });
        visible = (visible % 3) + 1;
    }, 400);
}


function removeTypingIndicator(id) {
    const element = document.getElementById(id);
    if (element) {
        element.remove();
    }
}

function scrollChatToBottom() {
    setTimeout(() => {
        chatArea.scrollTop = chatArea.scrollHeight;
    }, 0);
}

// Optional: clear chat
function clearChat() {
    chatArea.innerHTML = '';
    conversationHistory = [];
    const emptyStateDiv = document.createElement('div');
    emptyStateDiv.className = 'empty-state';
    emptyStateDiv.innerHTML = `
        <div class="empty-state-icon">⚔️</div>
        <div class="empty-state-text">Welcome to Smockey</div>
        <div class="empty-state-subtext">Powered by Gemini AI. Start a conversation to begin.</div>
    `;
    chatArea.appendChild(emptyStateDiv);
    messageInput.focus();
}
