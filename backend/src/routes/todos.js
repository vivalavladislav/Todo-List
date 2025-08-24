const express = require('express');
const router = express.Router();
const { getAllTodos, getTodoById, createTodo, updateTodo, deleteTodo } = require('../controllers/todos');

// Get all todos
router.get('/', getAllTodos);

// Get todo by ID
router.get('/:id', getTodoById);

// Create new todo
router.post('/', createTodo);

// Update todo
router.put('/:id', updateTodo);

// Delete todo
router.delete('/:id', deleteTodo);

module.exports = router;
