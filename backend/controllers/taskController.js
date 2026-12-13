
const Task = require("../models/Task");
const User = require("../models/User");

// Get tasks
const getTasks = async (req, res) => {
  try {
    let tasks;

    if (req.user.role === "admin") {
      tasks = await Task.find({
        assignedBy: req.user.id
      })
        .populate("assignedTo", "name email")
        .sort({ createdAt: -1 });
    } else {
      tasks = await Task.find({
        assignedTo: req.user.id
      })
        .populate("assignedBy", "name email")
        .sort({ createdAt: -1 });
    }

    res.json(tasks);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Create and assign tasks
const createTask = async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({
        message: "Only admins can assign tasks"
      });
    }

    const {
      title,
      description,
      assignedTo,
      priority,
      dueDate
    } = req.body;

    if (!title || !assignedTo) {
      return res.status(400).json({
        message: "Task title and assigned user are required"
      });
    }

    const taskDetails = {
      title,
      description,
      assignedBy: req.user.id,
      priority: priority || "Medium",
      dueDate: dueDate || undefined,
      status: "Pending"
    };

    // Assign to all regular users
    if (assignedTo === "all") {
      const allUsers = await User.find({
        role: "user"
      }).select("_id");

      if (allUsers.length === 0) {
        return res.status(400).json({
          message: "No users available to assign tasks"
        });
      }

      const tasks = await Task.insertMany(
        allUsers.map((person) => ({
          ...taskDetails,
          assignedTo: person._id
        }))
      );

      return res.status(201).json({
        message: "Task assigned to all users successfully",
        tasks
      });
    }

    // Assign to one regular user
    const selectedUser = await User.findOne({
      _id: assignedTo,
      role: "user"
    });

    if (!selectedUser) {
      return res.status(404).json({
        message: "Selected user not found"
      });
    }

    const task = await Task.create({
      ...taskDetails,
      assignedTo: selectedUser._id
    });

    res.status(201).json(task);
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

// Update task
const updateTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({
        message: "Task not found"
      });
    }

    if (req.user.role === "admin") {
      if (task.assignedBy.toString() !== req.user.id) {
        return res.status(403).json({
          message: "You cannot update this task"
        });
      }

      const {
        title,
        description,
        assignedTo,
        priority,
        dueDate,
        status
      } = req.body;

      if (title !== undefined) task.title = title;
      if (description !== undefined) task.description = description;
      if (priority !== undefined) task.priority = priority;
      if (dueDate !== undefined) task.dueDate = dueDate;
      if (status !== undefined) task.status = status;

      if (assignedTo !== undefined) {
        if (assignedTo === "all") {
          return res.status(400).json({
            message: "Use task assignment to assign to all users"
          });
        }

        const selectedUser = await User.findOne({
          _id: assignedTo,
          role: "user"
        });

        if (!selectedUser) {
          return res.status(404).json({
            message: "Selected user not found"
          });
        }

        task.assignedTo = selectedUser._id;
      }
    } else {
      if (task.assignedTo.toString() !== req.user.id) {
        return res.status(403).json({
          message: "You cannot update this task"
        });
      }

      if (
        !req.body.status ||
        Object.keys(req.body).some((key) => key !== "status")
      ) {
        return res.status(403).json({
          message: "Users can only update task status"
        });
      }

      if (!["Pending", "Completed"].includes(req.body.status)) {
        return res.status(400).json({
          message: "Invalid task status"
        });
      }

      task.status = req.body.status;
    }

    await task.save();

    const updatedTask = await Task.findById(task._id)
      .populate("assignedTo", "name email");

    res.json(updatedTask);
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

// Delete task
const deleteTask = async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({
        message: "Only admins can delete tasks"
      });
    }

    const task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({
        message: "Task not found"
      });
    }

    if (task.assignedBy.toString() !== req.user.id) {
      return res.status(403).json({
        message: "You cannot delete this task"
      });
    }

    await task.deleteOne();

    res.json({
      message: "Task deleted successfully"
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

// Get regular users for Admin
const getUsers = async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({
        message: "Only admins can view users"
      });
    }

    const users = await User.find({
      role: "user"
    })
      .select("-password")
      .sort({ createdAt: -1 });

    res.json(users);
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

module.exports = {
  getTasks,
  createTask,
  updateTask,
  deleteTask,
  getUsers
};
