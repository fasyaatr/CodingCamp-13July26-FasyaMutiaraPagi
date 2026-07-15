/**
 * Life Dashboard - Application Script
 * Core logic for theme, clock, focus timer, to-do list, and quick links.
 */

document.addEventListener('DOMContentLoaded', () => {
    // ==========================================================================
    // STATE & CONSTANTS
    // ==========================================================================
    let tasks = JSON.parse(localStorage.getItem('life-dashboard-tasks')) || [];
    let quickLinks = JSON.parse(localStorage.getItem('life-dashboard-links')) || [
        { id: 1, title: 'Google', url: 'https://google.com', iconClass: 'fa-brands fa-google' },
        { id: 2, title: 'GitHub', url: 'https://github.com', iconClass: 'fa-brands fa-github' },
        { id: 3, title: 'YouTube', url: 'https://youtube.com', iconClass: 'fa-brands fa-youtube' },
    ];
    let customName = localStorage.getItem('life-dashboard-name') || 'Guest';
    let currentTheme = localStorage.getItem('life-dashboard-theme') || 'dark';
    
    // Focus Timer State
    let timerMinutes = parseInt(localStorage.getItem('life-dashboard-focus-time')) || 25;
    let timeLeft = timerMinutes * 60;
    let timerInterval = null;
    let isPaused = false;
    let totalDuration = timerMinutes * 60;

    // Task Editing State
    let editingTaskId = null;

    // DOM Elements
    const body = document.body;
    const greetingHello = document.getElementById('greeting-hello');
    const greetingName = document.getElementById('greeting-name');
    const clockDisplay = document.getElementById('clock-display');
    const dateSubtitle = document.getElementById('dashboard-date');
    const themeToggleBtn = document.getElementById('theme-toggle-btn');
    
    // Timer DOM Elements
    const timerTime = document.getElementById('timer-time');
    const timerStartBtn = document.getElementById('timer-start-btn');
    const timerPauseBtn = document.getElementById('timer-pause-btn');
    const timerResetBtn = document.getElementById('timer-reset-btn');
    const timerSettingsBtn = document.getElementById('timer-settings-btn');
    const timerSettingsPanel = document.getElementById('timer-settings-panel');
    const timerMinutesInput = document.getElementById('timer-minutes-input');
    const settingsMinutesVal = document.getElementById('settings-minutes-val');
    const progressRingBar = document.getElementById('progress-ring-bar');

    // To-Do DOM Elements
    const todoForm = document.getElementById('todo-form');
    const todoInput = document.getElementById('todo-input');
    const todoErrorMsg = document.getElementById('todo-error-msg');
    const todoList = document.getElementById('todo-list');
    const todoStatsCompleted = document.getElementById('todo-stats-completed');
    const todoClearCompletedBtn = document.getElementById('todo-clear-completed-btn');
    const todoSortSelect = document.getElementById('todo-sort-select');

    // Quick Links DOM Elements
    const addLinkBtn = document.getElementById('add-link-btn');
    const addLinkForm = document.getElementById('add-link-form');
    const linkTitleInput = document.getElementById('link-title-input');
    const linkUrlInput = document.getElementById('link-url-input');
    const cancelLinkBtn = document.getElementById('cancel-link-btn');
    const quickLinksContainer = document.getElementById('quick-links-container');

    // Edit Modal DOM Elements
    const editTaskModal = document.getElementById('edit-task-modal');
    const editTaskForm = document.getElementById('edit-task-form');
    const editTaskInput = document.getElementById('edit-task-input');
    const closeEditModalBtn = document.getElementById('close-edit-modal-btn');

    // Circular SVG configurations
    const circleRadius = 95;
    const circleCircumference = 2 * Math.PI * circleRadius; // ~596.9
    progressRingBar.style.strokeDasharray = `${circleCircumference} ${circleCircumference}`;
    progressRingBar.style.strokeDashoffset = circleCircumference;

    // ==========================================================================
    // INITIALIZATION
    // ==========================================================================
    function init() {
        // Theme
        applyTheme(currentTheme);

        // Name Greeting
        greetingName.textContent = customName;

        // Load / Save defaults
        localStorage.setItem('life-dashboard-links', JSON.stringify(quickLinks));

        // Set slider and text settings
        timerMinutesInput.value = timerMinutes;
        settingsMinutesVal.textContent = timerMinutes;
        updateTimerDisplay();

        // Start Clock updates
        updateClock();
        setInterval(updateClock, 1000);

        // Render sections
        renderTasks();
        renderQuickLinks();
    }

    // ==========================================================================
    // THEME MANAGEMENT
    // ==========================================================================
    function applyTheme(theme) {
        if (theme === 'light') {
            body.classList.remove('dark-mode');
            body.classList.add('light-mode');
            themeToggleBtn.innerHTML = '<i class="fa-solid fa-moon"></i>';
        } else {
            body.classList.remove('light-mode');
            body.classList.add('dark-mode');
            themeToggleBtn.innerHTML = '<i class="fa-solid fa-sun"></i>';
        }
    }

    themeToggleBtn.addEventListener('click', () => {
        currentTheme = body.classList.contains('dark-mode') ? 'light' : 'dark';
        localStorage.setItem('life-dashboard-theme', currentTheme);
        applyTheme(currentTheme);
    });

    // ==========================================================================
    // CLOCK & GREETING
    // ==========================================================================
    function updateClock() {
        const now = new Date();
        
        // Time Display
        let hours = String(now.getHours()).padStart(2, '0');
        let minutes = String(now.getMinutes()).padStart(2, '0');
        let seconds = String(now.getSeconds()).padStart(2, '0');
        clockDisplay.textContent = `${hours}:${minutes}:${seconds}`;

        // Date Display (e.g. Wednesday, July 15, 2026)
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        dateSubtitle.textContent = now.toLocaleDateString('en-US', options);

        // Greeting text
        const hour = now.getHours();
        if (hour >= 5 && hour < 12) {
            greetingHello.textContent = 'Good morning';
        } else if (hour >= 12 && hour < 17) {
            greetingHello.textContent = 'Good afternoon';
        } else if (hour >= 17 && hour < 22) {
            greetingHello.textContent = 'Good evening';
        } else {
            greetingHello.textContent = 'Good night';
        }
    }

    // Editable username behavior
    greetingName.addEventListener('blur', () => {
        let name = greetingName.textContent.trim();
        if (name === '') {
            name = 'Guest';
        }
        greetingName.textContent = name;
        customName = name;
        localStorage.setItem('life-dashboard-name', name);
    });

    // Prevent enter key from introducing newline, blur instead
    greetingName.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            greetingName.blur();
        }
    });

    // ==========================================================================
    // FOCUS TIMER (POMODORO)
    // ==========================================================================
    function updateTimerDisplay() {
        const minutes = Math.floor(timeLeft / 60);
        const seconds = timeLeft % 60;
        timerTime.textContent = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
        
        // Circular progress offset
        const percentage = timeLeft / totalDuration;
        const offset = circleCircumference * (1 - percentage);
        progressRingBar.style.strokeDashoffset = offset;
    }

    function playAlertSound() {
        try {
            // High fidelity synthesized audio alerts
            const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            
            // Generate simple sweet alarm chirp
            const playChirp = (delay, frequency, duration) => {
                const osc = audioCtx.createOscillator();
                const gain = audioCtx.createGain();
                
                osc.type = 'sine';
                osc.frequency.setValueAtTime(frequency, audioCtx.currentTime + delay);
                
                gain.gain.setValueAtTime(0.3, audioCtx.currentTime + delay);
                // Linear decay
                gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + delay + duration);
                
                osc.connect(gain);
                gain.connect(audioCtx.destination);
                
                osc.start(audioCtx.currentTime + delay);
                osc.stop(audioCtx.currentTime + delay + duration);
            };

            // Double high beep chirp
            playChirp(0, 880, 0.15); // A5 note
            playChirp(0.2, 880, 0.15);
            playChirp(0.4, 1109, 0.3); // C#6 note
        } catch (e) {
            console.error('Audio synthesizer error:', e);
        }
    }

    function timerStep() {
        if (timeLeft > 0) {
            timeLeft--;
            updateTimerDisplay();
        } else {
            // Timer complete
            clearInterval(timerInterval);
            timerInterval = null;
            playAlertSound();
            alert('Focus session completed! Take a break.');
            resetTimer();
        }
    }

    function startTimer() {
        if (timerInterval) return;
        
        if (!isPaused) {
            totalDuration = timerMinutes * 60;
            timeLeft = totalDuration;
        }
        
        isPaused = false;
        timerInterval = setInterval(timerStep, 1000);
        
        timerStartBtn.classList.add('hidden');
        timerPauseBtn.classList.remove('hidden');
        timerSettingsPanel.classList.add('hidden'); // Hide settings during focus session
    }

    function pauseTimer() {
        if (!timerInterval) return;
        clearInterval(timerInterval);
        timerInterval = null;
        isPaused = true;
        
        timerStartBtn.classList.remove('hidden');
        timerStartBtn.innerHTML = '<i class="fa-solid fa-play"></i> Resume';
        timerPauseBtn.classList.add('hidden');
    }

    function resetTimer() {
        clearInterval(timerInterval);
        timerInterval = null;
        isPaused = false;
        timeLeft = timerMinutes * 60;
        totalDuration = timerMinutes * 60;
        updateTimerDisplay();
        
        timerStartBtn.classList.remove('hidden');
        timerStartBtn.innerHTML = '<i class="fa-solid fa-play"></i> Start';
        timerPauseBtn.classList.add('hidden');
    }

    timerStartBtn.addEventListener('click', startTimer);
    timerPauseBtn.addEventListener('click', pauseTimer);
    timerResetBtn.addEventListener('click', resetTimer);

    // Toggle settings panel
    timerSettingsBtn.addEventListener('click', () => {
        timerSettingsPanel.classList.toggle('hidden');
    });

    // Update settings duration
    timerMinutesInput.addEventListener('input', (e) => {
        const val = parseInt(e.target.value);
        settingsMinutesVal.textContent = val;
        timerMinutes = val;
        localStorage.setItem('life-dashboard-focus-time', val);
        
        // Reset timer to dynamic state immediately if it is not currently running
        if (!timerInterval && !isPaused) {
            timeLeft = timerMinutes * 60;
            totalDuration = timerMinutes * 60;
            updateTimerDisplay();
        }
    });

    // ==========================================================================
    // TO-DO LIST (CRUD, SORT & DUPLICATE CHECKS)
    // ==========================================================================
    function saveTasks() {
        localStorage.setItem('life-dashboard-tasks', JSON.stringify(tasks));
        renderTasks();
    }

    todoForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = todoInput.value.trim();
        if (text === '') return;

        // Prevent Duplicate Tasks (Challenge Choice)
        const isDuplicate = tasks.some(task => task.text.toLowerCase() === text.toLowerCase());
        if (isDuplicate) {
            todoErrorMsg.classList.remove('hidden');
            todoInput.classList.add('error-border');
            return;
        }

        // Add task
        todoErrorMsg.classList.add('hidden');
        todoInput.classList.remove('error-border');
        
        const newTask = {
            id: Date.now(),
            text: text,
            completed: false,
            createdAt: new Date().toISOString()
        };

        tasks.push(newTask);
        todoInput.value = '';
        saveTasks();
    });

    // Remove error formatting on typing
    todoInput.addEventListener('input', () => {
        todoErrorMsg.classList.add('hidden');
        todoInput.classList.remove('error-border');
    });

    function toggleTaskStatus(id) {
        tasks = tasks.map(task => {
            if (task.id === id) {
                return { ...task, completed: !task.completed };
            }
            return task;
        });
        saveTasks();
    }

    function deleteTask(id) {
        tasks = tasks.filter(task => task.id !== id);
        saveTasks();
    }

    // Modal Edit functions
    function openEditModal(id, currentText) {
        editingTaskId = id;
        editTaskInput.value = currentText;
        editTaskModal.classList.remove('hidden');
        editTaskInput.focus();
    }

    function closeEditModal() {
        editingTaskId = null;
        editTaskModal.classList.add('hidden');
    }

    editTaskForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = editTaskInput.value.trim();
        if (text === '') return;

        tasks = tasks.map(task => {
            if (task.id === editingTaskId) {
                return { ...task, text: text };
            }
            return task;
        });
        
        closeEditModal();
        saveTasks();
    });

    closeEditModalBtn.addEventListener('click', closeEditModal);
    editTaskModal.addEventListener('click', (e) => {
        if (e.target === editTaskModal) closeEditModal();
    });

    // Clear all completed tasks
    todoClearCompletedBtn.addEventListener('click', () => {
        tasks = tasks.filter(task => !task.completed);
        saveTasks();
    });

    // Task Sorting (Challenge Choice)
    todoSortSelect.addEventListener('change', () => {
        renderTasks();
    });

    function getSortedTasks() {
        const sortBy = todoSortSelect.value;
        const tasksCopy = [...tasks];

        switch (sortBy) {
            case 'date-new':
                return tasksCopy.sort((a, b) => b.id - a.id);
            case 'date-old':
                return tasksCopy.sort((a, b) => a.id - b.id);
            case 'alphabetical':
                return tasksCopy.sort((a, b) => a.text.localeCompare(b.text));
            case 'status':
                // Active (uncompleted) first
                return tasksCopy.sort((a, b) => Number(a.completed) - Number(b.completed));
            default:
                return tasksCopy;
        }
    }

    function renderTasks() {
        todoList.innerHTML = '';
        const sorted = getSortedTasks();

        let completedCount = 0;

        sorted.forEach(task => {
            if (task.completed) completedCount++;

            const li = document.createElement('li');
            li.className = `todo-item ${task.completed ? 'completed' : ''}`;
            li.dataset.id = task.id;

            li.innerHTML = `
                <div class="todo-item-content">
                    <div class="todo-checkbox">
                        <i class="fa-solid fa-check"></i>
                    </div>
                    <span class="todo-text">${escapeHTML(task.text)}</span>
                </div>
                <div class="todo-actions">
                    <button class="icon-btn btn-small todo-btn-edit" aria-label="Edit task">
                        <i class="fa-solid fa-pen"></i>
                    </button>
                    <button class="icon-btn btn-small todo-btn-delete" aria-label="Delete task">
                        <i class="fa-solid fa-trash-can"></i>
                    </button>
                </div>
            `;

            // Checkbox/Text toggle handler
            li.querySelector('.todo-item-content').addEventListener('click', () => {
                toggleTaskStatus(task.id);
            });

            // Edit button handler
            li.querySelector('.todo-btn-edit').addEventListener('click', (e) => {
                e.stopPropagation();
                openEditModal(task.id, task.text);
            });

            // Delete button handler
            li.querySelector('.todo-btn-delete').addEventListener('click', (e) => {
                e.stopPropagation();
                deleteTask(task.id);
            });

            todoList.appendChild(li);
        });

        // Stats update
        const totalCount = tasks.length;
        todoStatsCompleted.textContent = `${completedCount} of ${totalCount} completed`;

        if (completedCount > 0) {
            todoClearCompletedBtn.classList.remove('hidden');
        } else {
            todoClearCompletedBtn.classList.add('hidden');
        }
    }

    // Escape Helper to prevent XSS
    function escapeHTML(str) {
        return str.replace(/[&<>'"]/g, 
            tag => ({
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                "'": '&#39;',
                '"': '&quot;'
            }[tag] || tag)
        );
    }

    // ==========================================================================
    // QUICK LINKS
    // ==========================================================================
    function saveQuickLinks() {
        localStorage.setItem('life-dashboard-links', JSON.stringify(quickLinks));
        renderQuickLinks();
    }

    // Show/Hide Add Link Form
    addLinkBtn.addEventListener('click', () => {
        addLinkForm.classList.toggle('hidden');
        linkTitleInput.focus();
    });

    cancelLinkBtn.addEventListener('click', () => {
        addLinkForm.classList.add('hidden');
        addLinkForm.reset();
    });

    // Form Submit (Add link)
    addLinkForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const title = linkTitleInput.value.trim();
        let url = linkUrlInput.value.trim();

        if (title === '' || url === '') return;

        // Auto-fix URL protocols
        if (!/^https?:\/\//i.test(url)) {
            url = 'https://' + url;
        }

        // Determine icon based on popular sites
        let iconClass = 'fa-solid fa-link'; // Default
        const lowerUrl = url.toLowerCase();
        if (lowerUrl.includes('google.com')) {
            iconClass = 'fa-brands fa-google';
        } else if (lowerUrl.includes('github.com')) {
            iconClass = 'fa-brands fa-github';
        } else if (lowerUrl.includes('youtube.com')) {
            iconClass = 'fa-brands fa-youtube';
        } else if (lowerUrl.includes('facebook.com')) {
            iconClass = 'fa-brands fa-facebook';
        } else if (lowerUrl.includes('twitter.com') || lowerUrl.includes('x.com')) {
            iconClass = 'fa-brands fa-twitter';
        } else if (lowerUrl.includes('instagram.com')) {
            iconClass = 'fa-brands fa-instagram';
        } else if (lowerUrl.includes('linkedin.com')) {
            iconClass = 'fa-brands fa-linkedin';
        } else if (lowerUrl.includes('reddit.com')) {
            iconClass = 'fa-brands fa-reddit';
        }

        const newLink = {
            id: Date.now(),
            title: title,
            url: url,
            iconClass: iconClass
        };

        quickLinks.push(newLink);
        addLinkForm.classList.add('hidden');
        addLinkForm.reset();
        saveQuickLinks();
    });

    function deleteQuickLink(id) {
        quickLinks = quickLinks.filter(link => link.id !== id);
        saveQuickLinks();
    }

    function renderQuickLinks() {
        quickLinksContainer.innerHTML = '';

        quickLinks.forEach(link => {
            const wrapper = document.createElement('div');
            wrapper.className = 'quick-link-wrapper';

            wrapper.innerHTML = `
                <a href="${escapeHTML(link.url)}" target="_blank" rel="noopener noreferrer" class="quick-link-card">
                    <i class="${link.iconClass} quick-link-icon"></i>
                    <span class="quick-link-title">${escapeHTML(link.title)}</span>
                </a>
                <button class="delete-link-btn" aria-label="Delete link" title="Remove Link">
                    <i class="fa-solid fa-circle-xmark"></i>
                </button>
            `;

            wrapper.querySelector('.delete-link-btn').addEventListener('click', (e) => {
                e.preventDefault();
                deleteQuickLink(link.id);
            });

            quickLinksContainer.appendChild(wrapper);
        });
    }

    // ==========================================================================
    // BOOTSTRAP
    // ==========================================================================
    init();
});
