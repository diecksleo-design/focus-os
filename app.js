let state = JSON.parse(localStorage.getItem('focusOS_data')) || {
    tasks: [
        { id: 1, text: 'Website auf GitHub hochladen', priority: 'high', status: 'done' },
        { id: 2, text: 'FocusOS ausprobieren', priority: 'medium', status: 'progress' }
    ],
    notes: '',
    focusMinutes: 0,
    theme: 'dark'
};

function saveState() {
    localStorage.setItem('focusOS_data', JSON.stringify(state));
    updateStats();
}

// Theme & Datum
const htmlEl = document.documentElement;
if (state.theme === 'light') htmlEl.classList.remove('dark');

document.getElementById('themeToggle').addEventListener('click', () => {
    htmlEl.classList.toggle('dark');
    state.theme = htmlEl.classList.contains('dark') ? 'dark' : 'light';
    saveState();
});

document.getElementById('currentDate').textContent = new Date().toLocaleDateString('de-DE', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
});

// Tabs wechseln
function switchTab(tabName) {
    document.querySelectorAll('.tab-content').forEach(el => el.classList.add('hidden'));
    document.getElementById(`tab-${tabName}`).classList.remove('hidden');
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.toggle('active-nav', btn.dataset.tab === tabName);
        btn.classList.toggle('default-nav', btn.dataset.tab !== tabName);
    });
}

// Kanban Board
document.getElementById('taskForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('taskInput');
    if (!input.value.trim()) return;
    state.tasks.unshift({
        id: Date.now(),
        text: input.value.trim(),
        priority: document.getElementById('taskPriority').value,
        status: 'todo'
    });
    input.value = '';
    saveState();
    renderTasks();
});

function deleteTask(id) {
    state.tasks = state.tasks.filter(t => t.id !== id);
    saveState();
    renderTasks();
}

function moveTask(id, status) {
    const task = state.tasks.find(t => t.id === id);
    if (task) { task.status = status; saveState(); renderTasks(); }
}

let draggedId = null;
function dragTask(e, id) { draggedId = id; e.target.classList.add('dragging'); }
function endDrag(e) { e.target.classList.remove('dragging'); }
function allowDrop(e) { e.preventDefault(); }
function dropTask(e, status) { e.preventDefault(); if (draggedId) { moveTask(draggedId, status); draggedId = null; } }

function renderTasks() {
    const cols = {
        todo: document.getElementById('col-todo'),
        progress: document.getElementById('col-progress'),
        done: document.getElementById('col-done')
    };
    Object.values(cols).forEach(c => c.innerHTML = '');
    const labels = { high: 'Hoch', medium: 'Mittel', low: 'Niedrig' };

    state.tasks.forEach(task => {
        const card = document.createElement('div');
        card.draggable = true;
        card.ondragstart = (e) => dragTask(e, task.id);
        card.ondragend = endDrag;
        card.className = 'bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm cursor-grab';
        card.innerHTML = `
            <div class="flex justify-between text-xs text-slate-400 mb-1">
                <span>${labels[task.priority]}</span>
                <button onclick="deleteTask(${task.id})" class="hover:text-rose-500">✕</button>
            </div>
            <p class="text-sm font-medium mb-3 ${task.status === 'done' ? 'line-through text-slate-400' : ''}">${task.text}</p>
            <div class="flex gap-1.5 text-[11px]">
                ${task.status !== 'todo' ? `<button onclick="moveTask(${task.id}, 'todo')" class="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800">To-Do</button>` : ''}
                ${task.status !== 'progress' ? `<button onclick="moveTask(${task.id}, 'progress')" class="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800">In Arbeit</button>` : ''}
                ${task.status !== 'done' ? `<button onclick="moveTask(${task.id}, 'done')" class="px-2 py-1 rounded bg-emerald-500/15 text-emerald-500">✓ Fertig</button>` : ''}
            </div>`;
        cols[task.status].appendChild(card);
    });

    document.getElementById('count-todo').textContent = state.tasks.filter(t => t.status === 'todo').length;
    document.getElementById('count-progress').textContent = state.tasks.filter(t => t.status === 'progress').length;
    document.getElementById('count-done').textContent = state.tasks.filter(t => t.status === 'done').length;
}

// Timer
let timerInterval = null, modeMins = 25, secondsLeft = 25 * 60, running = false;

function setTimerMode(mins, label) {
    if (running) toggleTimer();
    modeMins = mins; secondsLeft = mins * 60;
    document.getElementById('timerLabel').textContent = `${label}-Session`;
    updateTimerDisplay();
}

function updateTimerDisplay() {
    const m = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
    const s = String(secondsLeft % 60).padStart(2, '0');
    document.getElementById('timerDisplay').textContent = `${m}:${s}`;
}

function toggleTimer() {
    const btn = document.getElementById('timerStartBtn');
    if (running) {
        clearInterval(timerInterval); running = false; btn.textContent = 'Fortsetzen';
    } else {
        running = true; btn.textContent = 'Pause';
        timerInterval = setInterval(() => {
            if (secondsLeft > 0) { secondsLeft--; updateTimerDisplay(); }
            else {
                clearInterval(timerInterval); running = false; btn.textContent = 'Starten';
                if (modeMins === 25) { state.focusMinutes += 25; saveState(); }
                alert('Zeit abgelaufen!');
            }
        }, 1000);
    }
}

function resetTimer() {
    if (running) toggleTimer();
    secondsLeft = modeMins * 60; updateTimerDisplay();
    document.getElementById('timerStartBtn').textContent = 'Starten';
}

// Notizen
const notesArea = document.getElementById('notesArea');
notesArea.value = state.notes;
notesArea.addEventListener('input', () => {
    state.notes = notesArea.value; saveState();
    const words = notesArea.value.trim() ? notesArea.value.trim().split(/\s+/).length : 0;
    document.getElementById('wordCount').textContent = `${words} Wörter`;
});

function downloadNotes() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([notesArea.value], { type: 'text/plain' }));
    a.download = 'notizen.txt'; a.click();
}

// Stats & Backup
function updateStats() {
    document.getElementById('statOpen').textContent = state.tasks.filter(t => t.status !== 'done').length;
    document.getElementById('statDone').textContent = state.tasks.filter(t => t.status === 'done').length;
    document.getElementById('sidebarFocusMins').textContent = state.focusMinutes;
}

function exportData() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }));
    a.download = 'focusos-backup.json'; a.click();
}

renderTasks();
updateStats();
lucide.createIcons();
