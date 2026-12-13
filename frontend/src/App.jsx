
import { useEffect, useState } from "react";
import "./App.css";

const API = import.meta.env.VITE_API_URL;

function App() {
  const [user, setUser] = useState(
    JSON.parse(localStorage.getItem("user")) || null
  );

  const [token, setToken] = useState(
    localStorage.getItem("token") || ""
  );

  const [isLogin, setIsLogin] = useState(true);
  const [loginMode, setLoginMode] = useState("admin");
  const [activePage, setActivePage] = useState("dashboard");

  const [tasks, setTasks] = useState([]);
  const [users, setUsers] = useState([]);

  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");

  const [editingId, setEditingId] = useState(null);
  const [message, setMessage] = useState("");

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: ""
  });

  const [taskForm, setTaskForm] = useState({
    title: "",
    description: "",
    assignedTo: "",
    priority: "Medium",
    dueDate: ""
  });

  const [userForm, setUserForm] = useState({
    name: "",
    email: "",
    password: ""
  });

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: ""
  });

  // Common API request function
  const request = async (url, options = {}) => {
    const response = await fetch(`${API}${url}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers
      }
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Something went wrong");
    }

    return data;
  };

  // Load tasks and users
  const loadData = async () => {
    try {
      const taskData = await request("/api/tasks");
      setTasks(taskData);

      if (user?.role === "admin") {
        const userData = await request("/api/tasks/users");
        setUsers(userData);
      }
    } catch (error) {
      setMessage(error.message);
    }
  };

  useEffect(() => {
    if (user && token) {
      loadData();
    }
  }, [user, token]);

  // Login and Admin registration
  const handleAuth = async (e) => {
    e.preventDefault();
    setMessage("");

    try {
      const endpoint = isLogin
        ? "/api/auth/login"
        : "/api/auth/register";

      const data = await request(endpoint, {
        method: "POST",
        body: JSON.stringify(form)
      });

      if (isLogin) {
  if (data.user.role !== loginMode) {
    throw new Error(
      loginMode === "admin"
        ? "Please use the User Login option to access your account."
        : "Please use the Admin Login option to access your account."
    );
  }

  localStorage.setItem("token", data.token);
  localStorage.setItem("user", JSON.stringify(data.user));

  setToken(data.token);
  setUser(data.user);
  setActivePage("dashboard");
  setMessage("");
} else {
  setMessage("Admin registered successfully. Please login.");
  setIsLogin(true);
  setLoginMode("admin");

  setForm({
    name: "",
    email: "",
    password: ""
  });
}
    } catch (error) {
      setMessage(error.message);
    }
  };

  // Admin creates a regular User
  const handleAddUser = async (e) => {
    e.preventDefault();
    setMessage("");

    try {
      await request("/api/auth/users", {
        method: "POST",
        body: JSON.stringify(userForm)
      });

      setUserForm({
        name: "",
        email: "",
        password: ""
      });

      setMessage("User added successfully.");
      await loadData();
    } catch (error) {
      setMessage(error.message);
    }
  };

  // Create or update task
  const handleTaskSubmit = async (e) => {
    e.preventDefault();
    setMessage("");

    try {
      if (editingId) {
        await request(`/api/tasks/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(taskForm)
        });

        setMessage("Task updated successfully.");
      } else {
        await request("/api/tasks", {
          method: "POST",
          body: JSON.stringify(taskForm)
        });

        setMessage("Task assigned successfully.");
      }

      resetTaskForm();
      await loadData();
    } catch (error) {
      setMessage(error.message);
    }
  };

  const resetTaskForm = () => {
    setTaskForm({
      title: "",
      description: "",
      assignedTo: "",
      priority: "Medium",
      dueDate: ""
    });

    setEditingId(null);
  };

  const editTask = (task) => {
    setEditingId(task._id);

    setTaskForm({
      title: task.title,
      description: task.description || "",
      assignedTo: task.assignedTo?._id || "",
      priority: task.priority || "Medium",
      dueDate: task.dueDate
        ? String(task.dueDate).slice(0, 10)
        : ""
    });

    setActivePage("tasks");
    setMessage("");
  };

  // User updates task status
  const updateStatus = async (task) => {
    try {
      const newStatus =
        task.status === "Completed" ? "Pending" : "Completed";

      await request(`/api/tasks/${task._id}`, {
        method: "PUT",
        body: JSON.stringify({ status: newStatus })
      });

      setMessage("Task status updated.");
      await loadData();
    } catch (error) {
      setMessage(error.message);
    }
  };

  // Admin deletes task
  const deleteTask = async (id) => {
    if (!window.confirm("Are you sure you want to delete this task?")) {
      return;
    }

    try {
      await request(`/api/tasks/${id}`, {
        method: "DELETE"
      });

      setMessage("Task deleted successfully.");
      await loadData();
    } catch (error) {
      setMessage(error.message);
    }
  };

  // Optional password change
  const handleChangePassword = async (e) => {
    e.preventDefault();
    setMessage("");

    if (
      passwordForm.newPassword !== passwordForm.confirmPassword
    ) {
      setMessage("New password and confirm password do not match.");
      return;
    }

    try {
      const data = await request("/api/auth/change-password", {
        method: "PUT",
        body: JSON.stringify({
          currentPassword: passwordForm.currentPassword,
          newPassword: passwordForm.newPassword
        })
      });

      setMessage(data.message);

      setPasswordForm({
        currentPassword: "",
        newPassword: "",
        confirmPassword: ""
      });
    } catch (error) {
      setMessage(error.message);
    }
  };

  // Logout
  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setToken("");
    setUser(null);
    setTasks([]);
    setUsers([]);
    setMessage("");
    setActivePage("dashboard");
    setIsLogin(true);
  };

  // Task statistics
  const completed = tasks.filter(
    (task) => task.status === "Completed"
  ).length;

  const pending = tasks.length - completed;

  const completionRate = tasks.length
    ? Math.round((completed / tasks.length) * 100)
    : 0;

  const filteredTasks = tasks.filter((task) => {
    const matchesStatus =
      filter === "All" || task.status === filter;

    const matchesSearch =
      task.title?.toLowerCase().includes(search.toLowerCase());

    return matchesStatus && matchesSearch;
  });

  const sortedTasks = [...tasks].sort((a, b) => {
    return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
  });

  const upcomingTasks = [...tasks]
    .filter(
      (task) =>
        task.status !== "Completed" && task.dueDate
    )
    .sort(
      (a, b) => new Date(a.dueDate) - new Date(b.dueDate)
    )
    .slice(0, 5);

  const sortedUsers = [...users].sort((a, b) => {
    return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
  });

  const formatDate = (date) => {
    if (!date) return "Not set";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Not set";
    }

    return parsedDate.toLocaleDateString();
  };

  const navigate = (page) => {
    setActivePage(page);
    setMessage("");
  };

  const adminNavigation = [
    { id: "dashboard", label: "Dashboard", icon: "⌂" },
    { id: "tasks", label: "Manage Tasks", icon: "▤" },
    { id: "users", label: "Manage Users", icon: "♙" },
    { id: "addUser", label: "Add User", icon: "+" },
    { id: "settings", label: "Settings", icon: "⚙" }
  ];

  const userNavigation = [
    { id: "dashboard", label: "Dashboard", icon: "⌂" },
    { id: "myTasks", label: "My Tasks", icon: "▤" },
    { id: "schedule", label: "My Schedule", icon: "▦" },
    { id: "changePassword", label: "Change Password", icon: "♙" },
    { id: "settings", label: "Settings", icon: "⚙" }
  ];

  // Login and Admin registration screen
  if (!user) {
    return (
      <div className="auth-page">
        <form className="auth-card" onSubmit={handleAuth}>
          <h1>TaskFlow</h1>
          <p>Manage your tasks and daily schedule</p>

          <h2>
  {!isLogin
    ? "Create Admin Account"
    : loginMode === "admin"
    ? "Admin Login"
    : "User Login"}
</h2>

          {!isLogin && (
            <input
              placeholder="Full Name"
              value={form.name}
              onChange={(e) =>
                setForm({ ...form, name: e.target.value })
              }
              required
            />
          )}

          <input
            type="email"
            placeholder="Email Address"
            value={form.email}
            onChange={(e) =>
              setForm({ ...form, email: e.target.value })
            }
            required
          />

          <input
            type="password"
            placeholder="Password (minimum 6 characters)"
            value={form.password}
            onChange={(e) =>
              setForm({ ...form, password: e.target.value })
            }
            minLength={6}
            required
          />

          <button type="submit">
            {isLogin ? "Login" : "Register"}
          </button>

          {loginMode === "admin" && (
            <>
            <p>
              {isLogin
                ? "Don't have an account?"
                : "Already registered?"}

              <span
                  className="switch"
                  onClick={() => {
                    setIsLogin(!isLogin);
                    setMessage("");
                    setForm({ name: "", email: "", password: "" });
                }}
              >
                {isLogin ? " Register" : " Login"}
              </span>
            </p>

            <p>
              <span
                className="switch"
                onClick={() => {
                  setLoginMode("user");
                  setIsLogin(true);
                  setMessage("");
                  setForm({ name: "", email: "", password: "" });
                }}
              >   
              <span className="user-login-icon">👤</span>
                User 
              </span>
            </p>
           </>
          )}

          {loginMode === "user" && (
            <p>
              <span
                className="switch"
                onClick={() => {
                  setLoginMode("admin");
                  setIsLogin(true);
                  setMessage("");
                  setForm({
                      name: "",
                      email: "",
                      password: ""
                    });
                  }}
                >
                ← Go Back
              </span>
            </p>
          )}
          {message && <p className="message">{message}</p>}
        </form>
      </div>
    );
  }

  const navigation =
    user.role === "admin"
      ? adminNavigation
      : userNavigation;

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <h2>TaskFlow</h2>
          <span>Task Management</span>
        </div>

        <div className="sidebar-user">
          <div className="user-avatar">
            {user.name?.charAt(0).toUpperCase()}
          </div>

          <div>
            <strong>{user.name}</strong>
            <span>
              {user.role === "admin" ? "Administrator" : "User"}
            </span>
          </div>
        </div>

        <nav className="sidebar-nav">
          <p className="nav-heading">MENU</p>

          {navigation.map((item) => (
            <button
              key={item.id}
              className={`nav-item ${
                activePage === item.id ? "active" : ""
              }`}
              onClick={() => navigate(item.id)}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <button className="sidebar-logout" onClick={logout}>
          <span className="nav-icon">↪</span>
          Logout
        </button>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <h1>
              {activePage === "dashboard" && "Dashboard"}
              {activePage === "tasks" && "Manage Tasks"}
              {activePage === "users" && "Manage Users"}
              {activePage === "addUser" && "Add User"}
              {activePage === "myTasks" && "My Tasks"}
              {activePage === "schedule" && "My Schedule"}
              {activePage === "changePassword" && "Change Password"}
              {activePage === "settings" && "Settings"}
            </h1>

            <p>Welcome back, {user.name}</p>
          </div>

          <div className="topbar-role">
            {user.role === "admin" ? "Admin Portal" : "User Portal"}
          </div>
        </header>

        {message && (
          <div className="message-banner">
            {message}
            <button onClick={() => setMessage("")}>×</button>
          </div>
        )}

        {/* ADMIN DASHBOARD */}
        {user.role === "admin" && activePage === "dashboard" && (
          <>
            <section className="welcome-section">
              <div>
                <h2>Welcome to TaskFlow</h2>
                <p>Manage your team and keep track of tasks.</p>
              </div>

              <button onClick={() => navigate("tasks")}>
                + Assign New Task
              </button>
            </section>

            <section className="stats-grid">
              <div className="stat-card">
                <span className="stat-label">Total Users</span>
                <h2>{users.length}</h2>
                <span className="stat-note">Registered team members</span>
              </div>

              <div className="stat-card">
                <span className="stat-label">Total Tasks</span>
                <h2>{tasks.length}</h2>
                <span className="stat-note">Tasks assigned</span>
              </div>

              <div className="stat-card">
                <span className="stat-label">Pending Tasks</span>
                <h2>{pending}</h2>
                <span className="stat-note">Tasks in progress</span>
              </div>

              <div className="stat-card">
                <span className="stat-label">Completed Tasks</span>
                <h2>{completed}</h2>
                <span className="stat-note">Tasks completed</span>
              </div>
            </section>

            <section className="content-grid">
              <div className="panel">
                <div className="panel-heading">
                  <h2>Task Completion Overview</h2>
                  <span>{completionRate}%</span>
                </div>

                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{ width: `${completionRate}%` }}
                  />
                </div>

                <div className="progress-details">
                  <span>{completed} Completed</span>
                  <span>{pending} Pending</span>
                </div>
              </div>
            </section>

            <section className="content-grid">
              <div className="panel">
                <div className="panel-heading">
                  <h2>Recent Tasks</h2>
                  <button
                    className="text-button"
                    onClick={() => navigate("tasks")}
                  >
                    View All
                  </button>
                </div>

                {sortedTasks.slice(0, 5).length === 0 ? (
                  <p className="empty-state">No tasks assigned yet.</p>
                ) : (
                  <div className="table-wrapper">
                    <table>
                      <thead>
                        <tr>
                          <th>Task</th>
                          <th>Assigned To</th>
                          <th>Status</th>
                        </tr>
                      </thead>

                      <tbody>
                        {sortedTasks.slice(0, 5).map((task) => (
                          <tr key={task._id}>
                            <td>{task.title}</td>
                            <td>{task.assignedTo?.name || "User"}</td>
                            <td>
                              <span
                                className={`status ${task.status?.toLowerCase()}`}
                              >
                                {task.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="panel">
                <div className="panel-heading">
                  <h2>Recently Added Users</h2>
                  <button
                    className="text-button"
                    onClick={() => navigate("users")}
                  >
                    View All
                  </button>
                </div>

                {sortedUsers.slice(0, 5).length === 0 ? (
                  <p className="empty-state">No users added yet.</p>
                ) : (
                  <div className="recent-user-list">
                    {sortedUsers.slice(0, 5).map((person) => (
                      <div className="recent-user" key={person._id}>
                        <div className="user-avatar small">
                          {person.name?.charAt(0).toUpperCase()}
                        </div>

                        <div>
                          <strong>{person.name}</strong>
                          <span>{person.email}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </>
        )}

        {/* ADMIN MANAGE TASKS */}
        {user.role === "admin" && activePage === "tasks" && (
          <>
            <section className="panel">
              <h2>{editingId ? "Edit Task" : "Assign a New Task"}</h2>

              <form className="app-form" onSubmit={handleTaskSubmit}>
                <div className="form-group">
                  <label>Task Title</label>
                  <input
                    placeholder="Enter task title"
                    value={taskForm.title}
                    onChange={(e) =>
                      setTaskForm({
                        ...taskForm,
                        title: e.target.value
                      })
                    }
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Assign To</label>
                  <select
                    value={taskForm.assignedTo}
                    onChange={(e) =>
                      setTaskForm({
                        ...taskForm,
                        assignedTo: e.target.value
                      })
                    }
                    required
                  >
                    <option value="">Select User</option>

                    {users.map((person) => (
                      <option key={person._id} value={person._id}>
                        {person.name} ({person.email})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group full-width">
                  <label>Description</label>
                  <textarea
                    placeholder="Enter task description"
                    value={taskForm.description}
                    onChange={(e) =>
                      setTaskForm({
                        ...taskForm,
                        description: e.target.value
                      })
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Priority</label>
                  <select
                    value={taskForm.priority}
                    onChange={(e) =>
                      setTaskForm({
                        ...taskForm,
                        priority: e.target.value
                      })
                    }
                  >
                    <option>Low</option>
                    <option>Medium</option>
                    <option>High</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Due Date</label>
                  <input
                    type="date"
                    value={taskForm.dueDate}
                    onChange={(e) =>
                      setTaskForm({
                        ...taskForm,
                        dueDate: e.target.value
                      })
                    }
                  />
                </div>

                <div className="form-actions full-width">
                  <button type="submit">
                    {editingId ? "Update Task" : "Assign Task"}
                  </button>

                  {editingId && (
                    <button
                      type="button"
                      className="secondary-button"
                      onClick={resetTaskForm}
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </section>

            <section className="panel">
              <div className="panel-heading">
                <h2>All Assigned Tasks</h2>
                <span>{tasks.length} tasks</span>
              </div>

              <TaskFilters
                search={search}
                setSearch={setSearch}
                filter={filter}
                setFilter={setFilter}
              />

              <TaskList
                tasks={filteredTasks}
                isAdmin={true}
                onStatusChange={updateStatus}
                onEdit={editTask}
                onDelete={deleteTask}
                formatDate={formatDate}
              />
            </section>
          </>
        )}

        {/* ADMIN MANAGE USERS */}
        {user.role === "admin" && activePage === "users" && (
          <section className="panel">
            <div className="panel-heading">
              <h2>Manage Users</h2>
              <button onClick={() => navigate("addUser")}>
                + Add User
              </button>
            </div>

            {users.length === 0 ? (
              <p className="empty-state">No users have been added yet.</p>
            ) : (
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Role</th>
                    </tr>
                  </thead>

                  <tbody>
                    {users.map((person) => (
                      <tr key={person._id}>
                        <td>{person.name}</td>
                        <td>{person.email}</td>
                        <td>
                          <span className="role-tag">User</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* ADMIN ADD USER */}
        {user.role === "admin" && activePage === "addUser" && (
          <section className="panel form-panel">
            <h2>Create User Account</h2>
            <p className="panel-description">
              Add a user and provide them with their login credentials.
            </p>

            <form className="app-form single-column" onSubmit={handleAddUser}>
              <div className="form-group">
                <label>Full Name</label>
                <input
                  placeholder="Enter user's full name"
                  value={userForm.name}
                  onChange={(e) =>
                    setUserForm({
                      ...userForm,
                      name: e.target.value
                    })
                  }
                  required
                />
              </div>

              <div className="form-group">
                <label>Email Address</label>
                <input
                  type="email"
                  placeholder="Enter user's email"
                  value={userForm.email}
                  onChange={(e) =>
                    setUserForm({
                      ...userForm,
                      email: e.target.value
                    })
                  }
                  required
                />
              </div>

              <div className="form-group">
                <label>Password</label>
                <input
                  type="password"
                  placeholder="Create a password"
                  minLength={6}
                  value={userForm.password}
                  onChange={(e) =>
                    setUserForm({
                      ...userForm,
                      password: e.target.value
                    })
                  }
                  required
                />
              </div>

              <button type="submit">Create User</button>
            </form>
          </section>
        )}

        {/* USER DASHBOARD */}
        {user.role === "user" && activePage === "dashboard" && (
          <>
            <section className="welcome-section">
              <div>
                <h2>Your Tasks at a Glance</h2>
                <p>Keep track of your assigned work and deadlines.</p>
              </div>
            </section>

            <section className="stats-grid">
              <div className="stat-card">
                <span className="stat-label">My Tasks</span>
                <h2>{tasks.length}</h2>
                <span className="stat-note">Total assigned tasks</span>
              </div>

              <div className="stat-card">
                <span className="stat-label">Pending</span>
                <h2>{pending}</h2>
                <span className="stat-note">Tasks to complete</span>
              </div>

              <div className="stat-card">
                <span className="stat-label">Completed</span>
                <h2>{completed}</h2>
                <span className="stat-note">Tasks completed</span>
              </div>
            </section>

            <section className="panel">
              <div className="panel-heading">
                <h2>My Completion Progress</h2>
                <span>{completionRate}%</span>
              </div>

              <div className="progress-track">
                <div
                  className="progress-fill"
                  style={{ width: `${completionRate}%` }}
                />
              </div>

              <div className="progress-details">
                <span>{completed} Completed</span>
                <span>{pending} Pending</span>
              </div>
            </section>

            <section className="content-grid">
              <div className="panel">
                <div className="panel-heading">
                  <h2>Recently Assigned Tasks</h2>
                  <button
                    className="text-button"
                    onClick={() => navigate("myTasks")}
                  >
                    View All
                  </button>
                </div>

                {sortedTasks.slice(0, 5).length === 0 ? (
                  <p className="empty-state">You don't have any tasks yet.</p>
                ) : (
                  <TaskList
                    tasks={sortedTasks.slice(0, 5)}
                    isAdmin={false}
                    onStatusChange={updateStatus}
                    formatDate={formatDate}
                  />
                )}
              </div>

              <div className="panel">
                <h2>Upcoming Deadlines</h2>

                {upcomingTasks.length === 0 ? (
                  <p className="empty-state">No upcoming deadlines.</p>
                ) : (
                  <div className="deadline-list">
                    {upcomingTasks.map((task) => (
                      <div className="deadline-item" key={task._id}>
                        <strong>{task.title}</strong>
                        <span>Due: {formatDate(task.dueDate)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </>
        )}

        {/* USER MY TASKS */}
        {user.role === "user" && activePage === "myTasks" && (
          <section className="panel">
            <div className="panel-heading">
              <h2>My Assigned Tasks</h2>
              <span>{tasks.length} tasks</span>
            </div>

            <TaskFilters
              search={search}
              setSearch={setSearch}
              filter={filter}
              setFilter={setFilter}
            />

            <TaskList
              tasks={filteredTasks}
              isAdmin={false}
              onStatusChange={updateStatus}
              formatDate={formatDate}
            />
          </section>
        )}

        {/* USER SCHEDULE */}
        {user.role === "user" && activePage === "schedule" && (
          <section className="panel">
            <h2>My Schedule</h2>
            <p className="panel-description">
              Your assigned tasks arranged by their due dates.
            </p>

            {tasks.length === 0 ? (
              <p className="empty-state">No tasks scheduled yet.</p>
            ) : (
              <div className="schedule-list">
                {[...tasks]
                  .sort((a, b) => {
                    if (!a.dueDate) return 1;
                    if (!b.dueDate) return -1;
                    return new Date(a.dueDate) - new Date(b.dueDate);
                  })
                  .map((task) => (
                    <div className="schedule-item" key={task._id}>
                      <div className="schedule-date">
                        <span>{formatDate(task.dueDate)}</span>
                      </div>

                      <div className="schedule-info">
                        <h3>{task.title}</h3>
                        <p>{task.description || "No description provided."}</p>
                        <span className={`status ${task.status?.toLowerCase()}`}>
                          {task.status}
                        </span>
                      </div>

                      <span className={`priority ${task.priority?.toLowerCase()}`}>
                        {task.priority}
                      </span>
                    </div>
                  ))}
              </div>
            )}
          </section>
        )}

        {/* USER AND ADMIN CHANGE PASSWORD */}
        {activePage === "changePassword" && user.role === "user" && (
          <section className="panel form-panel">
            <h2>Change Password</h2>
            <p className="panel-description">
              Changing your password is optional.
            </p>

            <form
              className="app-form single-column"
              onSubmit={handleChangePassword}
            >
              <div className="form-group">
                <label>Current Password</label>
                <input
                  type="password"
                  value={passwordForm.currentPassword}
                  onChange={(e) =>
                    setPasswordForm({
                      ...passwordForm,
                      currentPassword: e.target.value
                    })
                  }
                  required
                />
              </div>

              <div className="form-group">
                <label>New Password</label>
                <input
                  type="password"
                  minLength={6}
                  value={passwordForm.newPassword}
                  onChange={(e) =>
                    setPasswordForm({
                      ...passwordForm,
                      newPassword: e.target.value
                    })
                  }
                  required
                />
              </div>

              <div className="form-group">
                <label>Confirm New Password</label>
                <input
                  type="password"
                  minLength={6}
                  value={passwordForm.confirmPassword}
                  onChange={(e) =>
                    setPasswordForm({
                      ...passwordForm,
                      confirmPassword: e.target.value
                    })
                  }
                  required
                />
              </div>

              <button type="submit">Update Password</button>
            </form>
          </section>
        )}

        {/* SETTINGS */}
        {activePage === "settings" && (
          <section className="panel settings-panel">
            <h2>Account Settings</h2>
            <p className="panel-description">
              Your account information.
            </p>

            <div className="settings-row">
              <span>Full Name</span>
              <strong>{user.name}</strong>
            </div>

            <div className="settings-row">
              <span>Email Address</span>
              <strong>{user.email}</strong>
            </div>

            <div className="settings-row">
              <span>Account Role</span>
              <strong>
                {user.role === "admin" ? "Administrator" : "User"}
              </strong>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

// Reusable task search and filter controls
function TaskFilters({ search, setSearch, filter, setFilter }) {
  return (
    <div className="filters">
      <input
        placeholder="Search tasks..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      <select
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
      >
        <option>All</option>
        <option>Pending</option>
        <option>Completed</option>
      </select>
    </div>
  );
}

// Reusable task list
function TaskList({
  tasks,
  isAdmin,
  onStatusChange,
  onEdit,
  onDelete,
  formatDate
}) {
  if (tasks.length === 0) {
    return <p className="empty-state">No tasks found.</p>;
  }

  return (
    <div className="task-list">
      {tasks.map((task) => (
        <div className="task-card" key={task._id}>
          <div className="task-information">
            <div className="task-title-row">
              <h3>{task.title}</h3>

              <span className={`status ${task.status?.toLowerCase()}`}>
                {task.status}
              </span>
            </div>

            <p>{task.description || "No description provided."}</p>

            <div className="task-meta">
              <span>Priority: {task.priority}</span>
              <span>Due: {formatDate(task.dueDate)}</span>

              {isAdmin && (
                <span>
                  Assigned to: {task.assignedTo?.name || "User"}
                </span>
              )}
            </div>
          </div>

          <div className="task-actions">
            <button onClick={() => onStatusChange(task)}>
              {task.status === "Completed"
                ? "Mark Pending"
                : "Complete"}
            </button>

            {isAdmin && (
              <>
                <button
                  className="secondary-button"
                  onClick={() => onEdit(task)}
                >
                  Edit
                </button>

                <button
                  className="delete-button"
                  onClick={() => onDelete(task._id)}
                >
                  Delete
                </button>
              </>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

export default App;
