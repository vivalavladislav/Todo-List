// In-memory storage for todos (replace with database in production)
let todos = [];

// Get all todos
const getAllTodos = (req, res) => {
    res.json(todos);
};

// Get todo by ID
const getTodoById = (req, res) => {
    const todo = todos.find(t => t.id === req.params.id);
    if (!todo) {
        return res.status(404).json({ message: 'Todo not found' });
    }
    res.json(todo);
};

// Create new todo
const createTodo = (req, res) => {
    const { title, description } = req.body;
    const newTodo = {
        id: Date.now().toString(),
        title,
        description,
        completed: false,
        createdAt: new Date()
    };
    todos.push(newTodo);
    res.status(201).json(newTodo);
};

// Update todo
const updateTodo = (req, res) => {
    const { id } = req.params;
    const index = todos.findIndex(t => t.id === id);
    if (index === -1) {
        return res.status(404).json({ message: 'Todo not found' });
    }
    todos[index] = { ...todos[index], ...req.body };
    res.json(todos[index]);
};

// Delete todo
const deleteTodo = (req, res) => {
    const { id } = req.params;
    const index = todos.findIndex(t => t.id === id);
    if (index === -1) {
        return res.status(404).json({ message: 'Todo not found' });
    }
    todos = todos.filter(t => t.id !== id);
    res.status(204).send();
};

module.exports = {
    getAllTodos,
    getTodoById,
    createTodo,
    updateTodo,
    deleteTodo
};
