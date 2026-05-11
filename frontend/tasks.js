let tasks = [];
let nextId = 1;

function loadTasks() {
    const saved = localStorage.getItem('hogwarts_tasks');
    if (saved) {
        tasks = JSON.parse(saved);
        nextId = Math.max(...tasks.map(t => t.id), 0) + 1;
    } else {
        tasks = [
            { id: 1, title: 'Выучить заклинание', desc: 'Accio для призыва предметов', date: '2026-05-20', status: 'todo' },
            { id: 2, title: 'Написать эссе', desc: 'По истории магии', date: '2026-05-21', status: 'inprogress' },
            { id: 3, title: 'Подготовиться к экзамену', desc: 'Повторить трансфигурацию', date: '2026-05-22', status: 'review' },
            { id: 4, title: 'Сдать домашнее задание', desc: 'Профессору Снейпу', date: '2026-05-23', status: 'done' }
        ];
        nextId = 5;
    }
    renderBoard();
}

function saveTasks() {
    localStorage.setItem('hogwarts_tasks', JSON.stringify(tasks));
    updateStats();
}

function updateStats() {
    const total = tasks.length;
    const completed = tasks.filter(t => t.status === 'done').length;
    const inProgress = tasks.filter(t => t.status === 'inprogress').length;
    
    document.getElementById('totalTasks').innerText = total;
    document.getElementById('completedTasks').innerText = completed;
    document.getElementById('inProgressTasks').innerText = inProgress;
    
    const statuses = ['todo', 'inprogress', 'review', 'done'];
    statuses.forEach(status => {
        const count = tasks.filter(t => t.status === status).length;
        const elem = document.getElementById(`count-${status}`);
        if (elem) elem.innerText = count;
    });
}

function renderBoard() {
    const statuses = ['todo', 'inprogress', 'review', 'done'];
    statuses.forEach(status => {
        const container = document.getElementById(`${status}-list`);
        if (!container) return;
        
        const filteredTasks = tasks.filter(t => t.status === status);
        let html = '';
        
        filteredTasks.forEach(task => {
            html += `
                <div class="task-card" draggable="true" data-id="${task.id}"
                     ondragstart="dragStart(event)" ondragend="dragEnd(event)">
                    <button class="delete-task" onclick="deleteTask(${task.id})">X</button>
                    <button class="edit-task" onclick="editTask(${task.id})">E</button>
                    <div class="task-title">${escapeHtml(task.title)}</div>
                    <div class="task-desc">${escapeHtml(task.desc || '')}</div>
                    ${task.date ? `<div class="task-date">${task.date}</div>` : ''}
                </div>
            `;
        });
        
        if (filteredTasks.length === 0) {
            html = '<div style="text-align:center;color:#999;padding:20px;">Нет задач</div>';
        }
        
        container.innerHTML = html;
    });
    
    updateStats();
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function allowDrop(event) {
    event.preventDefault();
}

function dragStart(event) {
    const card = event.target.closest('.task-card');
    if (!card) return;
    event.dataTransfer.setData('text/plain', card.getAttribute('data-id'));
    card.classList.add('dragging');
}

function dragEnd(event) {
    const card = event.target.closest('.task-card');
    if (card) card.classList.remove('dragging');
    document.querySelectorAll('.column').forEach(col => {
        col.classList.remove('drag-over');
    });
}

function dragEnter(event) {
    const column = event.target.closest('.column');
    if (column) column.classList.add('drag-over');
}

function dragLeave(event) {
    const column = event.target.closest('.column');
    if (column) column.classList.remove('drag-over');
}

function drop(event) {
    event.preventDefault();
    const column = event.target.closest('.column');
    if (!column) return;
    
    column.classList.remove('drag-over');
    const newStatus = column.getAttribute('data-status');
    const taskId = parseInt(event.dataTransfer.getData('text/plain'));
    
    if (!taskId) return;
    
    const task = tasks.find(t => t.id === taskId);
    if (task && task.status !== newStatus) {
        task.status = newStatus;
        saveTasks();
        renderBoard();
        showNotification(`Задача "${task.title}" перемещена`);
    }
}

function addTask() {
    const title = document.getElementById('taskTitle').value.trim();
    const desc = document.getElementById('taskDesc').value.trim();
    const date = document.getElementById('taskDate').value;
    
    if (!title) {
        showNotification('Введите название задачи');
        return;
    }
    
    const newTask = {
        id: nextId++,
        title: title,
        desc: desc,
        date: date,
        status: 'todo'
    };
    
    tasks.push(newTask);
    saveTasks();
    renderBoard();
    
    document.getElementById('taskTitle').value = '';
    document.getElementById('taskDesc').value = '';
    document.getElementById('taskDate').value = '';
    
    showNotification(`Задача "${title}" добавлена`);
}

function deleteTask(id) {
    const task = tasks.find(t => t.id === id);
    if (confirm(`Удалить задачу "${task.title}"?`)) {
        tasks = tasks.filter(t => t.id !== id);
        saveTasks();
        renderBoard();
        showNotification('Задача удалена');
    }
}

function editTask(id) {
    const task = tasks.find(t => t.id === id);
    const newTitle = prompt('Новое название:', task.title);
    if (newTitle && newTitle.trim()) {
        task.title = newTitle.trim();
        const newDesc = prompt('Новое описание:', task.desc);
        if (newDesc !== null) task.desc = newDesc;
        const newDate = prompt('Новая дата (ГГГГ-ММ-ДД):', task.date);
        if (newDate !== null) task.date = newDate;
        saveTasks();
        renderBoard();
        showNotification('Задача обновлена');
    }
}

function filterTasks() {
    const search = document.getElementById('searchInput').value.toLowerCase();
    const statusFilter = document.getElementById('statusFilter').value;
    
    const statuses = ['todo', 'inprogress', 'review', 'done'];
    statuses.forEach(status => {
        const container = document.getElementById(`${status}-list`);
        if (!container) return;
        
        let filteredTasks = tasks.filter(t => t.status === status);
        
        if (statusFilter !== 'all' && statusFilter !== status) {
            filteredTasks = [];
        }
        
        if (search) {
            filteredTasks = filteredTasks.filter(t => 
                t.title.toLowerCase().includes(search) || 
                (t.desc && t.desc.toLowerCase().includes(search))
            );
        }
        
        let html = '';
        filteredTasks.forEach(task => {
            html += `
                <div class="task-card" draggable="true" data-id="${task.id}"
                     ondragstart="dragStart(event)" ondragend="dragEnd(event)">
                    <button class="delete-task" onclick="deleteTask(${task.id})">X</button>
                    <button class="edit-task" onclick="editTask(${task.id})">E</button>
                    <div class="task-title">${escapeHtml(task.title)}</div>
                    <div class="task-desc">${escapeHtml(task.desc || '')}</div>
                    ${task.date ? `<div class="task-date">${task.date}</div>` : ''}
                </div>
            `;
        });
        
        if (filteredTasks.length === 0) {
            html = '<div style="text-align:center;color:#999;padding:20px;">Нет задач</div>';
        }
        
        container.innerHTML = html;
    });
}

function clearFilters() {
    document.getElementById('searchInput').value = '';
    document.getElementById('statusFilter').value = 'all';
    renderBoard();
}

function showNotification(message) {
    const notif = document.getElementById('notification');
    notif.innerText = message;
    notif.classList.add('show');
    setTimeout(() => {
        notif.classList.remove('show');
    }, 2000);
}

document.addEventListener('DOMContentLoaded', function() {
    loadTasks();
});