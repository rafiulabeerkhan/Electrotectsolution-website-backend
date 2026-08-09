const userService = require('../services/user.service');
const db = require('../config/database');

/**
 * Get all users
 */
const getAllUsers = async (req, res, next) => {
  try {
    const query = `SELECT id, name, email, role, designation, phone_number, signature_photo, created_at FROM users ORDER BY created_at DESC;`;
    const { rows } = await db.query(query);

    res.status(200).json({
      success: true,
      data: rows,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Create a new user (Admin only)
 */
const createUser = async (req, res, next) => {
  try {
    const { name, email, password, role, designation, phone_number } = req.body;
    let signature_photo = null;

    if (req.file) {
      signature_photo = `/uploads/${req.file.filename}`;
    }

    // Check if user exists
    const existingUser = await userService.findUserByEmail(email);
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User already exists with this email',
      });
    }

    // Determine the role to assign (defaulting to MANAGER if not specified but allowed)
    // As per requirement, admin can choose role
    const assignedRole = role || 'MANAGER';

    const newUser = await userService.createUser({
      name,
      email,
      password,
      role: assignedRole,
      designation,
      phone_number,
      signature_photo,
    });

    res.status(201).json({
      success: true,
      message: 'User created successfully',
      data: newUser,
    });
  } catch (error) {
    next(error);
  }
};

const getUserById = async (req, res, next) => {
  try {
    const user = await userService.findUserById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    res.status(200).json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
};

const updateUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, role, designation, phone_number, password } = req.body;
    let signature_photo = null;

    if (req.file) {
      signature_photo = `/uploads/${req.file.filename}`;
    }

    const existingUser = await userService.findUserById(id);
    if (!existingUser) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (!req.file) {
      signature_photo = existingUser.signature_photo;
    }

    let updatePayload = {};

    if (existingUser.role === 'ADMIN') {
      updatePayload = {
        name: name || existingUser.name,
        role: existingUser.role,
        designation: existingUser.designation,
        phone_number: existingUser.phone_number,
        signature_photo: signature_photo,
        password: null 
      };
    } else {
      updatePayload = {
        name: name || existingUser.name,
        role: role || existingUser.role,
        designation: designation !== undefined ? designation : existingUser.designation,
        phone_number: phone_number !== undefined ? phone_number : existingUser.phone_number,
        signature_photo,
        password
      };
    }

    const updatedUser = await userService.updateUser(id, updatePayload);

    res.status(200).json({
      success: true,
      message: 'User updated successfully',
      data: updatedUser,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllUsers,
  createUser,
  getUserById,
  updateUser,
};
