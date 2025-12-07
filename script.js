// --- 核心数据存储与管理 (基于 LocalStorage) ---
const STORAGE_KEY = 'minimalistTasksV2';
let currentMonth = new Date(); 

// 获取所有任务数据
function getTasks() {
    const tasks = localStorage.getItem(STORAGE_KEY);
    // 修复：确保 localStorage 存储的是有效的 JSON
    if (tasks && tasks.startsWith('{')) {
        return JSON.parse(tasks);
    }
    // 如果存储格式不正确或为空，则返回空对象
    return {};
}

// 确保使用 JSON.stringify 将对象转换为字符串
function saveTasks(tasks) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

// --- 日期格式化辅助函数 ---
function formatDateKey(date) {
    return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
}

function getRelativeDateLabel(dateKey) {
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);

    const keyDate = new Date(dateKey.replace(/-/g, '/')); 

    const todayKey = formatDateKey(today);
    const yesterdayKey = formatDateKey(yesterday);
    const tomorrowKey = formatDateKey(tomorrow);

    if (dateKey === todayKey) return '今天';
    if (dateKey === tomorrowKey) return '明天';
    if (dateKey === yesterdayKey) return '昨天';

    return `${keyDate.getFullYear()}/${keyDate.getMonth() + 1}/${keyDate.getDate()}`;
}


// --- 日历渲染逻辑 (A. 首页) ---

const calendarGrid = document.getElementById('calendar-grid');
const monthYearDisplay = document.getElementById('current-month-year');
const todayBtn = document.getElementById('today-btn');
const today = new Date();

function renderCalendar() {
    calendarGrid.innerHTML = '';
    
    // 渲染星期几 (保持不变)
    const daysOfWeek = ['日', '一', '二', '三', '四', '五', '六'];
    daysOfWeek.forEach(day => {
        const header = document.createElement('div');
        header.className = 'day-header';
        header.textContent = day;
        calendarGrid.appendChild(header);
    });

    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDay = new Date(year, month, 1).getDay(); 
    const daysInMonth = new Date(year, month + 1, 0).getDate(); 
    
    monthYearDisplay.textContent = `${year}年 ${month + 1}月`;
    
    // 填充空白 (保持不变)
    for (let i = 0; i < firstDay; i++) {
        const emptyCell = document.createElement('div');
        emptyCell.className = 'calendar-cell empty';
        calendarGrid.appendChild(emptyCell);
    }

    const allTasks = getTasks();

    // 填充日期格
    for (let day = 1; day <= daysInMonth; day++) {
        const dateKey = `${year}-${month + 1}-${day}`; 
        const cell = document.createElement('div');
        cell.className = 'calendar-cell';
        cell.dataset.date = dateKey;
        
        const dateNum = document.createElement('span');
        dateNum.className = 'date-num';
        dateNum.textContent = day;
        cell.appendChild(dateNum);

        // 标记：今日定位
        if (formatDateKey(new Date(year, month, day)) === formatDateKey(today)) {
            cell.classList.add('current-day');
        }

        // 任务列表和排序
        let dayTasks = allTasks[dateKey] || [];
        
        if (dayTasks.length > 0) {
            
            // 排序：已完成任务排到列表底部
            dayTasks.sort((a, b) => (a.completed === b.completed) ? 0 : a.completed ? 1 : -1);

            const incompleteTasks = dayTasks.filter(t => !t.completed);
            
            const summaryDiv = document.createElement('div');
            summaryDiv.className = 'task-summary';
            
            if (incompleteTasks.length > 0) {
                // 1. 显示未完成数量
                const countSpan = document.createElement('span');
                countSpan.className = 'incomplete-count';
                countSpan.textContent = `待办 ${incompleteTasks.length} 项`;
                summaryDiv.appendChild(countSpan);
            }
            
            // 2. 显示任务标题预览 (最多 8 条)
            const PREVIEW_LIMIT = 8;
            const tasksToDisplay = dayTasks; 
            const previewCount = Math.min(tasksToDisplay.length, PREVIEW_LIMIT); 

            for(let i = 0; i < previewCount; i++) {
                const task = tasksToDisplay[i];
                
                const itemContainer = document.createElement('div');
                itemContainer.className = 'task-preview-item';

                // 创建状态点
                const dot = document.createElement('span');
                dot.className = 'status-dot ' + (task.completed ? 'dot-completed' : 'dot-incomplete');

                const p = document.createElement('p');
                p.textContent = task.title;
                if (task.completed) {
                     p.style.textDecoration = 'line-through';
                     p.style.color = 'var(--text-secondary)'; 
                }
                
                itemContainer.appendChild(dot);
                itemContainer.appendChild(p);
                summaryDiv.appendChild(itemContainer);
            }
            
            cell.appendChild(summaryDiv);
        }
        
        // 点击打开任务列表 (B. 日历格内容)
        cell.addEventListener('click', () => openTaskModal(dateKey));
        
        calendarGrid.appendChild(cell);
    }
}

// --- 任务模态框逻辑 (B. 日历格内容) ---
const modal = document.getElementById('task-detail-modal');
const closeBtn = modal.querySelector('.close-btn');
const modalTitle = document.getElementById('modal-date-title');
const tasksList = document.getElementById('tasks-list');
const newTaskInput = document.getElementById('new-task-input');
const addTaskBtn = document.getElementById('add-task-btn');
const taskDescriptionInput = document.getElementById('task-description-input');

let activeDate = null; 

function openTaskModal(dateKey) {
    activeDate = dateKey;
    modalTitle.textContent = `${dateKey}`; 
    newTaskInput.value = '';
    taskDescriptionInput.value = '';
    renderTaskList();
    
    // 确保弹窗以 Flex 模式显示，实现居中效果
    modal.style.display = 'flex'; 
    
    newTaskInput.focus();
}

closeBtn.onclick = () => {
    modal.style.display = 'none';
};

window.onclick = (event) => {
    if (event.target === modal) {
        modal.style.display = 'none';
    }
};

function renderTaskList() {
    tasksList.innerHTML = '';
    const allTasks = getTasks();
    const dayTasks = allTasks[activeDate] || [];

    // 排序：已完成排在未完成之后
    dayTasks.sort((a, b) => (a.completed === b.completed) ? 0 : a.completed ? 1 : -1);

    if (dayTasks.length === 0) {
        tasksList.innerHTML = '<p style="color:var(--text-secondary); text-align: center;">当天没有任务。</p>';
    }

    dayTasks.forEach(task => {
        const item = createListItem(task, activeDate);
        tasksList.appendChild(item);
    });
}

// Helper function to create a task list item 
function createListItem(task, dateKey, includeDate = false) {
    const item = document.createElement('div');
    item.className = 'task-item';
    item.dataset.taskId = task.id;
    item.dataset.dateKey = dateKey; 

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = task.completed;
    checkbox.addEventListener('change', () => toggleTaskCompletion(task.id, checkbox.checked, dateKey));

    const titleSpan = document.createElement('span');
    titleSpan.className = `task-title ${task.completed ? 'completed' : ''}`;
    titleSpan.style.flexGrow = 1; 
    titleSpan.innerHTML = task.title; 
    
    if (task.description) {
        titleSpan.innerHTML += `<br><small style="color:var(--text-secondary); font-size: 0.9em;">${task.description}</small>`; 
    }

    item.appendChild(checkbox);
    item.appendChild(titleSpan);
    
    // 删除按钮
    const deleteBtn = document.createElement('button');
    deleteBtn.textContent = '删除';
    deleteBtn.className = 'delete-btn';
    deleteBtn.style.marginLeft = '10px';
    deleteBtn.style.padding = '5px 10px'; 
    deleteBtn.style.fontSize = '0.9em';
    deleteBtn.style.cursor = 'pointer';
    // 确保删除按钮样式由 CSS 控制
    deleteBtn.style.borderRadius = '3px';
    deleteBtn.addEventListener('click', () => deleteTask(task.id, dateKey));
    
    item.appendChild(deleteBtn);
    return item;
}


// B2. Task 操作能力: 新建任务
addTaskBtn.addEventListener('click', () => {
    const title = newTaskInput.value.trim();
    const description = taskDescriptionInput.value.trim();
    
    if (title && activeDate) {
        const allTasks = getTasks();
        if (!allTasks[activeDate]) {
            allTasks[activeDate] = [];
        }
        
        const newTask = {
            id: Date.now(), 
            title: title,
            completed: false, 
            description: description 
        };
        
        allTasks[activeDate].push(newTask);
        saveTasks(allTasks);
        
        newTaskInput.value = '';
        taskDescriptionInput.value = '';
        
        renderTaskList();
        renderCalendar(); 
    }
});

// B2. Task 操作能力: 勾选完成/未完成
function toggleTaskCompletion(taskId, isCompleted, dateKey) {
    const allTasks = getTasks();
    const dayTasks = allTasks[dateKey];
    
    const task = dayTasks.find(t => t.id === taskId);
    if (task) {
        task.completed = isCompleted;
        saveTasks(allTasks);
        
        renderCalendar();
        if (activeDate === dateKey) renderTaskList();
    }
}

// B2. Task 操作能力: 删除任务 (静默删除)
function deleteTask(taskId, dateKey) {
    const allTasks = getTasks();
    
    allTasks[dateKey] = allTasks[dateKey].filter(t => t.id !== taskId);
    
    if (allTasks[dateKey].length === 0) {
        delete allTasks[dateKey];
    }
    
    saveTasks(allTasks);
    
    renderCalendar(); 
    if (activeDate === dateKey) {
        if (Object.keys(allTasks).includes(dateKey)) {
            renderTaskList();
        } else {
            modal.style.display = 'none';
        }
    }
}


// --- 日历导航 ---
document.getElementById('prev-month').addEventListener('click', () => {
    currentMonth.setMonth(currentMonth.getMonth() - 1);
    renderCalendar();
});

document.getElementById('next-month').addEventListener('click', () => {
    currentMonth.setMonth(currentMonth.getMonth() + 1);
    renderCalendar();
});

// A1. 今日定位
document.getElementById('today-btn').addEventListener('click', () => {
    currentMonth = new Date(); 
    renderCalendar();
});


// --- 初始化 ---
renderCalendar();