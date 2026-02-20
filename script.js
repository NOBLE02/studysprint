// StudySprint - Smart Academic Workload Planner
// Core scheduling and data management

class StudySprint {
  constructor() {
    this.currentUser = null;
    this.courses = [];
    this.tasks = [];
    this.schedule = [];
    this.currentPage = 'dashboard';
    this.currentWeekOffset = 0;
    this.currentCourseId = null;
    
    this.init();
  }

  init() {
    this.loadData();
    this.checkAuth();
    this.setupEventListeners();
  }

  // ==================== AUTHENTICATION ====================
  
  checkAuth() {
    const loginPage = document.getElementById('login-page');
    const mainApp = document.getElementById('main-app');
    
    if (this.currentUser) {
      loginPage.classList.add('hidden');
      mainApp.classList.remove('hidden');
      document.getElementById('user-name').textContent = this.currentUser.name;
      this.navigateTo('dashboard');
    } else {
      loginPage.classList.remove('hidden');
      mainApp.classList.add('hidden');
    }
  }

  login(name, studentId) {
    this.currentUser = {
      name,
      studentId,
      createdAt: new Date().toISOString()
    };
    this.saveData();
    this.checkAuth();
  }

  logout() {
    if (confirm('Are you sure you want to logout? Your data will be saved.')) {
      this.currentUser = null;
      this.saveData();
      this.checkAuth();
    }
  }

  // ==================== DATA PERSISTENCE ====================
  
  loadData() {
    const data = localStorage.getItem('studySprint');
    if (data) {
      const parsed = JSON.parse(data);
      this.currentUser = parsed.currentUser || null;
      this.courses = parsed.courses || [];
      this.tasks = parsed.tasks || [];
      this.schedule = parsed.schedule || [];
    }
  }

  saveData() {
    localStorage.setItem('studySprint', JSON.stringify({
      currentUser: this.currentUser,
      courses: this.courses,
      tasks: this.tasks,
      schedule: this.schedule
    }));
  }

  // ==================== NAVIGATION ====================
  
  navigateTo(pageName) {
    this.currentPage = pageName;
    
    // Hide all pages
    document.querySelectorAll('.page').forEach(page => {
      page.classList.add('hidden');
    });
    
    // Show selected page
    const page = document.getElementById(`${pageName}-page`);
    if (page) {
      page.classList.remove('hidden');
    }
    
    // Update nav buttons
    document.querySelectorAll('.nav-btn').forEach(btn => {
      if (btn.dataset.page === pageName) {
        btn.classList.add('bg-blue-50', 'text-blue-600');
        btn.classList.remove('text-gray-600');
      } else {
        btn.classList.remove('bg-blue-50', 'text-blue-600');
        btn.classList.add('text-gray-600');
      }
    });
    
    // Render page content
    this.renderPage(pageName);
  }

  renderPage(pageName) {
    switch (pageName) {
      case 'dashboard':
        this.renderDashboard();
        break;
      case 'today':
        this.renderToday();
        break;
      case 'courses':
        this.renderCourses();
        break;
      case 'planner':
        this.renderPlanner();
        break;
      case 'analytics':
        this.renderAnalytics();
        break;
    }
  }

  // ==================== COURSES ====================
  
  addCourse(courseData) {
    const course = {
      id: Date.now().toString(),
      ...courseData,
      createdAt: new Date().toISOString()
    };
    this.courses.push(course);
    this.saveData();
    this.recalculateSchedule();
    return course;
  }

  updateCourse(id, courseData) {
    const index = this.courses.findIndex(c => c.id === id);
    if (index !== -1) {
      this.courses[index] = { ...this.courses[index], ...courseData };
      this.saveData();
      this.recalculateSchedule();
    }
  }

  deleteCourse(id) {
    if (confirm('Delete this course and all its tasks? This cannot be undone.')) {
      this.courses = this.courses.filter(c => c.id !== id);
      this.tasks = this.tasks.filter(t => t.courseId !== id);
      this.saveData();
      this.recalculateSchedule();
      this.closeModal('course-detail-modal');
      this.navigateTo('courses');
    }
  }

  getCourse(id) {
    return this.courses.find(c => c.id === id);
  }

  // ==================== TASKS ====================
  
  addTask(taskData) {
    const task = {
      id: Date.now().toString(),
      ...taskData,
      completed: false,
      completedHours: 0,
      createdAt: new Date().toISOString()
    };
    this.tasks.push(task);
    this.saveData();
    this.recalculateSchedule();
    return task;
  }

  updateTask(id, taskData) {
    const index = this.tasks.findIndex(t => t.id === id);
    if (index !== -1) {
      this.tasks[index] = { ...this.tasks[index], ...taskData };
      this.saveData();
      this.recalculateSchedule();
    }
  }

  deleteTask(id) {
    if (confirm('Delete this task?')) {
      this.tasks = this.tasks.filter(t => t.id !== id);
      this.saveData();
      this.recalculateSchedule();
      this.renderPage(this.currentPage);
    }
  }

  completeTaskSession(taskId, hours) {
    const task = this.tasks.find(t => t.id === taskId);
    if (task) {
      task.completedHours += hours;
      if (task.completedHours >= task.effort) {
        task.completed = true;
        task.completedAt = new Date().toISOString();
      }
      this.saveData();
      this.recalculateSchedule();
    }
  }

  getTasksForCourse(courseId) {
    return this.tasks.filter(t => t.courseId === courseId);
  }

  getPendingTasks() {
    return this.tasks.filter(t => !t.completed);
  }

  getOverdueTasks() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return this.tasks.filter(t => {
      if (t.completed) return false;
      const deadline = new Date(t.deadline);
      return deadline < today;
    });
  }

  // ==================== SCHEDULING ENGINE ====================
  
  recalculateSchedule() {
    this.schedule = [];
    const pendingTasks = this.getPendingTasks();
    
    if (pendingTasks.length === 0) return;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Sort tasks by priority and deadline
    const sortedTasks = pendingTasks.sort((a, b) => {
      const priorityWeight = { high: 3, medium: 2, low: 1 };
      const aPriority = priorityWeight[a.priority] || 2;
      const bPriority = priorityWeight[b.priority] || 2;
      
      if (aPriority !== bPriority) {
        return bPriority - aPriority;
      }
      
      return new Date(a.deadline) - new Date(b.deadline);
    });

    // Distribute tasks across days
    sortedTasks.forEach(task => {
      const course = this.getCourse(task.courseId);
      if (!course) return;

      const remainingHours = task.effort - task.completedHours;
      if (remainingHours <= 0) return;

      const deadline = new Date(task.deadline);
      const daysUntilDeadline = Math.ceil((deadline - today) / (1000 * 60 * 60 * 24));
      
      if (daysUntilDeadline <= 0) {
        // Overdue - schedule for today
        this.addToSchedule(today, task, remainingHours, course);
      } else {
        // Distribute across available days
        const dailyHours = Math.min(
          remainingHours / daysUntilDeadline,
          course.weeklyHours / 7,
          2 // Max 2 hours per session
        );
        
        const sessionsNeeded = Math.ceil(remainingHours / dailyHours);
        const daysToSpread = Math.min(sessionsNeeded, daysUntilDeadline);
        
        for (let i = 0; i < daysToSpread; i++) {
          const sessionDate = new Date(today);
          sessionDate.setDate(today.getDate() + i);
          
          const hoursThisSession = Math.min(
            dailyHours,
            remainingHours - (i * dailyHours)
          );
          
          if (hoursThisSession > 0) {
            this.addToSchedule(sessionDate, task, hoursThisSession, course);
          }
        }
      }
    });

    this.saveData();
  }

  addToSchedule(date, task, hours, course) {
    const dateStr = this.formatDate(date);
    
    this.schedule.push({
      id: `${task.id}-${dateStr}`,
      taskId: task.id,
      taskName: task.name,
      taskType: task.type,
      courseId: course.id,
      courseName: course.name,
      courseColor: course.color,
      date: dateStr,
      hours: Math.round(hours * 10) / 10,
      completed: false
    });
  }

  getScheduleForDate(date) {
    const dateStr = this.formatDate(date);
    return this.schedule.filter(s => s.date === dateStr);
  }

  completeScheduleSession(sessionId) {
    const session = this.schedule.find(s => s.id === sessionId);
    if (session) {
      session.completed = true;
      this.completeTaskSession(session.taskId, session.hours);
      this.saveData();
    }
  }

  // ==================== RENDERING ====================
  
  renderDashboard() {
    // Update date
    document.getElementById('dashboard-date').textContent = this.formatLongDate(new Date());

    // Stats
    document.getElementById('stat-courses').textContent = this.courses.length;
    document.getElementById('stat-tasks').textContent = this.getPendingTasks().length;
    
    const todaySessions = this.getScheduleForDate(new Date());
    const todayHours = todaySessions.reduce((sum, s) => sum + s.hours, 0);
    document.getElementById('stat-today').textContent = `${Math.round(todayHours * 10) / 10}h`;
    
    document.getElementById('stat-overdue').textContent = this.getOverdueTasks().length;

    // Upcoming deadlines
    const upcomingContainer = document.getElementById('upcoming-deadlines');
    const upcoming = this.getPendingTasks()
      .sort((a, b) => new Date(a.deadline) - new Date(b.deadline))
      .slice(0, 5);

    if (upcoming.length === 0) {
      upcomingContainer.innerHTML = '<p class="text-gray-500 text-center py-4">No upcoming deadlines</p>';
    } else {
      upcomingContainer.innerHTML = upcoming.map(task => {
        const course = this.getCourse(task.courseId);
        const daysUntil = this.getDaysUntilDeadline(task.deadline);
        const isOverdue = daysUntil < 0;
        
        return `
          <div class="flex items-center justify-between py-3 border-b border-gray-100 last:border-0">
            <div class="flex-1">
              <div class="font-medium text-gray-900">${this.escapeHtml(task.name)}</div>
              <div class="text-sm text-gray-600 mt-1">
                <span class="inline-block px-2 py-0.5 bg-${course?.color || 'blue'}-100 text-${course?.color || 'blue'}-700 rounded text-xs font-medium mr-2">
                  ${this.escapeHtml(course?.name || 'Unknown')}
                </span>
                <span class="text-xs">${this.escapeHtml(task.type)}</span>
              </div>
            </div>
            <div class="text-right ml-4">
              <div class="${isOverdue ? 'text-red-600 font-semibold' : 'text-gray-900 font-medium'}">
                ${this.formatDeadline(task.deadline)}
              </div>
              <div class="text-xs text-gray-500 mt-1">${task.effort - task.completedHours}h left</div>
            </div>
          </div>
        `;
      }).join('');
    }

    // Recent courses
    const coursesContainer = document.getElementById('recent-courses');
    if (this.courses.length === 0) {
      coursesContainer.innerHTML = `
        <div class="text-center py-8">
          <p class="text-gray-500 mb-4">No courses yet</p>
          <button data-page="courses" class="bg-blue-600 text-white px-4 py-2 rounded-xl font-medium hover:bg-blue-700 transition">
            Add Your First Course
          </button>
        </div>
      `;
    } else {
      coursesContainer.innerHTML = this.courses.slice(0, 3).map(course => {
        const tasks = this.getTasksForCourse(course.id);
        const pendingTasks = tasks.filter(t => !t.completed);
        
        return `
          <div class="flex items-center justify-between p-4 bg-gray-50 rounded-xl mb-2 cursor-pointer hover:bg-gray-100 transition" onclick="app.openCourseDetail('${course.id}')">
            <div class="flex items-center space-x-3">
              <div class="w-10 h-10 bg-${course.color}-600 rounded-lg"></div>
              <div>
                <div class="font-medium text-gray-900">${this.escapeHtml(course.name)}</div>
                <div class="text-sm text-gray-600">${pendingTasks.length} active tasks</div>
              </div>
            </div>
            <svg class="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
            </svg>
          </div>
        `;
      }).join('');
    }
  }

  renderToday() {
    const today = new Date();
    document.getElementById('today-date').textContent = this.formatLongDate(today);

    const sessions = this.getScheduleForDate(today);
    const completedSessions = sessions.filter(s => s.completed);
    const totalHours = sessions.reduce((sum, s) => sum + s.hours, 0);
    const completedHours = completedSessions.reduce((sum, s) => sum + s.hours, 0);
    const progress = sessions.length > 0 ? (completedSessions.length / sessions.length) * 100 : 0;

    // Update summary
    const hours = Math.floor(totalHours);
    const minutes = Math.round((totalHours - hours) * 60);
    document.getElementById('today-total-time').textContent = `${hours}h ${minutes}m`;
    document.getElementById('today-session-count').textContent = sessions.length;
    document.getElementById('today-progress-text').textContent = `${Math.round(progress)}%`;
    document.getElementById('today-progress-bar').style.width = `${progress}%`;

    // Render sessions
    const container = document.getElementById('today-sessions');
    
    if (sessions.length === 0) {
      container.innerHTML = `
        <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center">
          <svg class="w-16 h-16 mx-auto text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <h3 class="text-lg font-semibold text-gray-900 mb-2">No study sessions today</h3>
          <p class="text-gray-600 mb-4">You're all caught up! Add some tasks to get started.</p>
          <button data-page="courses" class="bg-blue-600 text-white px-4 py-2 rounded-xl font-medium hover:bg-blue-700 transition">
            Add Tasks
          </button>
        </div>
      `;
    } else {
      container.innerHTML = sessions.map((session, index) => {
        const task = this.tasks.find(t => t.id === session.taskId);
        const isOverdue = task && new Date(task.deadline) < today;
        
        return `
          <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-4 ${session.completed ? 'opacity-60' : ''}">
            <div class="flex items-start justify-between mb-3">
              <div class="flex-1">
                <div class="flex items-center space-x-2 mb-2">
                  <div class="w-3 h-3 bg-${session.courseColor}-600 rounded-full"></div>
                  <span class="text-sm font-medium text-gray-600">${this.escapeHtml(session.courseName)}</span>
                  ${isOverdue ? '<span class="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-medium">OVERDUE</span>' : ''}
                </div>
                <h3 class="text-lg font-semibold text-gray-900 mb-1 ${session.completed ? 'line-through' : ''}">${this.escapeHtml(session.taskName)}</h3>
                <div class="flex items-center space-x-4 text-sm text-gray-600">
                  <span class="flex items-center">
                    <svg class="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    ${session.hours}h
                  </span>
                  <span class="capitalize">${this.escapeHtml(session.taskType)}</span>
                </div>
              </div>
              <button 
                onclick="app.toggleSessionComplete('${session.id}')"
                class="ml-4 ${session.completed ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'} p-2 rounded-lg transition"
              >
                <svg class="w-5 h-5" fill="${session.completed ? 'currentColor' : 'none'}" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
                </svg>
              </button>
            </div>
            ${task ? `
              <div class="text-xs text-gray-500 flex items-center">
                <svg class="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                Due ${this.formatDeadline(task.deadline)} • ${task.completedHours}/${task.effort}h completed
              </div>
            ` : ''}
          </div>
        `;
      }).join('');
    }
  }

  renderCourses() {
    const container = document.getElementById('courses-list');
    
    if (this.courses.length === 0) {
      container.innerHTML = `
        <div class="col-span-full bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center">
          <svg class="w-16 h-16 mx-auto text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
          </svg>
          <h3 class="text-lg font-semibold text-gray-900 mb-2">No courses yet</h3>
          <p class="text-gray-600 mb-4">Create your first course to start planning your study schedule</p>
        </div>
      `;
      return;
    }

    container.innerHTML = this.courses.map(course => {
      const tasks = this.getTasksForCourse(course.id);
      const pendingTasks = tasks.filter(t => !t.completed);
      const completedTasks = tasks.filter(t => t.completed);
      const totalHours = tasks.reduce((sum, t) => sum + t.effort, 0);
      const completedHours = tasks.reduce((sum, t) => sum + t.completedHours, 0);
      const progress = totalHours > 0 ? (completedHours / totalHours) * 100 : 0;

      return `
        <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition cursor-pointer" onclick="app.openCourseDetail('${course.id}')">
          <div class="flex items-start justify-between mb-4">
            <div class="flex items-center space-x-3">
              <div class="w-12 h-12 bg-${course.color}-600 rounded-xl"></div>
              <div>
                <h3 class="text-lg font-semibold text-gray-900">${this.escapeHtml(course.name)}</h3>
                <p class="text-sm text-gray-600">${this.escapeHtml(course.lecturer || 'No lecturer')}</p>
              </div>
            </div>
            <span class="px-3 py-1 bg-gray-100 text-gray-700 text-sm rounded-full capitalize">${course.difficulty}</span>
          </div>
          
          <div class="grid grid-cols-3 gap-4 mb-4">
            <div class="text-center p-3 bg-gray-50 rounded-lg">
              <div class="text-xs text-gray-600 mb-1">Active Tasks</div>
              <div class="text-lg font-semibold text-blue-600">${pendingTasks.length}</div>
            </div>
            <div class="text-center p-3 bg-gray-50 rounded-lg">
              <div class="text-xs text-gray-600 mb-1">Completed</div>
              <div class="text-lg font-semibold text-green-600">${completedTasks.length}</div>
            </div>
            <div class="text-center p-3 bg-gray-50 rounded-lg">
              <div class="text-xs text-gray-600 mb-1">Weekly Hours</div>
              <div class="text-lg font-semibold text-gray-900">${course.weeklyHours}h</div>
            </div>
          </div>

          ${totalHours > 0 ? `
            <div>
              <div class="flex justify-between text-sm mb-2">
                <span class="text-gray-600">Progress</span>
                <span class="font-medium text-gray-900">${Math.round(progress)}%</span>
              </div>
              <div class="w-full bg-gray-200 rounded-full h-2">
                <div class="bg-${course.color}-600 h-2 rounded-full transition-all" style="width: ${progress}%"></div>
              </div>
            </div>
          ` : ''}
        </div>
      `;
    }).join('');
  }

  renderPlanner() {
    const weekStart = this.getWeekStart(this.currentWeekOffset);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6);

    document.getElementById('planner-week-range').textContent = 
      `${this.formatShortDate(weekStart)} - ${this.formatShortDate(weekEnd)}`;

    const container = document.getElementById('planner-calendar');
    const days = [];
    
    for (let i = 0; i < 7; i++) {
      const date = new Date(weekStart);
      date.setDate(weekStart.getDate() + i);
      days.push(date);
    }

    container.innerHTML = days.map(date => {
      const sessions = this.getScheduleForDate(date);
      const isToday = this.formatDate(date) === this.formatDate(new Date());
      const totalHours = sessions.reduce((sum, s) => sum + s.hours, 0);
      const completedSessions = sessions.filter(s => s.completed).length;

      return `
        <div class="bg-white rounded-xl shadow-sm border ${isToday ? 'border-blue-500 ring-2 ring-blue-200' : 'border-gray-100'} p-4">
          <div class="flex items-center justify-between mb-3">
            <div>
              <div class="text-sm font-medium text-gray-600">${this.getDayName(date)}</div>
              <div class="text-lg font-semibold ${isToday ? 'text-blue-600' : 'text-gray-900'}">${this.formatShortDate(date)}</div>
            </div>
            ${totalHours > 0 ? `
              <div class="text-right">
                <div class="text-sm text-gray-600">${totalHours}h</div>
                ${sessions.length > 0 ? `<div class="text-xs text-gray-500">${completedSessions}/${sessions.length}</div>` : ''}
              </div>
            ` : ''}
          </div>

          ${sessions.length === 0 ? `
            <div class="text-center py-6 text-gray-400 text-sm">No sessions</div>
          ` : `
            <div class="space-y-2">
              ${sessions.map(session => `
                <div class="p-3 bg-${session.courseColor}-50 border border-${session.courseColor}-200 rounded-lg ${session.completed ? 'opacity-60' : ''}">
                  <div class="flex items-center justify-between mb-1">
                    <div class="text-sm font-medium text-gray-900 ${session.completed ? 'line-through' : ''}">${this.escapeHtml(session.taskName)}</div>
                    ${session.completed ? `
                      <svg class="w-4 h-4 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                        <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd" />
                      </svg>
                    ` : ''}
                  </div>
                  <div class="flex items-center justify-between text-xs">
                    <span class="text-${session.courseColor}-700 font-medium">${this.escapeHtml(session.courseName)}</span>
                    <span class="text-gray-600">${session.hours}h</span>
                  </div>
                </div>
              `).join('')}
            </div>
          `}
        </div>
      `;
    }).join('');
  }

  renderAnalytics() {
    const completedTasks = this.tasks.filter(t => t.completed);
    const totalTasks = this.tasks.length;
    const totalHours = this.tasks.reduce((sum, t) => sum + t.completedHours, 0);
    const completionRate = totalTasks > 0 ? (completedTasks.length / totalTasks) * 100 : 0;

    // Calculate average daily study (last 7 days)
    const today = new Date();
    let last7DaysHours = 0;
    for (let i = 0; i < 7; i++) {
      const date = new Date(today);
      date.setDate(today.getDate() - i);
      const sessions = this.getScheduleForDate(date).filter(s => s.completed);
      last7DaysHours += sessions.reduce((sum, s) => sum + s.hours, 0);
    }
    const avgDaily = last7DaysHours / 7;

    document.getElementById('analytics-total-hours').textContent = Math.round(totalHours * 10) / 10;
    document.getElementById('analytics-completed').textContent = completedTasks.length;
    document.getElementById('analytics-completion-rate').textContent = `${Math.round(completionRate)}%`;
    document.getElementById('analytics-avg-daily').textContent = `${Math.round(avgDaily * 10) / 10}h`;

    // Course breakdown
    const courseBreakdown = document.getElementById('analytics-course-breakdown');
    if (this.courses.length === 0) {
      courseBreakdown.innerHTML = '<p class="text-gray-500 text-center py-4">No courses yet</p>';
    } else {
      const courseStats = this.courses.map(course => {
        const tasks = this.getTasksForCourse(course.id);
        const hours = tasks.reduce((sum, t) => sum + t.completedHours, 0);
        return { course, hours };
      }).sort((a, b) => b.hours - a.hours);

      const maxHours = Math.max(...courseStats.map(s => s.hours), 1);

      courseBreakdown.innerHTML = courseStats.map(({ course, hours }) => {
        const percentage = (hours / maxHours) * 100;
        return `
          <div class="mb-4">
            <div class="flex justify-between text-sm mb-2">
              <span class="font-medium text-gray-900">${this.escapeHtml(course.name)}</span>
              <span class="text-gray-600">${Math.round(hours * 10) / 10}h</span>
            </div>
            <div class="w-full bg-gray-200 rounded-full h-3">
              <div class="bg-${course.color}-600 h-3 rounded-full transition-all" style="width: ${percentage}%"></div>
            </div>
          </div>
        `;
      }).join('');
    }

    // Task type breakdown
    const taskBreakdown = document.getElementById('analytics-task-breakdown');
    const taskTypes = ['assignment', 'reading', 'exam', 'project'];
    const typeStats = taskTypes.map(type => {
      const tasks = this.tasks.filter(t => t.type === type);
      const completed = tasks.filter(t => t.completed).length;
      const total = tasks.length;
      return { type, completed, total };
    }).filter(s => s.total > 0);

    if (typeStats.length === 0) {
      taskBreakdown.innerHTML = '<p class="text-gray-500 text-center py-4">No tasks yet</p>';
    } else {
      taskBreakdown.innerHTML = typeStats.map(stat => {
        const percentage = stat.total > 0 ? (stat.completed / stat.total) * 100 : 0;
        return `
          <div class="mb-4">
            <div class="flex justify-between text-sm mb-2">
              <span class="font-medium text-gray-900 capitalize">${stat.type}</span>
              <span class="text-gray-600">${stat.completed}/${stat.total} completed</span>
            </div>
            <div class="w-full bg-gray-200 rounded-full h-3">
              <div class="bg-green-600 h-3 rounded-full transition-all" style="width: ${percentage}%"></div>
            </div>
          </div>
        `;
      }).join('');
    }
  }

  // ==================== MODALS ====================
  
  openModal(modalId) {
    document.getElementById(modalId).classList.remove('hidden');
  }

  closeModal(modalId) {
    document.getElementById(modalId).classList.add('hidden');
  }

  openCourseModal(courseId = null) {
    if (courseId) {
      const course = this.getCourse(courseId);
      if (course) {
        document.getElementById('course-modal-title').textContent = 'Edit Course';
        document.getElementById('course-id').value = course.id;
        document.getElementById('course-name').value = course.name;
        document.getElementById('course-lecturer').value = course.lecturer || '';
        document.getElementById('course-difficulty').value = course.difficulty;
        document.getElementById('course-hours').value = course.weeklyHours;
        document.getElementById('course-color').value = course.color;
        
        // Update color selection
        document.querySelectorAll('.course-color-btn').forEach(btn => {
          btn.classList.remove('ring-2', 'ring-gray-800');
          if (btn.dataset.color === course.color) {
            btn.classList.add('ring-2', 'ring-gray-800');
          }
        });
      }
    } else {
      document.getElementById('course-modal-title').textContent = 'Add Course';
      document.getElementById('course-form').reset();
      document.getElementById('course-id').value = '';
      document.getElementById('course-color').value = 'blue';
      
      document.querySelectorAll('.course-color-btn').forEach(btn => {
        btn.classList.remove('ring-2', 'ring-gray-800');
        if (btn.dataset.color === 'blue') {
          btn.classList.add('ring-2', 'ring-gray-800');
        }
      });
    }
    
    this.openModal('course-modal');
  }

  openTaskModal(courseId = null, taskId = null) {
    if (taskId) {
      const task = this.tasks.find(t => t.id === taskId);
      if (task) {
        document.getElementById('task-modal-title').textContent = 'Edit Task';
        document.getElementById('task-id').value = task.id;
        document.getElementById('task-course-id').value = task.courseId;
        document.getElementById('task-name').value = task.name;
        document.getElementById('task-type').value = task.type;
        document.getElementById('task-deadline').value = task.deadline;
        document.getElementById('task-effort').value = task.effort;
        document.getElementById('task-priority').value = task.priority;
        document.getElementById('task-notes').value = task.notes || '';
      }
    } else {
      document.getElementById('task-modal-title').textContent = 'Add Task';
      document.getElementById('task-form').reset();
      document.getElementById('task-id').value = '';
      document.getElementById('task-course-id').value = courseId || '';
      
      // Set default deadline to tomorrow
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 7);
      document.getElementById('task-deadline').value = this.formatDate(tomorrow);
    }
    
    this.openModal('task-modal');
  }

  openCourseDetail(courseId) {
    this.currentCourseId = courseId;
    const course = this.getCourse(courseId);
    if (!course) return;

    const tasks = this.getTasksForCourse(courseId);
    const pendingTasks = tasks.filter(t => !t.completed);

    document.getElementById('detail-course-name').textContent = course.name;
    document.getElementById('detail-course-lecturer').textContent = course.lecturer || 'No lecturer';
    document.getElementById('detail-course-difficulty').textContent = course.difficulty;
    document.getElementById('detail-course-hours').textContent = `${course.weeklyHours}h`;
    document.getElementById('detail-course-tasks').textContent = pendingTasks.length;

    const tasksList = document.getElementById('course-tasks-list');
    if (tasks.length === 0) {
      tasksList.innerHTML = '<p class="text-gray-500 text-center py-4">No tasks yet</p>';
    } else {
      tasksList.innerHTML = tasks.map(task => {
        const daysUntil = this.getDaysUntilDeadline(task.deadline);
        const isOverdue = daysUntil < 0;
        const progress = (task.completedHours / task.effort) * 100;

        return `
          <div class="p-4 bg-gray-50 rounded-xl">
            <div class="flex items-start justify-between mb-2">
              <div class="flex-1">
                <div class="font-medium text-gray-900 ${task.completed ? 'line-through' : ''}">${this.escapeHtml(task.name)}</div>
                <div class="flex items-center space-x-2 mt-1">
                  <span class="text-xs px-2 py-0.5 bg-gray-200 text-gray-700 rounded capitalize">${task.type}</span>
                  <span class="text-xs px-2 py-0.5 ${task.priority === 'high' ? 'bg-red-100 text-red-700' : task.priority === 'medium' ? 'bg-yellow-100 text-yellow-700' : 'bg-green-100 text-green-700'} rounded capitalize">${task.priority}</span>
                  ${task.completed ? '<span class="text-xs px-2 py-0.5 bg-green-100 text-green-700 rounded">Completed</span>' : isOverdue ? '<span class="text-xs px-2 py-0.5 bg-red-100 text-red-700 rounded">Overdue</span>' : ''}
                </div>
              </div>
              <div class="flex items-center space-x-2 ml-4">
                <button onclick="app.openTaskModal('${courseId}', '${task.id}')" class="p-1 hover:bg-gray-200 rounded transition">
                  <svg class="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                </button>
                <button onclick="app.deleteTask('${task.id}')" class="p-1 hover:bg-red-100 rounded transition">
                  <svg class="w-4 h-4 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            </div>
            <div class="text-sm text-gray-600 mb-2">
              Due ${this.formatDeadline(task.deadline)} • ${task.completedHours}/${task.effort}h completed
            </div>
            <div class="w-full bg-gray-200 rounded-full h-2">
              <div class="bg-${course.color}-600 h-2 rounded-full transition-all" style="width: ${progress}%"></div>
            </div>
          </div>
        `;
      }).join('');
    }

    this.openModal('course-detail-modal');
  }

  // ==================== ACTIONS ====================
  
  toggleSessionComplete(sessionId) {
    const session = this.schedule.find(s => s.id === sessionId);
    if (session) {
      if (session.completed) {
        // Uncomplete
        session.completed = false;
        const task = this.tasks.find(t => t.id === session.taskId);
        if (task) {
          task.completedHours = Math.max(0, task.completedHours - session.hours);
          if (task.completedHours < task.effort) {
            task.completed = false;
          }
        }
      } else {
        // Complete
        this.completeScheduleSession(sessionId);
      }
      this.renderPage(this.currentPage);
    }
  }

  // ==================== EVENT LISTENERS ====================
  
  setupEventListeners() {
    // Login form
    document.getElementById('login-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('student-name').value;
      const studentId = document.getElementById('student-id').value;
      this.login(name, studentId);
    });

    // Logout
    document.getElementById('logout-btn').addEventListener('click', () => {
      this.logout();
    });

    // Navigation
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const page = btn.dataset.page;
        if (page) this.navigateTo(page);
      });
    });

    // Add course button
    document.getElementById('add-course-btn').addEventListener('click', () => {
      this.openCourseModal();
    });

    // Course form
    document.getElementById('course-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const id = document.getElementById('course-id').value;
      const courseData = {
        name: document.getElementById('course-name').value,
        lecturer: document.getElementById('course-lecturer').value,
        difficulty: document.getElementById('course-difficulty').value,
        weeklyHours: parseFloat(document.getElementById('course-hours').value),
        color: document.getElementById('course-color').value
      };

      if (id) {
        this.updateCourse(id, courseData);
      } else {
        this.addCourse(courseData);
      }

      this.closeModal('course-modal');
      this.renderPage(this.currentPage);
    });

    // Course color selection
    document.querySelectorAll('.course-color-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.course-color-btn').forEach(b => {
          b.classList.remove('ring-2', 'ring-gray-800');
        });
        btn.classList.add('ring-2', 'ring-gray-800');
        document.getElementById('course-color').value = btn.dataset.color;
      });
    });

    // Task form
    document.getElementById('task-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const id = document.getElementById('task-id').value;
      const courseId = document.getElementById('task-course-id').value;
      
      if (!courseId) {
        alert('Please select a course first');
        return;
      }

      const taskData = {
        courseId,
        name: document.getElementById('task-name').value,
        type: document.getElementById('task-type').value,
        deadline: document.getElementById('task-deadline').value,
        effort: parseFloat(document.getElementById('task-effort').value),
        priority: document.getElementById('task-priority').value,
        notes: document.getElementById('task-notes').value
      };

      if (id) {
        this.updateTask(id, taskData);
      } else {
        this.addTask(taskData);
      }

      this.closeModal('task-modal');
      this.renderPage(this.currentPage);
      if (this.currentCourseId) {
        this.openCourseDetail(this.currentCourseId);
      }
    });

    // Course detail actions
    document.getElementById('add-task-to-course-btn').addEventListener('click', () => {
      this.openTaskModal(this.currentCourseId);
    });

    document.getElementById('edit-course-btn').addEventListener('click', () => {
      this.openCourseModal(this.currentCourseId);
    });

    document.getElementById('delete-course-btn').addEventListener('click', () => {
      this.deleteCourse(this.currentCourseId);
    });

    // Modal close buttons
    document.getElementById('close-course-modal').addEventListener('click', () => {
      this.closeModal('course-modal');
    });

    document.getElementById('cancel-course').addEventListener('click', () => {
      this.closeModal('course-modal');
    });

    document.getElementById('close-task-modal').addEventListener('click', () => {
      this.closeModal('task-modal');
    });

    document.getElementById('cancel-task').addEventListener('click', () => {
      this.closeModal('task-modal');
    });

    document.getElementById('close-course-detail-modal').addEventListener('click', () => {
      this.closeModal('course-detail-modal');
    });

    // Week navigation
    document.getElementById('prev-week').addEventListener('click', () => {
      this.currentWeekOffset--;
      this.renderPlanner();
    });

    document.getElementById('next-week').addEventListener('click', () => {
      this.currentWeekOffset++;
      this.renderPlanner();
    });

    // Click outside modal to close
    ['course-modal', 'task-modal', 'course-detail-modal'].forEach(modalId => {
      document.getElementById(modalId).addEventListener('click', (e) => {
        if (e.target.id === modalId) {
          this.closeModal(modalId);
        }
      });
    });
  }

  // ==================== UTILITY FUNCTIONS ====================
  
  formatDate(date) {
    const d = new Date(date);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  formatShortDate(date) {
    const d = new Date(date);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${months[d.getMonth()]} ${d.getDate()}`;
  }

  formatLongDate(date) {
    const d = new Date(date);
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    return d.toLocaleDateString('en-US', options);
  }

  getDayName(date) {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return days[new Date(date).getDay()];
  }

  formatDeadline(deadline) {
    const days = this.getDaysUntilDeadline(deadline);
    if (days < 0) return `${Math.abs(days)} days ago`;
    if (days === 0) return 'Today';
    if (days === 1) return 'Tomorrow';
    if (days <= 7) return `in ${days} days`;
    return this.formatShortDate(new Date(deadline));
  }

  getDaysUntilDeadline(deadline) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const deadlineDate = new Date(deadline);
    deadlineDate.setHours(0, 0, 0, 0);
    return Math.ceil((deadlineDate - today) / (1000 * 60 * 60 * 24));
  }

  getWeekStart(offset = 0) {
    const today = new Date();
    const day = today.getDay();
    const diff = today.getDate() - day + (offset * 7);
    const weekStart = new Date(today.setDate(diff));
    weekStart.setHours(0, 0, 0, 0);
    return weekStart;
  }

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
}

// Initialize app
const app = new StudySprint();