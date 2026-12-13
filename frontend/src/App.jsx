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
  const [tasks, setTasks] = useState([]);
  const [users, setUsers] = useState([]);
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState(null);

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "user"
  });

  const [taskForm, setTaskForm] = useState({
    title: "",
    description: "",
    assignedTo: "",
    priority: "Medium",
    dueDate: ""
  });

  const [message, setMessage] = useState("");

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

  const loadData = async () => {
    try {
      const taskData = await request("/api/tasks");
      setTasks(taskData);

      if (user.role === "admin") {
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

  const handleAuth = async (e) => {
    e.preventDefault();
    setMessage("");

    try {
      const endpoint = isLogin ? "/api/auth/login" : "/api/auth/register";

      const data = await request(endpoint, {
        method: "POST",
        body: JSON.stringify(form)
      });

      if (isLogin) {
        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));

        setToken(data.token);
        setUser(data.user);
      } else {
        setMessage("Registration successful! Please login.");
        setIsLogin(true);
      }
    } catch (error) {
      setMessage(error.message);
    }
  };

  const handleTaskSubmit = async (e) => {
    e.preventDefault();

    try {
      if (editingId) {
        await request(`/api/tasks/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(taskForm)
        });

        setMessage("Task updated successfully");
      } else {
        await request("/api/tasks", {
          method: "POST",
          body: JSON.stringify(taskForm)
        });

        setMessage("Task created successfully");
      }

      resetTaskForm();
      loadData();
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
      priority: task.priority,
      dueDate: task.dueDate || ""
    });
  };

  const updateStatus = async (task) => {
    try {
      const newStatus =
        task.status === "Completed" ? "Pending" : "Completed";

      await request(`/api/tasks/${task._id}`, {
        method: "PUT",
        body: JSON.stringify({ status: newStatus })
      });

      loadData();
    } catch (error) {
      setMessage(error.message);
    }
  };

  const deleteTask = async (id) => {
    if (!window.confirm("Are you sure you want to delete this task?")) {
      return;
    }

    try {
      await request(`/api/tasks/${id}`, {
        method: "DELETE"
      });

      setMessage("Task deleted successfully");
      loadData();
    } catch (error) {
      setMessage(error.message);
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setToken("");
    setUser(null);
    setTasks([]);
    setUsers([]);
    setMessage("");
  };

  const filteredTasks = tasks.filter((task) => {
    const matchesStatus =
      filter === "All" || task.status === filter;

    const matchesSearch =
      task.title.toLowerCase().includes(search.toLowerCase());

    return matchesStatus && matchesSearch;
  });

  const completed = tasks.filter(
    (task) => task.status === "Completed"
  ).length;

  const pending = tasks.length - completed;

  if (!user) {
    return (
      <div className="auth-page">
        <form className="auth-card" onSubmit={handleAuth}>
          <h1>TaskFlow</h1>
          <p>Manage your tasks and daily schedule</p>

          <h2>{isLogin ? "Welcome Back" : "Create Account"}</h2>

          {!isLogin && (
            <>
              <input
                placeholder="Full Name"
                value={form.name}
                onChange={(e) =>
                  setForm({ ...form, name: e.target.value })
                }
                required
              />

              <select
                value={form.role}
                onChange={(e) =>
                  setForm({ ...form, role: e.target.value })
                }
              >
                <option value="user">User / Assignee</option>
                <option value="admin">Admin / Assignor</option>
              </select>
            </>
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

          <p>
            {isLogin ? "Don't have an account?" : "Already registered?"}
            <span
              className="switch"
              onClick={() => setIsLogin(!isLogin)}
            >
              {isLogin ? " Register" : " Login"}
            </span>
          </p>

          {message && <p className="message">{message}</p>}
        </form>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <header>
        <div>
          <h1>TaskFlow</h1>
          <p>Welcome, {user.name}</p>
          <span className="role">{user.role}</span>
        </div>

        <button className="logout" onClick={logout}>
          Logout
        </button>
      </header>

      {message && <p className="message">{message}</p>}

      <section className="stats">
        <div className="stat-card">
          <h3>Total Tasks</h3>
          <h2>{tasks.length}</h2>
        </div>

        <div className="stat-card">
          <h3>Pending</h3>
          <h2>{pending}</h2>
        </div>

        <div className="stat-card">
          <h3>Completed</h3>
          <h2>{completed}</h2>
        </div>
      </section>

      {user.role === "admin" && (
        <section className="task-form">
          <h2>{editingId ? "Edit Task" : "Assign New Task"}</h2>

          <form onSubmit={handleTaskSubmit}>
            <input
              placeholder="Task Title"
              value={taskForm.title}
              onChange={(e) =>
                setTaskForm({ ...taskForm, title: e.target.value })
              }
              required
            />

            <textarea
              placeholder="Task Description"
              value={taskForm.description}
              onChange={(e) =>
                setTaskForm({
                  ...taskForm,
                  description: e.target.value
                })
              }
            />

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

            <button type="submit">
              {editingId ? "Update Task" : "Assign Task"}
            </button>

            {editingId && (
              <button type="button" className="cancel" onClick={resetTaskForm}>
                Cancel
              </button>
            )}
          </form>
        </section>
      )}

      <section className="task-section">
        <h2>{user.role === "admin" ? "Assigned Tasks" : "My Schedule"}</h2>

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

        <div className="task-list">
          {filteredTasks.map((task) => (
            <div className="task-card" key={task._id}>
              <div>
                <h3>{task.title}</h3>
                <p>{task.description}</p>
                <p>Priority: {task.priority}</p>
                <p>Due Date: {task.dueDate || "Not set"}</p>

                {user.role === "admin" && (
                  <p>Assigned to: {task.assignedTo?.name}</p>
                )}

                <span className={`status ${task.status.toLowerCase()}`}>
                  {task.status}
                </span>
              </div>

              <div className="task-actions">
                <button onClick={() => updateStatus(task)}>
                  {task.status === "Completed" ? "Mark Pending" : "Complete"}
                </button>

                {user.role === "admin" && (
                  <>
                    <button onClick={() => editTask(task)}>
                      Edit
                    </button>

                    <button
                      className="delete"
                      onClick={() => deleteTask(task._id)}
                    >
                      Delete
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}

          {filteredTasks.length === 0 && <p>No tasks found.</p>}
        </div>
      </section>
    </div>
  );
}

export default App;