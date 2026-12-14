const express = require('express');
const mongoose = require('mongoose');
const app = express();

app.use(express.urlencoded({ extended: true }));

// Connects to the exact DB & collection shown in Compass: taskdb -> tasks
mongoose.connect('mongodb://127.0.0.1:27017/taskdb')
  .then(() => console.log('Connected to MongoDB: taskdb'))
  .catch(err => console.error('DB Error:', err.message));

const taskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    description: { type: String, default: '' },
    status: { type: String, default: 'Pending' }, // Pending, In Progress, Completed
    priority: { type: String, default: 'Medium' }, // Low, Medium, High
    dueDate: { type: Date, default: () => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) }
  },
  { timestamps: true }
);

const Task = mongoose.model('Task', taskSchema);

// Home Page
app.get('/', async (req, res) => {
  const tasks = await Task.find().sort({ createdAt: -1 });
  const list = tasks.map(t => {
    const isDone = t.status === 'Completed';
    return `
      <li style="margin-bottom: 10px;">
        <span style="text-decoration:${isDone ? 'line-through' : 'none'}">
          <strong>${t.title}</strong> — [${t.status}] (${t.priority})
        </span>
        ${t.description ? `<br><small>${t.description}</small>` : ''}
        <br>
        <a href="/toggle/${t._id}">[${isDone ? 'Undo' : 'Done'}]</a>
        <a href="/delete/${t._id}">[Delete]</a>
      </li>
    `;
  }).join('');

  res.send(`
    <h2>Simple Task Manager</h2>
    <form action="/add" method="POST">
      <input name="title" placeholder="Task title..." required />
      <input name="description" placeholder="Description (optional)" />
      <select name="priority">
        <option value="Low">Low</option>
        <option value="Medium" selected>Medium</option>
        <option value="High">High</option>
      </select>
      <button type="submit">Add</button>
    </form>
    <ul>${list}</ul>
  `);
});

// Add Task
app.post('/add', async (req, res) => {
  await Task.create({
    title: req.body.title,
    description: req.body.description || '',
    priority: req.body.priority || 'Medium',
    status: 'Pending'
  });
  res.redirect('/');
});

// Toggle Status (Pending <-> Completed)
app.get('/toggle/:id', async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (task) {
    task.status = task.status === 'Completed' ? 'Pending' : 'Completed';
    await task.save();
  }
  res.redirect('/');
});

// Delete Task
app.get('/delete/:id', async (req, res) => {
  await Task.findByIdAndDelete(req.params.id);
  res.redirect('/');
});

app.listen(3000, () => console.log('Open http://localhost:3000'));