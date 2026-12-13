
const express = require("express");
const router = express.Router();

const {
  registerAdmin,
  createUser,
  login,
  changePassword
} = require("../controllers/authController");

const auth = require("../middleware/auth");

router.post("/register", registerAdmin);
router.post("/login", login);
router.post("/users", auth, createUser);
router.put("/change-password", auth, changePassword);

module.exports = router;
