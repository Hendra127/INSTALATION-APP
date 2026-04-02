// Task Model Schema
// This defines the structure of a Task document
// In production, this would be a Mongoose/Sequelize model

class Task {
  constructor({ id, title, description, status, priority, assignee, location, createdAt, updatedAt }) {
    this.id = id;
    this.title = title || '';
    this.description = description || '';
    this.status = status || 'all'; // 'progress', 'approval', 'all'
    this.priority = priority || 'medium'; // 'low', 'medium', 'high'
    this.assignee = assignee || 'Unassigned';
    this.location = location || { lat: 0, lng: 0, name: 'Unknown' };
    this.createdAt = createdAt || new Date().toISOString();
    this.updatedAt = updatedAt || new Date().toISOString();
  }

  validate() {
    const errors = [];
    if (!this.title || this.title.trim() === '') {
      errors.push('Title is required');
    }
    if (!['progress', 'approval', 'all'].includes(this.status)) {
      errors.push('Invalid status. Must be: progress, approval, or all');
    }
    if (!['low', 'medium', 'high'].includes(this.priority)) {
      errors.push('Invalid priority. Must be: low, medium, or high');
    }
    return errors;
  }

  toJSON() {
    return {
      id: this.id,
      title: this.title,
      description: this.description,
      status: this.status,
      priority: this.priority,
      assignee: this.assignee,
      location: this.location,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }
}

module.exports = Task;
