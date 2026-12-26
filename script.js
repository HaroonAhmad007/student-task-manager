const STORAGE_KEY = "studentTaskManager.tasks";
const SUBJECTS = ["Math", "English", "Science", "Computer"];

const taskForm = document.querySelector("#taskForm");
const taskInput = document.querySelector("#taskInput");
const subjectSelect = document.querySelector("#subjectSelect");
const taskList = document.querySelector("#taskList");
const searchInput = document.querySelector("#searchInput");
const emptyState = document.querySelector("#emptyState");
const formMessage = document.querySelector("#formMessage");
const clearAllBtn = document.querySelector("#clearAllBtn");
const subjectButtons = document.querySelector("#subjectButtons");

let tasks = loadTasks();
let activeFilter = "all";
let activeSubject = "All";

function loadTasks() {
  try {
    const savedTasks = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (!Array.isArray(savedTasks)) return [];
    return savedTasks.filter(task =>
      task && typeof task.id === "string" &&
      typeof task.title === "string" &&
      SUBJECTS.includes(task.subject) &&
      typeof task.completed === "boolean"
    );
  } catch (error) {
    console.error("Could not load saved tasks:", error);
    return [];
  }
}

function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch (error) {
    console.error("Could not save tasks:", error);
    formMessage.textContent = "Your browser could not save changes. Check your storage settings.";
  }
}

function createTask(title, subject) {
  return {
    id: (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    title,
    subject,
    completed: false,
    createdAt: new Date().toISOString()
  };
}

function addTask(event) {
  event.preventDefault();
  const title = taskInput.value.trim();
  const subject = subjectSelect.value;

  if (!title) {
    formMessage.textContent = "Please enter a task description.";
    taskInput.focus();
    return;
  }

  tasks.unshift(createTask(title, subject));
  saveTasks();
  taskForm.reset();
  subjectSelect.value = subject;
  formMessage.textContent = "Task added successfully.";
  render();
  taskInput.focus();
}

function toggleTask(id) {
  tasks = tasks.map(task => task.id === id ? { ...task, completed: !task.completed } : task);
  saveTasks();
  render();
}

function deleteTask(id) {
  tasks = tasks.filter(task => task.id !== id);
  saveTasks();
  render();
}

function getVisibleTasks() {
  const query = searchInput.value.trim().toLowerCase();

  return tasks.filter(task => {
    const matchesStatus = activeFilter === "all" ||
      (activeFilter === "completed" ? task.completed : !task.completed);
    const matchesSubject = activeSubject === "All" || task.subject === activeSubject;
    const matchesSearch = task.title.toLowerCase().includes(query) ||
      task.subject.toLowerCase().includes(query);
    return matchesStatus && matchesSubject && matchesSearch;
  });
}

function renderTasks() {
  taskList.replaceChildren();
  const visibleTasks = getVisibleTasks();

  visibleTasks.forEach(task => {
    const item = document.createElement("li");
    item.className = `task-item${task.completed ? " is-completed" : ""}`;

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "task-checkbox";
    checkbox.checked = task.completed;
    checkbox.setAttribute("aria-label", `Mark "${task.title}" ${task.completed ? "pending" : "completed"}`);
    checkbox.addEventListener("change", () => toggleTask(task.id));

    const details = document.createElement("div");
    details.className = "task-details";

    const title = document.createElement("span");
    title.className = "task-title";
    title.textContent = task.title;

    const subject = document.createElement("span");
    subject.className = "task-subject";
    subject.textContent = task.subject;

    details.append(title, subject);

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "delete-btn";
    deleteButton.textContent = "Delete";
    deleteButton.setAttribute("aria-label", `Delete "${task.title}"`);
    deleteButton.addEventListener("click", () => deleteTask(task.id));

    item.append(checkbox, details, deleteButton);
    taskList.append(item);
  });

  emptyState.hidden = visibleTasks.length > 0;
  taskList.hidden = visibleTasks.length === 0;
  if (tasks.length === 0) {
    emptyState.querySelector("h3").textContent = "No tasks yet";
    emptyState.querySelector("p").textContent = "Add a task above and take the first step.";
  } else if (visibleTasks.length === 0) {
    emptyState.querySelector("h3").textContent = "No matching tasks";
    emptyState.querySelector("p").textContent = "Try changing your search or filters.";
  }
}

function renderStats() {
  const completed = tasks.filter(task => task.completed).length;
  document.querySelector("#totalTasks").textContent = tasks.length;
  document.querySelector("#completedTasks").textContent = completed;
  document.querySelector("#pendingTasks").textContent = tasks.length - completed;
}

function render() {
  renderTasks();
  renderStats();
  clearAllBtn.disabled = tasks.length === 0;
}

function updatePressedButtons(selector, dataAttribute, selectedValue) {
  document.querySelectorAll(selector).forEach(button => {
    const selected = button.dataset[dataAttribute] === selectedValue;
    button.classList.toggle("active", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
}

taskForm.addEventListener("submit", addTask);

searchInput.addEventListener("input", renderTasks);

document.querySelectorAll(".filter-btn").forEach(button => {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;
    updatePressedButtons(".filter-btn", "filter", activeFilter);
    renderTasks();
  });
});

subjectButtons.addEventListener("click", event => {
  const button = event.target.closest("button[data-subject]");
  if (!button) return;
  activeSubject = button.dataset.subject;
  updatePressedButtons(".subject-chip", "subject", activeSubject);
  renderTasks();
});

clearAllBtn.addEventListener("click", () => {
  if (tasks.length === 0) return;
  const confirmed = window.confirm("Are you sure you want to delete all tasks? This cannot be undone.");
  if (!confirmed) return;
  tasks = [];
  saveTasks();
  formMessage.textContent = "All tasks cleared.";
  render();
});

render();
