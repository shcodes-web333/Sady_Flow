/* =========================================
   STUDYFLOW - STUDENT PLANNER
   Complete JavaScript
========================================= */

// ---------- 1. DOM ELEMENTS ----------

const taskForm = document.getElementById("task-form");
const taskList = document.getElementById("task-list");

const totalTasksEl = document.getElementById("total-tasks");
const completedTasksEl = document.getElementById("completed-tasks");
const pendingTasksEl = document.getElementById("pending-tasks");
const upcomingTasksEl = document.getElementById("upcoming-tasks");

// ---------- 2. DATA ----------

let tasks = JSON.parse(localStorage.getItem("studyflow-tasks")) || [];

let currentFilter = "all";
let currentSearch = "";
let currentSort = "recommended";
// ---------- 3. HELPER FUNCTIONS ----------

function saveTasks() {
    localStorage.setItem("studyflow-tasks", JSON.stringify(tasks));
}

function getToday() {
    const now = new Date();

    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, function (char) {
        const characters = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return characters[char];
    });
}

function getTaskDate(task) {
    return task.dueDate || task.date || "";
}

function getPriorityRank(priority) {
    const ranks = {
        high: 1,
        medium: 2,
        low: 3
    };

    return ranks[String(priority || "medium").toLowerCase()] || 2;
}

function isOverdue(task) {
    return (
        !task.completed &&
        getTaskDate(task) !== "" &&
        getTaskDate(task) < getToday()
    );
}

function formatDate(dateString) {
    if (!dateString) return "No deadline";

    const parts = dateString.split("-");

    if (parts.length !== 3) return dateString;

    return `${parts[1]}/${parts[2]}/${parts[0]}`;
}

// ---------- 4. ADD NEW TASK ----------

if (taskForm) {
    taskForm.addEventListener("submit", function (event) {
        event.preventDefault();

        const titleInput = document.getElementById("task-title");
        const dateInput = document.getElementById("task-date");
        const priorityInput = document.getElementById("task-priority");

        const title = titleInput.value.trim();
        const dueDate = dateInput.value;
        const priority = priorityInput.value.toLowerCase();

        if (!title || !dueDate) {
            alert("Please enter a task name and due date.");
            return;
        }

        const newTask = {
            id: Date.now(),
            title: title,
            dueDate: dueDate,
            priority: priority,
            completed: false
        };

        tasks.push(newTask);

        saveTasks();
        renderTasks();

        taskForm.reset();
    });
}

// ---------- 5. FILTER TASKS ----------

function setFilter(filter) {
    currentFilter = filter;
    renderTasks();
}

// Connect filter buttons using data-filter
document.querySelectorAll("[data-filter]").forEach(function (button) {
    button.addEventListener("click", function () {
        setFilter(button.dataset.filter);

        document.querySelectorAll("[data-filter]").forEach(function (btn) {
            btn.classList.remove("active");
        });

        button.classList.add("active");
    });
});


function getFilteredTasks() {
    let filteredTasks = [...tasks];

    if (currentFilter === "pending") {
        filteredTasks = filteredTasks.filter(
            task => !task.completed
        );
    }

    else if (currentFilter === "completed") {
        filteredTasks = filteredTasks.filter(
            task => task.completed
        );
    }

    else if (currentFilter === "high") {
        filteredTasks = filteredTasks.filter(
            task => String(task.priority || "").toLowerCase() === "high"
        );
    }

    return filteredTasks;
}


// ---------- 6. RENDER TASKS ----------


function renderTasks() {
    if (!taskList) return;

    let filteredTasks = getFilteredTasks();

    // Search by task name
    filteredTasks = filteredTasks.filter(function (task) {
        return String(task.title || "")
            .toLowerCase()
            .includes(currentSearch.toLowerCase());
    });

    // Sort tasks
    filteredTasks.sort(function (a, b) {

        if (currentSort === "name") {
            return String(a.title || "").localeCompare(
                String(b.title || "")
            );
        }

        if (currentSort === "priority") {
            return getPriorityRank(a.priority) -
                   getPriorityRank(b.priority);
        }

        if (currentSort === "date-desc") {
            const dateA = getTaskDate(a) || "0000-01-01";
            const dateB = getTaskDate(b) || "0000-01-01";
            return dateB.localeCompare(dateA);
        }

        if (currentSort === "date-asc") {
            const dateA = getTaskDate(a) || "9999-12-31";
            const dateB = getTaskDate(b) || "9999-12-31";
            return dateA.localeCompare(dateB);
        }

        // Recommended order:
        // Overdue tasks first
        const overdueA = isOverdue(a) ? 1 : 0;
        const overdueB = isOverdue(b) ? 1 : 0;

        if (overdueA !== overdueB) {
            return overdueB - overdueA;
        }

        // High, Medium, Low
        const priorityDifference =
            getPriorityRank(a.priority) -
            getPriorityRank(b.priority);

        if (priorityDifference !== 0) {
            return priorityDifference;
        }

        // Earliest deadline first
        const dateA = getTaskDate(a) || "9999-12-31";
        const dateB = getTaskDate(b) || "9999-12-31";

        return dateA.localeCompare(dateB);
    });

    if (filteredTasks.length === 0) {
        taskList.innerHTML = `
            <p class="empty-message">
                No tasks found.
            </p>
        `;

        updateDashboard();
        return;
    }

    taskList.innerHTML = filteredTasks.map(function (task) {
        const priority = String(task.priority || "medium").toLowerCase();
        const overdue = isOverdue(task);

        return `
            <div class="task-item ${task.completed ? "completed" : ""}"
                 data-id="${task.id}">

                <div class="task-info">
                    <h3 class="task-title">
                        ${escapeHTML(task.title)}
                    </h3>

                    <div class="task-details">
                        <span class="task-date">
                            ${formatDate(getTaskDate(task))}
                        </span>

                        <span class="priority-badge ${priority}">
                            ${escapeHTML(priority)}
                        </span>

                        ${overdue ? `
                            <span class="overdue-label">
                                Overdue
                            </span>
                        ` : ""}
                    </div>
                </div>

                <div class="task-actions">
                    <button class="complete-btn"
                            data-action="toggle"
                            data-id="${task.id}">
                        ${task.completed ? "Undo" : "Complete"}
                    </button>

                    <button class="delete-btn"
                            data-action="delete"
                            data-id="${task.id}">
                        Delete
                    </button>
                </div>
            </div>
        `;
    }).join("");

    updateDashboard();
}


// ---------- 7. COMPLETE / UNDO / DELETE ----------

if (taskList) {
    taskList.addEventListener("click", function (event) {
        const button = event.target.closest("button[data-action]");

        if (!button) return;

        const taskId = Number(button.dataset.id);
        const action = button.dataset.action;

       
if (action === "toggle") {
    tasks = tasks.map(function (task) {
        if (Number(task.id) === taskId) {
            const newCompletedStatus = !task.completed;

            return {
                ...task,
                completed: newCompletedStatus,
                completedDate: newCompletedStatus ? getToday() : null
            };
        }

        return task;
    });
}


        else if (action === "delete") {
            tasks = tasks.filter(function (task) {
                return Number(task.id) !== taskId;
            });
        }

        saveTasks();
        renderTasks();
    });
}

// ---------- 8. DASHBOARD STATISTICS ----------

function updateDashboard() {
    const total = tasks.length;

    const completed = tasks.filter(
        task => task.completed
    ).length;

    const pending = tasks.filter(
        task => !task.completed
    ).length;

    const today = getToday();

    const upcoming = tasks.filter(function (task) {
        if (task.completed || !getTaskDate(task)) {
            return false;
        }

        const difference =
            (new Date(getTaskDate(task) + "T00:00:00") -
             new Date(today + "T00:00:00")) /
            (1000 * 60 * 60 * 24);

        return difference >= 0 && difference <= 7;
    }).length;

    if (totalTasksEl) totalTasksEl.textContent = total;
    if (completedTasksEl) completedTasksEl.textContent = completed;
    if (pendingTasksEl) pendingTasksEl.textContent = pending;
    if (upcomingTasksEl) upcomingTasksEl.textContent = upcoming;

    renderSmartSchedule();
    renderPriorityQueue();
    renderDeadlineAlerts();
    renderStudyProgress();
    renderWeeklyAnalytics();
    renderStudyGoals();
}

// ---------- 9. SMART SCHEDULE ----------

function renderSmartSchedule() {
    const todayList = document.getElementById("today-list");
    const overdueList = document.getElementById("overdue-list");
    const upcomingList = document.getElementById("upcoming-list");

    const today = getToday();

    const pendingTasks = tasks.filter(
        task => !task.completed
    );

    const overdueTasks = pendingTasks.filter(
        task => getTaskDate(task) && getTaskDate(task) < today
    );

    const todayTasks = pendingTasks.filter(
        task => getTaskDate(task) === today
    );

    const upcomingTasks = pendingTasks.filter(function (task) {
        const date = getTaskDate(task);

        if (!date) return false;

        return date > today && date <= getDateAfterDays(7);
    });

    function renderScheduleList(element, list, emptyMessage) {
        if (!element) return;

        if (list.length === 0) {
            element.innerHTML = `
                <p class="empty-message">
                    ${emptyMessage}
                </p>
            `;
            return;
        }

        element.innerHTML = list.map(function (task) {
            return `
                <div class="schedule-task">
                    <span class="schedule-task-title">
                        ${escapeHTML(task.title)}
                    </span>

                    <span class="schedule-task-date">
                        ${formatDate(getTaskDate(task))}
                    </span>

                    <span class="priority-badge
                        ${escapeHTML(String(task.priority).toLowerCase())}">
                        ${escapeHTML(task.priority)}
                    </span>
                </div>
            `;
        }).join("");
    }

    renderScheduleList(
        todayList,
        todayTasks,
        "No tasks due today."
    );

    renderScheduleList(
        overdueList,
        overdueTasks,
        "No overdue tasks. Great job!"
    );

    renderScheduleList(
        upcomingList,
        upcomingTasks,
        "No upcoming tasks this week."
    );
}

function getDateAfterDays(days) {
    const date = new Date();
    date.setDate(date.getDate() + days);

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

// ---------- 10. PRIORITY QUEUE ----------

function renderPriorityQueue() {
    const queueList = document.getElementById("priority-queue-list");

    if (!queueList) return;

    // Completed tasks are not included
    const pendingTasks = tasks.filter(
        task => !task.completed
    );

    // Sort:
    // 1. Overdue tasks first
    // 2. High priority
    // 3. Medium priority
    // 4. Low priority
    // 5. Closest deadline first if priority is equal

    pendingTasks.sort(function (a, b) {
        // Overdue tasks come first
        const overdueA = isOverdue(a) ? 1 : 0;
        const overdueB = isOverdue(b) ? 1 : 0;

        if (overdueA !== overdueB) {
            return overdueB - overdueA;
        }

        // Priority order: High, Medium, Low
        const priorityA = getPriorityRank(a.priority);
        const priorityB = getPriorityRank(b.priority);

        if (priorityA !== priorityB) {
            return priorityA - priorityB;
        }

        // Same priority: closest deadline first
        const dateA = getTaskDate(a) || "9999-12-31";
        const dateB = getTaskDate(b) || "9999-12-31";

        return dateA.localeCompare(dateB);
    });

    if (pendingTasks.length === 0) {
        queueList.innerHTML = `
            <p class="queue-empty">
                No pending tasks. You're all caught up!
            </p>
        `;

        return;
    }

    queueList.innerHTML = pendingTasks.map(function (task, index) {
        const priority = String(task.priority || "medium").toLowerCase();
        const overdue = isOverdue(task);

        return `
            <div class="queue-item">

                <div class="queue-number">
                    ${index + 1}
                </div>

                <div class="queue-task-info">
                    <h3>
                        ${escapeHTML(task.title)}
                    </h3>

                    <div class="queue-task-meta">
                        <span class="priority-badge ${priority}">
                            ${escapeHTML(priority)}
                        </span>

                        <span class="queue-date">
                            ${formatDate(getTaskDate(task))}
                        </span>

                        ${overdue ? `
                            <span class="overdue-label">
                                OVERDUE
                            </span>
                        ` : ""}
                    </div>
                </div>

            </div>
        `;
    }).join("");
}

// ---------- 11. DEADLINE ALERTS ----------

function renderDeadlineAlerts() {
    const alertList = document.getElementById("deadline-alert-list");

    if (!alertList) return;

    const today = getToday();
    const tomorrow = getDateAfterDays(1);

    // Only unfinished tasks with a deadline
    const pendingTasks = tasks.filter(function (task) {
        return !task.completed && getTaskDate(task);
    });

    const overdueTasks = pendingTasks.filter(function (task) {
        return getTaskDate(task) < today;
    });

    const todayTasks = pendingTasks.filter(function (task) {
        return getTaskDate(task) === today;
    });

    const tomorrowTasks = pendingTasks.filter(function (task) {
        return getTaskDate(task) === tomorrow;
    });

    let alertsHTML = "";

    // Overdue alerts
    overdueTasks.forEach(function (task) {
        alertsHTML += `
            <div class="deadline-alert overdue-alert">
                <div class="alert-icon">!</div>

                <div class="alert-info">
                    <h3>Overdue Task</h3>
                    <p>${escapeHTML(task.title)}</p>
                    <span>
                        Deadline: ${formatDate(getTaskDate(task))}
                    </span>
                </div>
            </div>
        `;
    });

    // Due today alerts
    todayTasks.forEach(function (task) {
        alertsHTML += `
            <div class="deadline-alert today-alert">
                <div class="alert-icon">!</div>

                <div class="alert-info">
                    <h3>Due Today</h3>
                    <p>${escapeHTML(task.title)}</p>
                    <span>Complete this task today.</span>
                </div>
            </div>
        `;
    });

    // Due tomorrow alerts
    tomorrowTasks.forEach(function (task) {
        alertsHTML += `
            <div class="deadline-alert tomorrow-alert">
                <div class="alert-icon">!</div>

                <div class="alert-info">
                    <h3>Due Tomorrow</h3>
                    <p>${escapeHTML(task.title)}</p>
                    <span>Get ready for this deadline.</span>
                </div>
            </div>
        `;
    });

    if (alertsHTML === "") {
        alertList.innerHTML = `
            <p class="empty-message">
                No alerts right now. You're all caught up!
            </p>
        `;
    } else {
        alertList.innerHTML = alertsHTML;
    }
}

// ---------- 12. STUDY PROGRESS ----------

function renderStudyProgress() {
    const percentageElement = document.getElementById("progress-percentage");
    const progressFill = document.getElementById("progress-fill");
    const completedElement = document.getElementById("progress-completed");
    const pendingElement = document.getElementById("progress-pending");

    if (
        !percentageElement ||
        !progressFill ||
        !completedElement ||
        !pendingElement
    ) {
        return;
    }

    // Count completed and pending tasks
    const total = tasks.length;

    const completed = tasks.filter(function (task) {
        return task.completed;
    }).length;

    const pending = total - completed;

    // Calculate completion percentage
    const percentage = total === 0
        ? 0
        : Math.round((completed / total) * 100);

    // Update the interface
    percentageElement.textContent = percentage + "%";

    progressFill.style.width = percentage + "%";

    completedElement.textContent = completed;
    pendingElement.textContent = pending;
}

// ---------- 13. WEEKLY STUDY ANALYTICS ----------

function renderWeeklyAnalytics() {
    const completedElement = document.getElementById("weekly-completed");
    const pendingElement = document.getElementById("weekly-pending");
    const productiveDayElement = document.getElementById("most-productive-day");
    const chartElement = document.getElementById("weekly-chart");

    if (!completedElement || !pendingElement ||
        !productiveDayElement || !chartElement) {
        return;
    }

    // Build the last 7 calendar days, including today
    const days = [];

    for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setHours(0, 0, 0, 0);
        date.setDate(date.getDate() - i);

        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");

        const dateKey = `${year}-${month}-${day}`;

        days.push({
            date: dateKey,
            label: date.toLocaleDateString("en-US", {
                weekday: "short"
            }),
            count: 0
        });
    }

    // Count tasks completed on each day
    tasks.forEach(function (task) {
        if (!task.completed || !task.completedDate) return;

        const day = days.find(function (item) {
            return item.date === task.completedDate;
        });

        if (day) {
            day.count++;
        }
    });

    // Weekly completed and current pending tasks
    const weeklyCompleted = days.reduce(function (sum, day) {
        return sum + day.count;
    }, 0);

    const pending = tasks.filter(function (task) {
        return !task.completed;
    }).length;

    completedElement.textContent = weeklyCompleted;
    pendingElement.textContent = pending;

    // Find the most productive day
    const maxCount = Math.max(...days.map(day => day.count));

    if (maxCount === 0) {
        productiveDayElement.textContent = "-";
    } else {
        const bestDay = days.find(day => day.count === maxCount);
        productiveDayElement.textContent = bestDay.label;
    }

    // Render chart
    const maxBarHeight = 100;

    chartElement.innerHTML = days.map(function (day) {
        const height = day.count === 0
            ? 0
            : Math.max(12, (day.count / Math.max(maxCount, 1)) * maxBarHeight);

        return `
            <div class="chart-column">
                <span class="chart-count">${day.count}</span>

                <div class="chart-bar-container">
                    <div class="chart-bar"
                         style="height: ${height}%;">
                    </div>
                </div>

                <span class="chart-day">${day.label}</span>
            </div>
        `;
    }).join("");
}
// ---------- TASK SEARCH AND SORT ----------

const taskSearch = document.getElementById("task-search");
const taskSort = document.getElementById("task-sort");

if (taskSearch) {
    taskSearch.addEventListener("input", function () {
        currentSearch = this.value.trim();
        renderTasks();
    });
}

if (taskSort) {
    taskSort.addEventListener("change", function () {
        currentSort = this.value;
        renderTasks();
    });
}

// ---------- STUDY GOALS ----------

function renderStudyGoals() {

    const dailyBar = document.getElementById("daily-goal-bar");
    const weeklyBar = document.getElementById("weekly-goal-bar");

    const dailyCount = document.getElementById("daily-goal-count");
    const weeklyCount = document.getElementById("weekly-goal-count");

    const dailyPercent = document.getElementById("daily-goal-percent");
    const weeklyPercent = document.getElementById("weekly-goal-percent");

    if (!dailyBar || !weeklyBar) return;

    const today = getToday();

    // Calculate the start of this week (Monday)
    const now = new Date();
    const startOfWeek = new Date(now);
    startOfWeek.setHours(0, 0, 0, 0);

    const day = startOfWeek.getDay();
    const daysSinceMonday = (day + 6) % 7;

    startOfWeek.setDate(startOfWeek.getDate() - daysSinceMonday);

    const year = startOfWeek.getFullYear();
    const month = String(startOfWeek.getMonth() + 1).padStart(2, "0");
    const date = String(startOfWeek.getDate()).padStart(2, "0");

    const weekStart = `${year}-${month}-${date}`;

    // Count completed tasks today
    const dailyCompleted = tasks.filter(function (task) {
        return task.completed && task.completedDate === today;
    }).length;

    // Count completed tasks this week
    const weeklyCompleted = tasks.filter(function (task) {
        return task.completed &&
            task.completedDate &&
            task.completedDate >= weekStart &&
            task.completedDate <= today;
    }).length;

    // Calculate percentages
    const dailyGoal = 3;
    const weeklyGoal = 15;

    const dailyProgress = Math.min(
        Math.round((dailyCompleted / dailyGoal) * 100),
        100
    );

    const weeklyProgress = Math.min(
        Math.round((weeklyCompleted / weeklyGoal) * 100),
        100
    );

    // Update daily goal
    dailyBar.style.width = dailyProgress + "%";
    dailyCount.textContent = `${dailyCompleted} / ${dailyGoal} Tasks`;
    dailyPercent.textContent = dailyProgress + "%";

    // Update weekly goal
    weeklyBar.style.width = weeklyProgress + "%";
    weeklyCount.textContent = `${weeklyCompleted} / ${weeklyGoal} Tasks`;
    weeklyPercent.textContent = weeklyProgress + "%";
}





// ---------- 11. INITIAL LOAD ----------

renderTasks();




/* =====================================
   SORTING ALGORITHMS LAB
===================================== */

(function () {

    const algorithmSelect = document.getElementById("sorting-algorithm");
    const sortingInput = document.getElementById("sorting-input");
    const barsContainer = document.getElementById("sorting-bars");

    const generateButton = document.getElementById("generate-array");
    const startButton = document.getElementById("sorting-start");
    const pauseButton = document.getElementById("sorting-pause");
    const nextButton = document.getElementById("sorting-next");
    const resetButton = document.getElementById("sorting-reset");

    const comparisonsDisplay = document.getElementById("sorting-comparisons");
    const swapsDisplay = document.getElementById("sorting-swaps");
    const stepsDisplay = document.getElementById("sorting-steps");
    const descriptionDisplay = document.getElementById("sorting-description");

    // Make sure the HTML elements exist
    if (
        !algorithmSelect ||
        !sortingInput ||
        !barsContainer ||
        !generateButton ||
        !startButton ||
        !pauseButton ||
        !nextButton ||
        !resetButton
    ) {
        return;
    }

    let originalArray = [];
    let steps = [];
    let currentStep = 0;
    let timer = null;
    let isPrepared = false;

    /* ---------- CREATE SORTING STEPS ---------- */

    function createSteps(array, algorithm) {

        const arr = [...array];
        const history = [];

        let comparisons = 0;
        let swaps = 0;

        function saveStep(type, indices, sorted, description) {

            history.push({
                array: [...arr],
                type,
                indices: [...indices],
                sorted: [...sorted],
                comparisons,
                swaps,
                description
            });
        }

        const sorted = new Set();

        /* ---------- QUICK SORT ---------- */

        function quickSort(low, high) {

            if (low >= high) {
                return;
            }

            const pivot = arr[high];
            let i = low - 1;

            for (let j = low; j < high; j++) {

                comparisons++;

                saveStep(
                    "compare",
                    [j, high],
                    [...sorted],
                    `Comparing ${arr[j]} with pivot ${pivot}.`
                );

                if (arr[j] < pivot) {

                    i++;

                    if (i !== j) {

                        [arr[i], arr[j]] = [arr[j], arr[i]];
                        swaps++;

                        saveStep(
                            "swap",
                            [i, j],
                            [...sorted],
                            `Swapping ${arr[i]} and ${arr[j]}.`
                        );
                    }
                }
            }

            const pivotIndex = i + 1;

            if (pivotIndex !== high) {

                [arr[pivotIndex], arr[high]] =
                    [arr[high], arr[pivotIndex]];

                swaps++;

                saveStep(
                    "swap",
                    [pivotIndex, high],
                    [...sorted],
                    `Moving pivot ${pivot} into its correct position.`
                );
            }

            sorted.add(pivotIndex);

            saveStep(
                "normal",
                [pivotIndex],
                [...sorted],
                `Pivot ${pivot} is now in its correct position.`
            );

            quickSort(low, pivotIndex - 1);
            quickSort(pivotIndex + 1, high);
        }

        /* ---------- HEAP SORT ---------- */

        function heapify(size, root) {

            let largest = root;

            const left = 2 * root + 1;
            const right = 2 * root + 2;

            if (left < size) {

                comparisons++;

                saveStep(
                    "compare",
                    [left, largest],
                    [...sorted],
                    `Comparing ${arr[left]} with ${arr[largest]}.`
                );

                if (arr[left] > arr[largest]) {
                    largest = left;
                }
            }

            if (right < size) {

                comparisons++;

                saveStep(
                    "compare",
                    [right, largest],
                    [...sorted],
                    `Comparing ${arr[right]} with ${arr[largest]}.`
                );

                if (arr[right] > arr[largest]) {
                    largest = right;
                }
            }

            if (largest !== root) {

                [arr[root], arr[largest]] =
                    [arr[largest], arr[root]];

                swaps++;

                saveStep(
                    "swap",
                    [root, largest],
                    [...sorted],
                    `Swapping ${arr[root]} and ${arr[largest]} to maintain the heap.`
                );

                heapify(size, largest);
            }
        }

        function heapSort() {

            const n = arr.length;

            // Build Max Heap
            for (let i = Math.floor(n / 2) - 1; i >= 0; i--) {
                heapify(n, i);
            }

            // Extract elements
            for (let i = n - 1; i > 0; i--) {

                [arr[0], arr[i]] = [arr[i], arr[0]];
                swaps++;

                sorted.add(i);

                saveStep(
                    "swap",
                    [0, i],
                    [...sorted],
                    `Moving the largest value ${arr[i]} to its final position.`
                );

                heapify(i, 0);
            }

            if (n > 0) {
                sorted.add(0);
            }
        }

        // Run selected algorithm
        if (algorithm === "quick") {
            quickSort(0, arr.length - 1);
        } else {
            heapSort();
        }

        // Final step
        const allSorted = arr.map((_, index) => index);

        saveStep(
            "finished",
            [],
            allSorted,
            `${algorithm === "quick" ? "Quick Sort" : "Heap Sort"} completed successfully!`
        );

        return history;
    }

    /* ---------- RENDER ARRAY ---------- */

    function renderArray(
        array,
        type = "normal",
        indices = [],
        sorted = []
    ) {

        barsContainer.innerHTML = "";

        if (array.length === 0) {

            barsContainer.innerHTML =
                '<p class="sorting-empty">Enter numbers to start visualizing!</p>';

            return;
        }

        const maxValue = Math.max(...array.map(value => Math.abs(value)), 1);

        array.forEach((value, index) => {

            const bar = document.createElement("div");
            bar.className = "sorting-bar";

            const height = Math.max(
                8,
                (Math.abs(value) / maxValue) * 170
            );

            bar.style.height = `${height}px`;

            const number = document.createElement("span");
            number.textContent = value;

            bar.appendChild(number);

            if (sorted.includes(index)) {
                bar.classList.add("sorted");
            } else if (indices.includes(index)) {

                if (type === "compare") {
                    bar.classList.add("comparing");
                }

                if (type === "swap") {
                    bar.classList.add("swapping");
                }
            }

            barsContainer.appendChild(bar);
        });
    }

    /* ---------- UPDATE STATISTICS ---------- */

    function updateStatistics(step) {

        comparisonsDisplay.textContent = step.comparisons;
        swapsDisplay.textContent = step.swaps;
        stepsDisplay.textContent = currentStep;

        descriptionDisplay.textContent = step.description;
    }

    /* ---------- SHOW NEXT STEP ---------- */

    function nextStep() {

        if (!isPrepared) {
            prepareSorting();
        }

        if (currentStep >= steps.length) {
            pauseSorting();
            return;
        }

        const step = steps[currentStep];

        renderArray(
            step.array,
            step.type,
            step.indices,
            step.sorted
        );

        currentStep++;

        updateStatistics(step);

        if (currentStep >= steps.length) {
            pauseSorting();
        }
    }

    /* ---------- PREPARE SORTING ---------- */

    function prepareSorting() {

        pauseSorting();

        const rawValues = sortingInput.value.trim();

        if (!rawValues) {

            descriptionDisplay.textContent =
                "Please enter some numbers first.";

            return false;
        }

        const values = rawValues.split(",").map(value => value.trim());

        if (
            values.some(value => value === "" || !Number.isFinite(Number(value)))
        ) {

            descriptionDisplay.textContent =
                "Invalid input! Enter numbers separated by commas.";

            return false;
        }

        originalArray = values.map(Number);

        if (originalArray.length > 30) {

            descriptionDisplay.textContent =
                "Please enter 30 numbers or fewer.";

            return false;
        }

        if (originalArray.length < 2) {

            descriptionDisplay.textContent =
                "Please enter at least 2 numbers.";

            return false;
        }

        steps = createSteps(
            originalArray,
            algorithmSelect.value
        );

        currentStep = 0;
        isPrepared = true;

        renderArray(originalArray);

        comparisonsDisplay.textContent = "0";
        swapsDisplay.textContent = "0";
        stepsDisplay.textContent = "0";

        descriptionDisplay.textContent =
            "Ready! Press Start or Next Step.";

        return true;
    }

    /* ---------- START SORTING ---------- */

    function startSorting() {

        if (!isPrepared) {

            if (!prepareSorting()) {
                return;
            }
        }

        if (currentStep >= steps.length) {
            prepareSorting();
        }

        if (timer !== null) {
            return;
        }

        timer = setInterval(() => {
            nextStep();
        }, 650);
    }

    /* ---------- PAUSE SORTING ---------- */

    function pauseSorting() {

        if (timer !== null) {
            clearInterval(timer);
            timer = null;
        }
    }

    /* ---------- RESET SORTING ---------- */

    function resetSorting() {

        pauseSorting();

        if (!isPrepared) {
            prepareSorting();
            return;
        }

        currentStep = 0;

        renderArray(originalArray);

        comparisonsDisplay.textContent = "0";
        swapsDisplay.textContent = "0";
        stepsDisplay.textContent = "0";

        descriptionDisplay.textContent =
            "Sorting reset. Press Start to begin again.";
    }

    /* ---------- GENERATE RANDOM ARRAY ---------- */

    function generateRandomArray() {

        pauseSorting();

        const randomNumbers = [];

        for (let i = 0; i < 8; i++) {

            randomNumbers.push(
                Math.floor(Math.random() * 90) + 10
            );
        }

        sortingInput.value = randomNumbers.join(", ");

        isPrepared = false;

        prepareSorting();
    }

    /* ---------- BUTTON EVENTS ---------- */

    startButton.addEventListener("click", startSorting);

    pauseButton.addEventListener("click", pauseSorting);

    nextButton.addEventListener("click", nextStep);

    resetButton.addEventListener("click", resetSorting);

    generateButton.addEventListener("click", generateRandomArray);

    algorithmSelect.addEventListener("change", () => {

        isPrepared = false;
        prepareSorting();

    });

    sortingInput.addEventListener("input", () => {

        isPrepared = false;
        pauseSorting();

    });

    // Initial display
    renderArray([]);

})();



/* =====================================
   ALGORITHM COMPLEXITY ANALYSIS
===================================== */

(function () {

    const selector = document.getElementById("complexity-algorithm");

    if (!selector) return;

    const best = document.getElementById("complexity-best");
    const average = document.getElementById("complexity-average");
    const worst = document.getElementById("complexity-worst");

    const title = document.getElementById("complexity-title");
    const description = document.getElementById("complexity-description");

    const space = document.getElementById("complexity-space");
    const method = document.getElementById("complexity-method");

    const complexityData = {

        quick: {
            title: "Quick Sort",
            best: "O(n log n)",
            average: "O(n log n)",
            worst: "O(n²)",
            space: "O(log n) average",
            method: "Divide and Conquer",
            description:
                "Quick Sort selects a pivot and partitions the array into smaller and larger values. It then sorts each partition recursively."
        },

        heap: {
            title: "Heap Sort",
            best: "O(n log n)",
            average: "O(n log n)",
            worst: "O(n log n)",
            space: "O(1) auxiliary",
            method: "Heap Data Structure",
            description:
                "Heap Sort builds a Max Heap, repeatedly moves the largest value to the end, and restores the heap until the array is sorted."
        }

    };

    function updateComplexity() {

        const data = complexityData[selector.value];

        if (!data) return;

        title.textContent = data.title;
        best.textContent = data.best;
        average.textContent = data.average;
        worst.textContent = data.worst;

        space.textContent = data.space;
        method.textContent = data.method;

        description.textContent = data.description;
    }

    selector.addEventListener("change", updateComplexity);

    updateComplexity();

})();

// Sidebar Navigation - Show One Page at a Time

const navLinks = document.querySelectorAll("nav a");

const pageIds = [
    "dashboard-page",
    "my-tasks",
    "smart-schedule-page",
    "priority-queue-page",
    "deadline-alerts-page",
    "study-progress-page",
    "weekly-analytics-page",
    "study-goals-page",
    "data-structures-lab",
    "sorting-lab-page",
    "complexity-section-page"
];

const pages = pageIds
    .map(id => document.getElementById(id))
    .filter(page => page !== null);

function showPage(pageId) {

    const selectedPage = document.getElementById(pageId);

    if (!selectedPage) return;

    pages.forEach(page => {
        page.style.display =
            page.id === pageId ? "block" : "none";
    });

    navLinks.forEach(link => {
        link.classList.remove("active");

        if (link.getAttribute("href") === "#" + pageId) {
            link.classList.add("active");
        }
    });
}

// Navigation clicks
navLinks.forEach(link => {

    link.addEventListener("click", function(event) {

        event.preventDefault();

        const pageId = this.getAttribute("href").substring(1);

        showPage(pageId);

    });

});

// Show Dashboard when website opens
showPage("dashboard-page");

// ---------- STACK VISUALIZER ----------

const stack = [];

const stackInput = document.getElementById("stack-input");
const stackPush = document.getElementById("stack-push");
const stackPop = document.getElementById("stack-pop");
const stackPeek = document.getElementById("stack-peek");
const stackVisualization = document.getElementById("stack-visualization");
const stackMessage = document.getElementById("stack-message");

// Display Stack
function renderStack() {

    if (!stackVisualization) return;

    if (stack.length === 0) {
        stackVisualization.innerHTML = "<p>Stack is empty</p>";
        return;
    }

    stackVisualization.innerHTML = stack
        .map(function (item, index) {
            return `
                <div class="stack-item">
                    ${escapeHTML(item)}
                    ${index === stack.length - 1 ? " ← TOP" : ""}
                </div>
            `;
        })
        .reverse()
        .join("");
}

// Push
if (stackPush) {
    stackPush.addEventListener("click", function () {

        const value = stackInput.value.trim();

        if (value === "") {
            stackMessage.textContent = "Please enter a value!";
            return;
        }

        stack.push(value);

        stackInput.value = "";

        stackMessage.textContent =
            value + " was added to the Stack.";

        renderStack();
    });
}

// Pop
if (stackPop) {
    stackPop.addEventListener("click", function () {

        if (stack.length === 0) {
            stackMessage.textContent = "Stack is empty!";
            return;
        }

        const removed = stack.pop();

        stackMessage.textContent =
            removed + " was removed from the Stack.";

        renderStack();
    });
}

// Peek
if (stackPeek) {
    stackPeek.addEventListener("click", function () {

        if (stack.length === 0) {
            stackMessage.textContent = "Stack is empty!";
            return;
        }

        stackMessage.textContent =
            "Top element: " + stack[stack.length - 1];
    });
}
// ---------- QUEUE VISUALIZER ----------

const queue = [];

const queueInput = document.getElementById("queue-input");
const queueEnqueue = document.getElementById("queue-enqueue");
const queueDequeue = document.getElementById("queue-dequeue");
const queueFront = document.getElementById("queue-front");
const queueVisualization = document.getElementById("queue-visualization");
const queueMessage = document.getElementById("queue-message");

function renderQueue() {
    if (!queueVisualization) return;

    if (queue.length === 0) {
        queueVisualization.innerHTML = "<p>Queue is empty</p>";
        return;
    }

    queueVisualization.innerHTML = queue.map(function (item, index) {
        return `
            <div class="stack-item">
                ${escapeHTML(item)}
                ${index === 0 ? " ← FRONT" : ""}
                ${index === queue.length - 1 ? " ← REAR" : ""}
            </div>
        `;
    }).join("");
}

// Enqueue
if (queueEnqueue) {
    queueEnqueue.addEventListener("click", function () {
        const value = queueInput.value.trim();

        if (value === "") {
            queueMessage.textContent = "Please enter a value!";
            return;
        }

        queue.push(value);
        queueInput.value = "";
        queueMessage.textContent = value + " was added to the Queue.";
        renderQueue();
    });
}

// Dequeue
if (queueDequeue) {
    queueDequeue.addEventListener("click", function () {
        if (queue.length === 0) {
            queueMessage.textContent = "Queue is empty!";
            return;
        }

        const removed = queue.shift();
        queueMessage.textContent = removed + " was removed from the Queue.";
        renderQueue();
    });
}

// Front
if (queueFront) {
    queueFront.addEventListener("click", function () {
        if (queue.length === 0) {
            queueMessage.textContent = "Queue is empty!";
            return;
        }

        queueMessage.textContent =
            "Front element: " + queue[0];
    });
}
// ---------- LINKED LIST VISUALIZER ----------

const linkedList = [];

const listInput = document.getElementById("linked-list-input");
const listAdd = document.getElementById("list-add");
const listRemove = document.getElementById("list-remove");
const listSearch = document.getElementById("list-search");
const listVisualization = document.getElementById("linked-list-visualization");
const listMessage = document.getElementById("linked-list-message");

// Display Linked List
function renderLinkedList() {
    if (!listVisualization) return;

    if (linkedList.length === 0) {
        listVisualization.innerHTML = "<p>Linked List is empty</p>";
        return;
    }

    listVisualization.innerHTML = linkedList.map(function (item, index) {
        return `
            <span class="stack-item">
                ${escapeHTML(item)}
            </span>
            ${index < linkedList.length - 1 ? " → " : " → NULL"}
        `;
    }).join("");
}

// Add
if (listAdd) {
    listAdd.addEventListener("click", function () {
        const value = listInput.value.trim();

        if (value === "") {
            listMessage.textContent = "Please enter a value!";
            return;
        }

        linkedList.push(value);
        listInput.value = "";

        listMessage.textContent = value + " was added.";
        renderLinkedList();
    });
}

// Remove
if (listRemove) {
    listRemove.addEventListener("click", function () {
        const value = listInput.value.trim();

        if (value === "") {
            listMessage.textContent = "Enter a value to remove!";
            return;
        }

        const index = linkedList.indexOf(value);

        if (index === -1) {
            listMessage.textContent = value + " was not found.";
            return;
        }

        linkedList.splice(index, 1);
        listMessage.textContent = value + " was removed.";
        renderLinkedList();
    });
}

// Search
if (listSearch) {
    listSearch.addEventListener("click", function () {
        const value = listInput.value.trim();

        if (value === "") {
            listMessage.textContent = "Enter a value to search!";
            return;
        }

        if (linkedList.includes(value)) {
            listMessage.textContent = value + " was found!";
        } else {
            listMessage.textContent = value + " was not found.";
        }
    });
}
// ---------- TREE VISUALIZER ----------

let treeRoot = null;

const treeInput = document.getElementById("tree-input");
const treeAdd = document.getElementById("tree-add");
const treeSearch = document.getElementById("tree-search");
const treeClear = document.getElementById("tree-clear");
const treeVisualization = document.getElementById("tree-visualization");
const treeMessage = document.getElementById("tree-message");

// Add node to Binary Search Tree
function insertTreeNode(root, value) {
    if (root === null) {
        return {
            value: value,
            left: null,
            right: null
        };
    }

    if (value < root.value) {
        root.left = insertTreeNode(root.left, value);
    } else if (value > root.value) {
        root.right = insertTreeNode(root.right, value);
    }

    return root;
}

// Display Tree
function renderTree(root, level = 0, position = "ROOT") {
    if (root === null) return "";

    let output = `
        <div class="stack-item" style="margin: 8px 0; margin-left: ${level * 20}px;">
            ${position}: ${escapeHTML(root.value)}
        </div>
    `;

    output += renderTree(root.left, level + 1, "LEFT");
    output += renderTree(root.right, level + 1, "RIGHT");

    return output;
}

function updateTree() {
    if (!treeVisualization) return;

    if (treeRoot === null) {
        treeVisualization.innerHTML = "<p>Tree is empty</p>";
        return;
    }

    treeVisualization.innerHTML = renderTree(treeRoot);
}

// Add Root / Node
if (treeAdd) {
    treeAdd.addEventListener("click", function () {
        const value = treeInput.value.trim();

        if (value === "") {
            treeMessage.textContent = "Please enter a value!";
            return;
        }

        const number = Number(value);

        if (!Number.isFinite(number)) {
            treeMessage.textContent = "Please enter a valid number!";
            return;
        }

        if (treeRoot === null) {
            treeRoot = {
                value: number,
                left: null,
                right: null
            };
            treeMessage.textContent = "Root node added!";
        } else {
            treeRoot = insertTreeNode(treeRoot, number);
            treeMessage.textContent = "Node added to the Tree!";
        }

        treeInput.value = "";
        updateTree();
    });
}

// Search
if (treeSearch) {
    treeSearch.addEventListener("click", function () {
        const value = treeInput.value.trim();
        const number = Number(value);

        if (value === "" || !Number.isFinite(number)) {
            treeMessage.textContent = "Enter a valid number to search!";
            return;
        }

        let current = treeRoot;

        while (current !== null) {
            if (current.value === number) {
                treeMessage.textContent = number + " was found!";
                return;
            }

            current = number < current.value
                ? current.left
                : current.right;
        }

        treeMessage.textContent = number + " was not found.";
    });
}

// Clear
if (treeClear) {
    treeClear.addEventListener("click", function () {
        treeRoot = null;
        updateTree();
        treeMessage.textContent = "Tree cleared!";
    });
}
// ---------- GRAPH VISUALIZER ----------

const graph = {};

const graphNodeInput = document.getElementById("graph-node-input");
const graphEdgeInput = document.getElementById("graph-edge-input");
const graphAddNode = document.getElementById("graph-add-node");
const graphSearchNode = document.getElementById("graph-search-node");
const graphAddEdge = document.getElementById("graph-add-edge");
const graphClear = document.getElementById("graph-clear");
const graphVisualization = document.getElementById("graph-visualization");
const graphMessage = document.getElementById("graph-message");

// Display Graph
function renderGraph() {
    if (!graphVisualization) return;

    const nodes = Object.keys(graph);

    if (nodes.length === 0) {
        graphVisualization.innerHTML = "<p>Graph is empty</p>";
        return;
    }

    let output = "";

    nodes.forEach(function (node) {
        output += `
            <div class="stack-item">
                <strong>${escapeHTML(node)}</strong>
                <p>Connected to: ${
                    graph[node].length
                        ? graph[node].map(escapeHTML).join(", ")
                        : "None"
                }</p>
            </div>
        `;
    });

    graphVisualization.innerHTML = output;
}

// Add Node
if (graphAddNode) {
    graphAddNode.addEventListener("click", function () {
        const node = graphNodeInput.value.trim();

        if (node === "") {
            graphMessage.textContent = "Enter a node name!";
            return;
        }

        if (Object.prototype.hasOwnProperty.call(graph, node)) {
            graphMessage.textContent = "Node already exists!";
            return;
        }

        graph[node] = [];
        graphNodeInput.value = "";

        graphMessage.textContent = node + " was added!";
        renderGraph();
    });
}

// Add Edge
if (graphAddEdge) {
    graphAddEdge.addEventListener("click", function () {
        const values = graphEdgeInput.value.split(",");

        if (values.length !== 2) {
            graphMessage.textContent = "Enter two nodes like A,B";
            return;
        }

        const first = values[0].trim();
        const second = values[1].trim();

        if (
            first === "" ||
            second === "" ||
            !Object.prototype.hasOwnProperty.call(graph, first) ||
            !Object.prototype.hasOwnProperty.call(graph, second)
        ) {
            graphMessage.textContent = "Both nodes must exist first!";
            return;
        }

        if (first === second) {
            graphMessage.textContent = "Choose two different nodes!";
            return;
        }

        if (!graph[first].includes(second)) {
            graph[first].push(second);
            graph[second].push(first);
        }

        graphEdgeInput.value = "";
        graphMessage.textContent = first + " connected to " + second;
        renderGraph();
    });
}

// Search Node
if (graphSearchNode) {
    graphSearchNode.addEventListener("click", function () {
        const node = graphNodeInput.value.trim();

        if (node === "") {
            graphMessage.textContent = "Enter a node to search!";
            return;
        }

        if (Object.prototype.hasOwnProperty.call(graph, node)) {
            graphMessage.textContent = node + " was found!";
        } else {
            graphMessage.textContent = node + " was not found.";
        }
    });
}

// Clear Graph
if (graphClear) {
    graphClear.addEventListener("click", function () {
        Object.keys(graph).forEach(function (node) {
            delete graph[node];
        });

        renderGraph();
        graphMessage.textContent = "Graph cleared!";
    });
}
// ---------- HEAP VISUALIZER ----------

const minHeap = [];

const heapInput = document.getElementById("heap-input");
const heapAdd = document.getElementById("heap-add");
const heapRemove = document.getElementById("heap-remove");
const heapClear = document.getElementById("heap-clear");
const heapVisualization = document.getElementById("heap-visualization");
const heapMessage = document.getElementById("heap-message");

// Insert value into Min Heap
function insertHeap(value) {
    minHeap.push(value);

    let index = minHeap.length - 1;

    while (index > 0) {
        const parent = Math.floor((index - 1) / 2);

        if (minHeap[parent] <= minHeap[index]) {
            break;
        }

        [minHeap[parent], minHeap[index]] =
            [minHeap[index], minHeap[parent]];

        index = parent;
    }
}

// Remove minimum value
function removeMinHeap() {
    if (minHeap.length === 0) return null;

    const min = minHeap[0];
    const last = minHeap.pop();

    if (minHeap.length > 0) {
        minHeap[0] = last;

        let index = 0;

        while (true) {
            const left = 2 * index + 1;
            const right = 2 * index + 2;
            let smallest = index;

            if (
                left < minHeap.length &&
                minHeap[left] < minHeap[smallest]
            ) {
                smallest = left;
            }

            if (
                right < minHeap.length &&
                minHeap[right] < minHeap[smallest]
            ) {
                smallest = right;
            }

            if (smallest === index) break;

            [minHeap[index], minHeap[smallest]] =
                [minHeap[smallest], minHeap[index]];

            index = smallest;
        }
    }

    return min;
}

// Display Heap
function renderHeap() {
    if (!heapVisualization) return;

    if (minHeap.length === 0) {
        heapVisualization.innerHTML = "<p>Heap is empty</p>";
        return;
    }

    heapVisualization.innerHTML = minHeap.map(function (value, index) {
        return `
            <div class="stack-item">
                ${index === 0 ? "MIN → " : ""}
                ${value}
            </div>
        `;
    }).join("");
}

// Insert Button
if (heapAdd) {
    heapAdd.addEventListener("click", function () {
        const value = heapInput.value.trim();
        const number = Number(value);

        if (value === "" || !Number.isFinite(number)) {
            heapMessage.textContent = "Enter a valid number!";
            return;
        }

        insertHeap(number);
        heapInput.value = "";

        heapMessage.textContent = number + " was inserted!";
        renderHeap();
    });
}

// Remove Min Button
if (heapRemove) {
    heapRemove.addEventListener("click", function () {
        if (minHeap.length === 0) {
            heapMessage.textContent = "Heap is empty!";
            return;
        }

        const removed = removeMinHeap();

        heapMessage.textContent =
            removed + " was removed from the Heap.";

        renderHeap();
    });
}

// Clear Button
if (heapClear) {
    heapClear.addEventListener("click", function () {
        minHeap.length = 0;

        renderHeap();
        heapMessage.textContent = "Heap cleared!";
    });
}