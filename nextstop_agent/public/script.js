const chatContainer = document.getElementById('chat-container');
const chatForm = document.getElementById('chat-form');
const userInput = document.getElementById('user-input');
const voiceBtn = document.getElementById('voice-btn');
const connectionStatus = document.getElementById('connection-status');
const languageSelect = document.getElementById('language-select');

// Web Speech API
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition;
let isListening = false;
let synthesis = window.speechSynthesis;

// Initialize Speech Recognition
if (SpeechRecognition) {
    recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.lang = navigator.language || 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    
    // Update recognition language on selection change
    languageSelect.addEventListener('change', (e) => {
        if (e.target.value) {
            recognition.lang = e.target.value;
        } else {
            recognition.lang = navigator.language || 'en-US';
        }
    });

    recognition.onstart = () => {
        isListening = true;
        voiceBtn.classList.add('listening');
        userInput.placeholder = "Listening...";
    };

    recognition.onend = () => {
        isListening = false;
        voiceBtn.classList.remove('listening');
        userInput.placeholder = "Type or speak a message...";
    };

    recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        userInput.value = transcript;
        handleUserMessage(transcript);
    };

    recognition.onerror = (event) => {
        console.error('Speech recognition error', event.error);
        isListening = false;
        voiceBtn.classList.remove('listening');
        userInput.placeholder = "Error listening. Try again.";
    };
} else {
    console.log("Web Speech API not supported in this browser.");
}

// Voice Button Click
voiceBtn.addEventListener('click', () => {
    if (!recognition) {
        alert("Sorry, your browser doesn't support voice input. Please try Chrome, Edge, or Safari.");
        return;
    }
    
    if (isListening) {
        recognition.stop();
    } else {
        // Stop any ongoing speech output
        synthesis.cancel();
        // Force language update before starting
        if (languageSelect.value) {
            recognition.lang = languageSelect.value;
        }
        recognition.start();
    }
});

// Helper: Format Markdown to HTML (Simple)
const formatMessage = (text) => {
    let html = text
        // Bold
        .replace(/\*\*(.*?)\*\*/g, '<span class="md-bold">$1</span>')
        // Code
        .replace(/`(.*?)`/g, '<span class="md-code">$1</span>')
        // Newlines
        .replace(/\n/g, '<br>');
    
    // Simple list handling
    if (html.includes('• ')) {
        const parts = html.split('<br>');
        html = parts.map(part => {
             if (part.trim().startsWith('• ')) {
                 return `<li class="md-list">${part.replace('• ', '')}</li>`;
             }
             return part;
        }).join('<br>');
    }
    
    return html;
};

// Add Message to Chat
const addMessage = (text, sender) => {
    const div = document.createElement('div');
    div.classList.add('message', `${sender}-message`);
    
    // Avatar
    const avatar = document.createElement('div');
    avatar.classList.add('avatar');
    avatar.innerHTML = sender === 'bot' ? '<i class="fa-solid fa-robot"></i>' : '<i class="fa-solid fa-user"></i>';
    
    // Content
    const content = document.createElement('div');
    content.classList.add('message-content');
    content.innerHTML = formatMessage(text);
    
    div.appendChild(avatar);
    div.appendChild(content);
    
    chatContainer.appendChild(div);
    chatContainer.scrollTop = chatContainer.scrollHeight;
};

// Speak Text Response
const speakResponse = (text, language = 'en') => {
    if (!synthesis) return;
    
    // Remove formatting symbols for speech
    const cleanText = text
        .replace(/\*\*/g, '')
        .replace(/`/g, '')
        .replace(/🚌|🎫|✅|❌|🔍|📍|✏️|👋|😊/g, ''); // Remove emojis
        
    const utterance = new SpeechSynthesisUtterance(cleanText);
    
    // Try to set voice based on detected language
    const voices = synthesis.getVoices();
    // Look for a voice that matches the language code (e.g., 'hi' matches 'hi-IN')
    const matchingVoice = voices.find(voice => voice.lang.startsWith(language));
    
    if (matchingVoice) {
        utterance.voice = matchingVoice;
        utterance.lang = matchingVoice.lang;
    }
    
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    synthesis.speak(utterance);
};

// Show Typing Indicator
const showTyping = () => {
    const div = document.createElement('div');
    div.id = 'typing-indicator';
    div.classList.add('message', 'bot-message');
    div.innerHTML = `
        <div class="avatar"><i class="fa-solid fa-robot"></i></div>
        <div class="message-content">
            <div class="typing"><span></span><span></span><span></span></div>
        </div>
    `;
    chatContainer.appendChild(div);
    chatContainer.scrollTop = chatContainer.scrollHeight;
};

const removeTyping = () => {
    const typing = document.getElementById('typing-indicator');
    if (typing) typing.remove();
};

// Handle User Message
const handleUserMessage = async (message) => {
    if (!message.trim()) return;
    
    // Add user message
    addMessage(message, 'user');
    userInput.value = '';
    
    showTyping();
    
    // Get selected language, only send 2-char code for Gemini unless it's auto
    const selectedLang = languageSelect.value ? languageSelect.value.split('-')[0] : null;
    
    try {
        const response = await fetch('/api/query', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                query: message,
                language: selectedLang 
            })
        });
        
        const data = await response.json();
        
        removeTyping();
        
        const botResponse = data.message || "I didn't understand that. Could you try again?";
        addMessage(botResponse, 'bot');
        
        // Pass the detected language to the speaker
        speakResponse(botResponse, data.language);
        
    } catch (error) {
        removeTyping();
        addMessage("Sorry, I'm having trouble connecting to the server.", 'bot');
        console.error(error);
    }
};

// Form Submit
chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (isListening) recognition.stop();
    handleUserMessage(userInput.value);
});

// Check Server Health
const checkHealth = async () => {
    try {
        await fetch('/health');
        connectionStatus.style.display = 'flex';
    } catch (e) {
        connectionStatus.style.display = 'none';
        console.error("Server offline");
    }
};

checkHealth();
