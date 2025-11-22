class ChatApp {
    constructor() {
        this.currentChat = this.generateChatId();
        this.messages = [];
        this.isLoading = false;
        this.ws = null;
        this.apiKey = null; // se obtiene al desbloquear la UI
        
        this.initializeElements();
        this.initializeEventListeners();
        this.connectWebSocket();
        this.loadChatHistory();
    }

    initializeElements() {
        this.messageInput = document.getElementById('messageInput');
        this.sendButton = document.getElementById('sendButton');
        this.messagesContainer = document.getElementById('messagesContainer');
        this.loadingOverlay = document.getElementById('loadingOverlay');
        this.newChatBtn = document.getElementById('newChatBtn');
        this.chatHistory = document.getElementById('chatHistory');
        this.statusIndicator = document.getElementById('status');
        // elementos para desbloqueo
        this.unlockModal = document.getElementById('unlockModal');
        this.unlockInput = document.getElementById('unlockInput');
        this.unlockBtn = document.getElementById('unlockBtn');
        this.unlockError = document.getElementById('unlockError');
    }

    initializeEventListeners() {
        this.sendButton.addEventListener('click', () => this.sendMessage());
        
        this.messageInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.sendMessage();
            }
        });

        this.messageInput.addEventListener('input', () => {
            this.autoResizeTextarea();
        });

        this.newChatBtn.addEventListener('click', () => this.startNewChat());

        // Unlock modal
        if (this.unlockBtn) {
            this.unlockBtn.addEventListener('click', () => this.attemptUnlock());
            this.unlockInput.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') this.attemptUnlock();
            });
        }

        // Sugerencias rápidas
        document.querySelectorAll('.suggestion-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const prompt = e.target.getAttribute('data-prompt');
                this.messageInput.value = prompt;
                this.sendMessage();
            });
        });
    }

    connectWebSocket() {
        try {
            this.ws = new WebSocket('ws://localhost:8080');
            
            this.ws.onopen = () => {
                console.log('🔗 WebSocket conectado');
                this.updateStatus('connected');
                
                // Registrar cliente
                this.ws.send(JSON.stringify({
                    type: 'register',
                    clientId: this.currentChat
                }));
            };

            this.ws.onmessage = (event) => {
                const data = JSON.parse(event.data);
                this.handleWebSocketMessage(data);
            };

            this.ws.onclose = () => {
                console.log('🔌 WebSocket desconectado');
                this.updateStatus('disconnected');
                
                // Intentar reconectar después de 3 segundos
                setTimeout(() => this.connectWebSocket(), 3000);
            };

            this.ws.onerror = (error) => {
                console.error('❌ Error WebSocket:', error);
                this.updateStatus('error');
            };

        } catch (error) {
            console.error('Error conectando WebSocket:', error);
        }
    }

    handleWebSocketMessage(data) {
        switch (data.type) {
            case 'stream_chunk':
                this.handleStreamChunk(data.content);
                break;
            case 'stream_complete':
                this.handleStreamComplete();
                break;
            case 'stream_error':
                this.handleStreamError(data.error);
                break;
        }
    }

    async sendMessage() {
        const message = this.messageInput.value.trim();
        if (!message || this.isLoading) return;

        // Verificar que la UI esté desbloqueada
        if (!this.apiKey) {
            this.showUnlockModal();
            return;
        }

        // Agregar mensaje del usuario
        this.addMessage('user', message);
        this.messageInput.value = '';
        this.autoResizeTextarea();

        // Mostrar indicador de typing
        this.showTypingIndicator();

        try {
            console.log('📤 Enviando mensaje a Azure OpenAI...');
            
            const response = await fetch('/api/rmi/invoke', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-api-key': this.apiKey
                },
                body: JSON.stringify({
                    method: 'streamChat',
                    params: {
                        messages: [
                            ...this.messages,
                            { role: 'user', content: message }
                        ],
                        callbackUrl: 'ws://localhost:8080'
                    },
                    clientId: this.currentChat
                })
            });

            if (!response.ok) {
                throw new Error(`Error HTTP! estado: ${response.status}`);
            }

            const result = await response.json();
            
            if (!result.success) {
                throw new Error(result.error || 'Error desconocido del servidor');
            }

            console.log('✅ Mensaje enviado correctamente al servidor');

        } catch (error) {
            console.error('❌ Error enviando mensaje:', error);
            this.handleError('Error al comunicarse con el servidor: ' + error.message);
            this.hideTypingIndicator();
        }
    }

    // Modal unlock helpers
    showUnlockModal() {
        if (this.unlockModal) this.unlockModal.style.display = 'flex';
    }

    hideUnlockModal() {
        if (this.unlockModal) this.unlockModal.style.display = 'none';
        if (this.unlockError) this.unlockError.style.display = 'none';
        if (this.unlockInput) this.unlockInput.value = '';
    }

    async attemptUnlock() {
        const pw = this.unlockInput?.value || '';
        try {
            const res = await fetch('/auth/unlock', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ password: pw })
            });

            if (!res.ok) {
                this.unlockError.style.display = 'block';
                return;
            }

            const data = await res.json();
            if (data && data.apiKey) {
                this.apiKey = data.apiKey;
                this.hideUnlockModal();
                this.showUnlockedBadge();
            } else {
                this.unlockError.style.display = 'block';
            }
        } catch (err) {
            console.error('Error desbloqueando UI:', err);
            if (this.unlockError) this.unlockError.style.display = 'block';
        }
    }

    showUnlockedBadge() {
        const badge = document.getElementById('unlockBadge');
        if (!badge) return;
        badge.classList.remove('hidden');
        badge.addEventListener('click', () => this.fetchAdminStreams());
    }

    async fetchAdminStreams() {
        try {
            const res = await fetch('/admin/streams', {
                method: 'GET',
                headers: { 'x-api-key': this.apiKey }
            });
            const data = await res.json();
            if (data && data.success) {
                const s = data.status;
                alert(`Streams activos: ${s.currentStreams}\nEn cola: ${s.queueLength}\nClientes en cola: ${s.queuedClients.join(', ') || 'ninguno'}`);
            } else {
                alert('No se pudo obtener el estado de streams');
            }
        } catch (err) {
            console.error('Error fetching admin streams:', err);
            alert('Error consultando estado de streams');
        }
    }

    handleStreamChunk(content) {
        this.hideTypingIndicator();
        
        let assistantMessage = this.messagesContainer.querySelector('.message.assistant:last-child');
        
        if (!assistantMessage || assistantMessage.querySelector('.typing-indicator')) {
            if (assistantMessage && assistantMessage.querySelector('.typing-indicator')) {
                assistantMessage.remove();
            }
            this.addMessage('assistant', content, false);
        } else {
            const messageText = assistantMessage.querySelector('.message-text');
            messageText.textContent += content;
        }

        // Scroll to bottom
        this.scrollToBottom();
    }

    handleStreamComplete() {
        this.isLoading = false;
        this.sendButton.disabled = false;
        this.saveChatHistory();
        console.log('✅ Stream completado');
    }

    handleStreamError(error) {
        this.hideTypingIndicator();
        this.addMessage('assistant', `❌ Error del servidor: ${error}`, true);
        this.isLoading = false;
        this.sendButton.disabled = false;
        console.error('❌ Error en stream:', error);
    }

    handleError(errorMessage) {
        this.addMessage('assistant', `❌ ${errorMessage}`, true);
        this.isLoading = false;
        this.sendButton.disabled = false;
    }

    addMessage(role, content, final = true) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${role}`;
        
        const time = new Date().toLocaleTimeString('es-ES', { 
            hour: '2-digit', 
            minute: '2-digit' 
        });

        messageDiv.innerHTML = `
            <div class="message-avatar">
                ${role === 'user' ? '<i class="fas fa-user"></i>' : '<svg width="28" height="28" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M18 36 L28 20 L46 44 L36 44 L28 32 Z" fill="#0D0D0D" opacity="0.9"/></svg>'}
            </div>
            <div class="message-content">
                <div class="message-text">${this.escapeHtml(content)}</div>
                <div class="message-time">${time}</div>
            </div>
        `;

        // Si es un mensaje final, agregar a la historia
        if (final && role === 'user') {
            this.messages.push({ role, content });
        }

        // Remover mensaje de bienvenida si existe
        const welcomeMessage = this.messagesContainer.querySelector('.welcome-message');
        if (welcomeMessage && role === 'user') {
            welcomeMessage.remove();
        }

        this.messagesContainer.appendChild(messageDiv);
        this.scrollToBottom();
    }

    showTypingIndicator() {
        this.isLoading = true;
        this.sendButton.disabled = true;

        const typingDiv = document.createElement('div');
        typingDiv.className = 'message assistant';
        typingDiv.innerHTML = `
            <div class="message-avatar">
                <svg width="28" height="28" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M18 36 L28 20 L46 44 L36 44 L28 32 Z" fill="#0D0D0D" opacity="0.9"/></svg>
            </div>
            <div class="message-content">
                <div class="typing-indicator">
                    <div class="typing-dot"></div>
                    <div class="typing-dot"></div>
                    <div class="typing-dot"></div>
                </div>
            </div>
        `;

        this.messagesContainer.appendChild(typingDiv);
        this.scrollToBottom();
    }

    hideTypingIndicator() {
        const typingIndicator = this.messagesContainer.querySelector('.typing-indicator');
        if (typingIndicator) {
            typingIndicator.closest('.message').remove();
        }
    }

    startNewChat() {
        this.currentChat = this.generateChatId();
        this.messages = [];
        this.messagesContainer.innerHTML = `
            <div class="message welcome-message">
                <div class="message-avatar">
                    <svg width="28" height="28" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M18 36 L28 20 L46 44 L36 44 L28 32 Z" fill="#0D0D0D" opacity="0.9"/></svg>
                </div>
                <div class="message-content">
                    <h3>¡Hola! Soy ChatAi</h3>
                    <p>Estoy listo para ayudarte. Escribe tu consulta y presiona enviar.</p>
                </div>
            </div>
        `;

        // Re-inicializar event listeners para los nuevos botones de sugerencias
        document.querySelectorAll('.suggestion-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const prompt = e.target.getAttribute('data-prompt');
                this.messageInput.value = prompt;
                this.sendMessage();
            });
        });

        this.loadChatHistory();
    }

    autoResizeTextarea() {
        this.messageInput.style.height = 'auto';
        this.messageInput.style.height = Math.min(this.messageInput.scrollHeight, 120) + 'px';
    }

    scrollToBottom() {
        this.messagesContainer.scrollTop = this.messagesContainer.scrollHeight;
    }

    updateStatus(status) {
        const statusMap = {
            connected: { text: 'En línea', class: 'status-connected' },
            disconnected: { text: 'Desconectado', class: 'status-disconnected' },
            error: { text: 'Error', class: 'status-error' }
        };

        const statusInfo = statusMap[status] || statusMap.disconnected;
        this.statusIndicator.innerHTML = `<i class="fas fa-circle"></i> ${statusInfo.text}`;
        this.statusIndicator.className = `status ${statusInfo.class}`;
    }

    generateChatId() {
        return 'chat_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }

    escapeHtml(unsafe) {
        return unsafe
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/\"/g, "&quot;")
            .replace(/'/g, "&#039;")
            .replace(/\n/g, '<br>');
    }

    saveChatHistory() {
        const chatData = {
            id: this.currentChat,
            title: this.messages[0]?.content?.substring(0, 30) + '...' || 'Nuevo Chat',
            timestamp: new Date().toISOString(),
            messageCount: this.messages.length
        };

        let history = JSON.parse(localStorage.getItem('chatHistory') || '[]');
        const existingIndex = history.findIndex(chat => chat.id === this.currentChat);
        
        if (existingIndex !== -1) {
            history[existingIndex] = chatData;
        } else {
            history.unshift(chatData);
        }

        // Mantener solo los últimos 20 chats
        history = history.slice(0, 20);
        localStorage.setItem('chatHistory', JSON.stringify(history));
        
        this.loadChatHistory();
    }

    loadChatHistory() {
        const history = JSON.parse(localStorage.getItem('chatHistory') || '[]');
        
        this.chatHistory.innerHTML = history.map(chat => `
            <div class="chat-history-item" data-chat-id="${chat.id}">
                <div class="chat-title">${chat.title}</div>
                <div class="chat-meta">${new Date(chat.timestamp).toLocaleDateString()} • ${chat.messageCount} mensajes</div>
            </div>
        `).join('');

        // Agregar event listeners a los items del historial
        this.chatHistory.querySelectorAll('.chat-history-item').forEach(item => {
            item.addEventListener('click', () => {
                const chatId = item.getAttribute('data-chat-id');
                this.loadChat(chatId);
            });
        });
    }

    loadChat(chatId) {
        // En una implementación real, cargarías el chat desde el servidor
        console.log('Cargando chat:', chatId);
        this.currentChat = chatId;
        this.startNewChat(); // Por ahora, empezamos un chat nuevo
    }
}

// Inicializar la aplicación cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
    new ChatApp();
    console.log('🚀 ChatAi inicializada');
});
