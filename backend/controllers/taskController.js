const Task = require("../models/Task");
const User = require("../models/User");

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

    // Assign task to all regular users
    if (assignedTo === "all") {
      const allUsers = await User.find({ role: "user" }).select("_id");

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

    // Assign task to one specific user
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
