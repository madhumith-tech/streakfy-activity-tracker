let tasks = JSON.parse(localStorage.getItem("streakfyTasks")) || [];
let completedDates = JSON.parse(localStorage.getItem("streakfyDates")) || [];
let currentFilter = "all";
let chart;

function saveData() {
  localStorage.setItem("streakfyTasks", JSON.stringify(tasks));
  localStorage.setItem("streakfyDates", JSON.stringify(completedDates));
}

function todayDate() {
  return new Date().toISOString().split("T")[0];
}

function showSection(id) {
  document.querySelectorAll(".section").forEach(section => {
    section.classList.remove("active");
  });
  document.getElementById(id).classList.add("active");
}

function addTask() {
  const input = document.getElementById("taskInput");
  const priority = document.getElementById("priorityInput").value;
  const text = input.value.trim();

  if (!text) {
    alert("Please enter a task.");
    return;
  }

  tasks.push({
    id: Date.now(),
    text,
    priority,
    completed: false,
    createdAt: todayDate(),
    completedAt: null
  });

  input.value = "";
  saveData();
  renderAll();
}

function toggleTask(id) {
  tasks = tasks.map(task => {
    if (task.id === id) {
      const completed = !task.completed;

      if (completed && !completedDates.includes(todayDate())) {
        completedDates.push(todayDate());
      }

      return {
        ...task,
        completed,
        completedAt: completed ? todayDate() : null
      };
    }

    return task;
  });

  saveData();
  renderAll();
}

function deleteTask(id) {
  tasks = tasks.filter(task => task.id !== id);
  saveData();
  renderAll();
}

function setFilter(filter) {
  currentFilter = filter;
  renderTasks();
}

function renderTasks() {
  const taskList = document.getElementById("taskList");
  taskList.innerHTML = "";

  let filteredTasks = tasks;

  if (currentFilter === "pending") {
    filteredTasks = tasks.filter(task => !task.completed);
  }

  if (currentFilter === "completed") {
    filteredTasks = tasks.filter(task => task.completed);
  }

  if (filteredTasks.length === 0) {
    taskList.innerHTML = `<p class="muted">No tasks here yet.</p>`;
    return;
  }

  filteredTasks.forEach(task => {
    const li = document.createElement("li");
    li.className = `task-item ${task.completed ? "completed" : ""}`;

    li.innerHTML = `
      <div>
        ${task.text}
        <span class="priority ${task.priority}">${task.priority}</span>
      </div>
      <div class="task-actions">
        <button class="done-btn" onclick="toggleTask(${task.id})">
          ${task.completed ? "Undo" : "Done"}
        </button>
        <button class="delete-btn" onclick="deleteTask(${task.id})">Delete</button>
      </div>
    `;

    taskList.appendChild(li);
  });
}

function calculateStreak() {
  if (completedDates.length === 0) return 0;

  const uniqueDates = [...new Set(completedDates)].sort().reverse();

  let streak = 0;
  let date = new Date();

  for (let i = 0; i < uniqueDates.length; i++) {
    const expected = date.toISOString().split("T")[0];

    if (uniqueDates.includes(expected)) {
      streak++;
      date.setDate(date.getDate() - 1);
    } else {
      break;
    }
  }

  return streak;
}

function calculateConsistency() {
  const totalDays = 30;
  const recentDates = [];

  for (let i = 0; i < totalDays; i++) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    recentDates.push(date.toISOString().split("T")[0]);
  }

  const activeDays = recentDates.filter(date => completedDates.includes(date)).length;
  return Math.round((activeDays / totalDays) * 100);
}

function calculateXP() {
  const completed = tasks.filter(task => task.completed).length;
  const streak = calculateStreak();
  return completed * 10 + streak * 20;
}

function getLevel(xp) {
  if (xp >= 1000) return "Discipline Beast";
  if (xp >= 600) return "Consistency Warrior";
  if (xp >= 300) return "Focused Builder";
  if (xp >= 100) return "Rising Achiever";
  return "Beginner";
}

function updateStats() {
  const streak = calculateStreak();
  const consistency = calculateConsistency();
  const completed = tasks.filter(task => task.completed).length;
  const xp = calculateXP();

  document.getElementById("streakCount").textContent = streak;
  document.getElementById("streakCount2").textContent = streak;
  document.getElementById("consistencyCount").textContent = `${consistency}%`;
  document.getElementById("growthCount").textContent = completed;
  document.getElementById("growthCount2").textContent = completed;
  document.getElementById("totalTasksCount").textContent = tasks.length;
  document.getElementById("xpCount").textContent = xp;

  document.getElementById("levelText").textContent = getLevel(xp);
  document.getElementById("levelProgress").style.width = `${Math.min(xp % 300 / 300 * 100, 100)}%`;

  updateTree(consistency);
}

function updateTree(consistency) {
  const tree = document.getElementById("tree");
  const treeText = document.getElementById("treeText");

  if (consistency >= 80) {
    tree.textContent = "🌳";
    treeText.textContent = "Excellent consistency. Your habits are becoming strong.";
  } else if (consistency >= 50) {
    tree.textContent = "🌿";
    treeText.textContent = "Good progress. Keep watering your discipline.";
  } else if (consistency >= 20) {
    tree.textContent = "🌱";
    treeText.textContent = "You have started. Now focus on showing up daily.";
  } else {
    tree.textContent = "🪴";
    treeText.textContent = "Small steps matter. Complete one task today.";
  }
}

function renderBadges() {
  const badges = document.getElementById("badges");
  badges.innerHTML = "";

  const completed = tasks.filter(task => task.completed).length;
  const streak = calculateStreak();
  const xp = calculateXP();

  const badgeList = [];

  if (completed >= 1) badgeList.push("🌟 First Win");
  if (completed >= 10) badgeList.push("🔥 10 Tasks");
  if (completed >= 25) badgeList.push("🏆 25 Tasks");
  if (streak >= 3) badgeList.push("⚡ 3-Day Streak");
  if (streak >= 7) badgeList.push("👑 Weekly Warrior");
  if (xp >= 300) badgeList.push("🚀 XP Builder");

  if (badgeList.length === 0) {
    badges.innerHTML = `<p class="muted">Complete tasks to unlock badges.</p>`;
    return;
  }

  badgeList.forEach(badge => {
    const div = document.createElement("div");
    div.className = "badge";
    div.textContent = badge;
    badges.appendChild(div);
  });
}

function renderHeatmap() {
  const heatmap = document.getElementById("heatmap");
  heatmap.innerHTML = "";

  for (let i = 29; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const dateString = date.toISOString().split("T")[0];

    const box = document.createElement("div");
    box.className = `day-box ${completedDates.includes(dateString) ? "active-day" : ""}`;
    box.title = dateString;
    box.textContent = date.getDate();

    heatmap.appendChild(box);
  }
}

function renderCalendar() {
  const calendar = document.getElementById("calendar");
  const calendarMonth = document.getElementById("calendarMonth");

  calendar.innerHTML = "";

  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();

  calendarMonth.textContent = now.toLocaleString("default", {
    month: "long",
    year: "numeric"
  });

  const daysInMonth = new Date(year, month + 1, 0).getDate();

  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(year, month, day);
    const dateString = date.toISOString().split("T")[0];

    const box = document.createElement("div");
    box.className = `day-box ${completedDates.includes(dateString) ? "active-day" : ""}`;
    box.textContent = day;

    calendar.appendChild(box);
  }
}

function renderChart() {
  const ctx = document.getElementById("analyticsChart");

  const labels = [];
  const data = [];

  for (let i = 6; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const dateString = date.toISOString().split("T")[0];

    labels.push(date.toLocaleDateString("en-US", { weekday: "short" }));

    const completedCount = tasks.filter(task => task.completedAt === dateString).length;
    data.push(completedCount);
  }

  if (chart) chart.destroy();

  chart = new Chart(ctx, {
    type: "bar",
    data: {
      labels,
      datasets: [{
        label: "Completed Tasks",
        data
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: {
          display: false
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            precision: 0
          }
        }
      }
    }
  });
}

function generateInsights() {
  const insightBox = document.getElementById("insightBox");
  insightBox.innerHTML = "";

  const completed = tasks.filter(task => task.completed).length;
  const pending = tasks.filter(task => !task.completed).length;
  const streak = calculateStreak();
  const consistency = calculateConsistency();
  const highPriorityPending = tasks.filter(task => !task.completed && task.priority === "high").length;

  const insights = [];

  if (completed === 0) {
    insights.push("Start small today. Completing even one task will activate your momentum.");
  }

  if (streak >= 3) {
    insights.push(`You are on a ${streak}-day streak. Protect it by completing one important task today.`);
  }

  if (consistency < 30) {
    insights.push("Your consistency is low. Try setting only 2 main tasks per day instead of overloading.");
  } else if (consistency >= 70) {
    insights.push("Your consistency is strong. You can now increase difficulty slowly.");
  }

  if (pending > completed && tasks.length > 5) {
    insights.push("You have more pending tasks than completed tasks. Reduce task quantity and focus on high-impact work.");
  }

  if (highPriorityPending > 0) {
    insights.push(`You have ${highPriorityPending} high-priority pending task(s). Complete one high-priority task first.`);
  }

  if (tasks.length >= 10 && completed >= 5) {
    insights.push("You are building a real productivity pattern. Review your best working time and repeat it daily.");
  }

  if (insights.length === 0) {
    insights.push("Your system is stable. Keep completing tasks daily and review your progress weekly.");
  }

  insights.forEach(text => {
    const div = document.createElement("div");
    div.className = "insight";
    div.textContent = text;
    insightBox.appendChild(div);
  });

  document.getElementById("todayFocus").textContent = insights[0];
}

function toggleTheme() {
  document.body.classList.toggle("dark");

  const isDark = document.body.classList.contains("dark");
  localStorage.setItem("streakfyTheme", isDark ? "dark" : "light");
}

function loadTheme() {
  const theme = localStorage.getItem("streakfyTheme");

  if (theme === "dark") {
    document.body.classList.add("dark");
  }
}

function renderAll() {
  renderTasks();
  updateStats();
  renderBadges();
  renderHeatmap();
  renderCalendar();
  renderChart();
  generateInsights();
}

document.getElementById("taskInput").addEventListener("keypress", function(event) {
  if (event.key === "Enter") {
    addTask();
  }
});

loadTheme();
renderAll();
