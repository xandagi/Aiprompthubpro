// AI Prompt Hub Pro - Core Logic

document.addEventListener('DOMContentLoaded', () => {
    // --- Elements ---
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');
    const themeToggle = document.getElementById('theme-toggle');
    const sunIcon = document.getElementById('sun-icon');
    const moonIcon = document.getElementById('moon-icon');
    const body = document.body;

    // Prompt Elements
    const addPromptBtn = document.getElementById('add-prompt-btn');
    const promptModal = document.getElementById('prompt-modal');
    const cancelModal = document.getElementById('cancel-modal');
    const savePromptBtn = document.getElementById('save-prompt-btn');
    const promptsList = document.getElementById('prompts-list');
    const promptSearch = document.getElementById('prompt-search');
    const modalTitle = document.getElementById('modal-title');
    
    // Modal Inputs
    const titleInput = document.getElementById('prompt-title-input');
    const tagsInput = document.getElementById('prompt-tags-input');
    const textInput = document.getElementById('prompt-text-input');

    // YouTube Helper Elements
    const ytTopic = document.getElementById('yt-topic');
    const ytResult = document.getElementById('yt-result');
    const copyYtBtn = document.getElementById('copy-yt-btn');
    const genTitleBtn = document.getElementById('gen-title');
    const genDescBtn = document.getElementById('gen-desc');
    const genTagsBtn = document.getElementById('gen-tags');

    // Quick Tools
    const openChatGPT = document.getElementById('open-chatgpt');
    const openGemini = document.getElementById('open-gemini');
    const openYouTube = document.getElementById('open-youtube');

    let currentEditingId = null;
    let prompts = [];

    // --- Tab Switching ---
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const tabId = btn.getAttribute('data-tab');
            
            tabBtns.forEach(b => b.classList.remove('active'));
            tabContents.forEach(c => c.classList.remove('active'));
            
            btn.classList.add('active');
            document.getElementById(tabId).classList.add('active');
        });
    });

    // --- Theme Management ---
    const loadTheme = () => {
        chrome.storage.local.get(['theme'], (result) => {
            if (result.theme === 'dark') {
                body.classList.remove('light-mode');
                body.classList.add('dark-mode');
                sunIcon.classList.add('hidden');
                moonIcon.classList.remove('hidden');
            } else {
                body.classList.add('light-mode');
                body.classList.remove('dark-mode');
                sunIcon.classList.remove('hidden');
                moonIcon.classList.add('hidden');
            }
        });
    };

    themeToggle.addEventListener('click', () => {
        const isDark = body.classList.contains('dark-mode');
        if (isDark) {
            body.classList.replace('dark-mode', 'light-mode');
            chrome.storage.local.set({ theme: 'light' });
            sunIcon.classList.remove('hidden');
            moonIcon.classList.add('hidden');
        } else {
            body.classList.replace('light-mode', 'dark-mode');
            chrome.storage.local.set({ theme: 'dark' });
            sunIcon.classList.add('hidden');
            moonIcon.classList.remove('hidden');
        }
    });

    // --- Prompt Hub Logic ---
    const loadPrompts = () => {
        chrome.storage.local.get(['prompts'], (result) => {
            prompts = result.prompts || [];
            renderPrompts(prompts);
        });
    };

    const renderPrompts = (items) => {
        promptsList.innerHTML = '';
        if (items.length === 0) {
            promptsList.innerHTML = '<p style="text-align:center; opacity:0.5; margin-top:20px;">No prompts found. Add your first one!</p>';
            return;
        }

        items.forEach(p => {
            const card = document.createElement('div');
            card.className = 'card';
            
            const tagsHtml = p.tags ? p.tags.split(',').map(tag => `<span class="tag">${tag.trim()}</span>`).join('') : '';
            
            card.innerHTML = `
                <h4>${p.title}</h4>
                <p>${p.text}</p>
                <div class="tags">${tagsHtml}</div>
                <div class="card-actions">
                    <button class="text-btn edit-btn" data-id="${p.id}">Edit</button>
                    <button class="text-btn copy-btn" data-text="${p.text.replace(/"/g, '&quot;')}">Copy</button>
                    <button class="text-btn delete-btn" data-id="${p.id}" style="color: #ff4757">Delete</button>
                </div>
            `;
            promptsList.appendChild(card);
        });

        // Add Event Listeners to buttons
        document.querySelectorAll('.edit-btn').forEach(btn => {
            btn.addEventListener('click', () => editPrompt(btn.getAttribute('data-id')));
        });
        document.querySelectorAll('.copy-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                navigator.clipboard.writeText(btn.getAttribute('data-text'));
                const originalText = btn.textContent;
                btn.textContent = 'Copied!';
                setTimeout(() => btn.textContent = originalText, 1500);
            });
        });
        document.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', () => deletePrompt(btn.getAttribute('data-id')));
        });
    };

    const savePrompt = () => {
        const title = titleInput.value.trim();
        const tags = tagsInput.value.trim();
        const text = textInput.value.trim();

        if (!title || !text) {
            alert('Title and Prompt text are required!');
            return;
        }

        if (currentEditingId) {
            const index = prompts.findIndex(p => p.id === currentEditingId);
            prompts[index] = { ...prompts[index], title, tags, text };
        } else {
            const newPrompt = {
                id: Date.now().toString(),
                title,
                tags,
                text,
                date: new Date().toLocaleDateString()
            };
            prompts.unshift(newPrompt);
        }

        chrome.storage.local.set({ prompts }, () => {
            renderPrompts(prompts);
            closeModal();
        });
    };

    const deletePrompt = (id) => {
        if (confirm('Are you sure you want to delete this prompt?')) {
            prompts = prompts.filter(p => p.id !== id);
            chrome.storage.local.set({ prompts }, () => {
                renderPrompts(prompts);
            });
        }
    };

    const editPrompt = (id) => {
        const p = prompts.find(prompt => prompt.id === id);
        if (p) {
            currentEditingId = id;
            modalTitle.textContent = 'Edit Prompt';
            titleInput.value = p.title;
            tagsInput.value = p.tags;
            textInput.value = p.text;
            promptModal.classList.remove('hidden');
        }
    };

    const closeModal = () => {
        promptModal.classList.add('hidden');
        titleInput.value = '';
        tagsInput.value = '';
        textInput.value = '';
        currentEditingId = null;
        modalTitle.textContent = 'Add New Prompt';
    };

    // Prompt Search
    promptSearch.addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase();
        const filtered = prompts.filter(p => 
            p.title.toLowerCase().includes(query) || 
            p.tags.toLowerCase().includes(query)
        );
        renderPrompts(filtered);
    });

    // --- YouTube Helper Mock Logic ---
    const generateYT = (type) => {
        const topic = ytTopic.value.trim();
        if (!topic) {
            alert('Please enter a topic first!');
            return;
        }

        let result = "";
        if (type === 'title') {
            result = `1. The Ultimate Guide to ${topic}\n2. How to Master ${topic} in 5 Minutes\n3. Why You Need to Know About ${topic}\n4. 10 Secrets of ${topic} Revealed!`;
        } else if (type === 'desc') {
            result = `In this video, we dive deep into ${topic}. Learn the best practices, tips, and tricks to improve your workflow.\n\nDon't forget to like and subscribe for more content about ${topic}!`;
        } else if (type === 'tags') {
            result = `${topic.replace(/\s/g, ', ')}, ${topic}, tutorial, 2026, tips, beginner, advanced`;
        }
        ytResult.value = result;
    };

    copyYtBtn.addEventListener('click', () => {
        if (ytResult.value) {
            navigator.clipboard.writeText(ytResult.value);
            copyYtBtn.textContent = 'Copied!';
            setTimeout(() => copyYtBtn.textContent = 'Copy Result', 1500);
        }
    });

    // --- Quick Open Buttons ---
    openChatGPT.addEventListener('click', () => window.open('https://chat.openai.com', '_blank'));
    openGemini.addEventListener('click', () => window.open('https://gemini.google.com', '_blank'));
    openYouTube.addEventListener('click', () => window.open('https://youtube.com', '_blank'));

    // --- Event Listeners Init ---
    addPromptBtn.addEventListener('click', () => promptModal.classList.remove('hidden'));
    cancelModal.addEventListener('click', closeModal);
    savePromptBtn.addEventListener('click', savePrompt);
    genTitleBtn.addEventListener('click', () => generateYT('title'));
    genDescBtn.addEventListener('click', () => generateYT('desc'));
    genTagsBtn.addEventListener('click', () => generateYT('tags'));

    // Initialize
    loadTheme();
    loadPrompts();
});
