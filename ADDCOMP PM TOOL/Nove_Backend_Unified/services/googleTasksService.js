const { google } = require('googleapis');

class GoogleTasksService {
  constructor(auth) {
    this.tasks = google.tasks({ version: 'v1', auth });
  }

  async listTaskLists(pageSize = 100, pageToken = null) {
    try {
      const params = { maxResults: pageSize };
      if (pageToken) {
        params.pageToken = pageToken;
      }

      const response = await this.tasks.tasklists.list(params);
      console.log(`📋 [GOOGLE TASKS] Listed ${response.data.items?.length || 0} task lists`);
      
      return {
        taskLists: response.data.items || [],
        nextPageToken: response.data.nextPageToken
      };
    } catch (error) {
      console.error('❌ [GOOGLE TASKS] Error listing task lists:', error.message);
      throw error;
    }
  }

  async getTaskList(taskListId) {
    try {
      const response = await this.tasks.tasklists.get({
        tasklist: taskListId
      });
      console.log(`✅ [GOOGLE TASKS] Retrieved task list: ${response.data.title}`);
      return response.data;
    } catch (error) {
      console.error('❌ [GOOGLE TASKS] Error getting task list:', error.message);
      throw error;
    }
  }

  async createTaskList(title) {
    try {
      const response = await this.tasks.tasklists.insert({
        requestBody: { title }
      });
      console.log(`✅ [GOOGLE TASKS] Created task list: ${response.data.title}`);
      return response.data;
    } catch (error) {
      console.error('❌ [GOOGLE TASKS] Error creating task list:', error.message);
      throw error;
    }
  }

  async updateTaskList(taskListId, title) {
    try {
      const response = await this.tasks.tasklists.update({
        tasklist: taskListId,
        requestBody: { id: taskListId, title }
      });
      console.log(`✅ [GOOGLE TASKS] Updated task list: ${response.data.title}`);
      return response.data;
    } catch (error) {
      console.error('❌ [GOOGLE TASKS] Error updating task list:', error.message);
      throw error;
    }
  }

  async deleteTaskList(taskListId) {
    try {
      await this.tasks.tasklists.delete({
        tasklist: taskListId
      });
      console.log(`✅ [GOOGLE TASKS] Deleted task list: ${taskListId}`);
      return true;
    } catch (error) {
      console.error('❌ [GOOGLE TASKS] Error deleting task list:', error.message);
      throw error;
    }
  }

  async listTasks(taskListId, options = {}) {
    try {
      const params = {
        tasklist: taskListId,
        showCompleted: options.showCompleted ?? true,
        showHidden: options.showHidden ?? false,
        maxResults: options.maxResults ?? 100
      };

      if (options.pageToken) {
        params.pageToken = options.pageToken;
      }

      if (options.dueMin) {
        params.dueMin = new Date(options.dueMin).toISOString();
      }

      if (options.dueMax) {
        params.dueMax = new Date(options.dueMax).toISOString();
      }

      if (options.updatedMin) {
        params.updatedMin = new Date(options.updatedMin).toISOString();
      }

      const response = await this.tasks.tasks.list(params);
      console.log(`📋 [GOOGLE TASKS] Listed ${response.data.items?.length || 0} tasks`);
      
      return {
        tasks: response.data.items || [],
        nextPageToken: response.data.nextPageToken
      };
    } catch (error) {
      console.error('❌ [GOOGLE TASKS] Error listing tasks:', error.message);
      throw error;
    }
  }

  async getTask(taskListId, taskId) {
    try {
      const response = await this.tasks.tasks.get({
        tasklist: taskListId,
        task: taskId
      });
      console.log(`✅ [GOOGLE TASKS] Retrieved task: ${response.data.title}`);
      return response.data;
    } catch (error) {
      console.error('❌ [GOOGLE TASKS] Error getting task:', error.message);
      throw error;
    }
  }

  async createTask(taskListId, task) {
    try {
      const taskBody = {
        title: task.title,
        notes: task.notes || null,
        status: 'needsAction'
      };

      if (task.dueDate) {
        taskBody.due = new Date(task.dueDate).toISOString();
      }

      if (task.parent) {
        taskBody.parent = task.parent;
      }

      const params = {
        tasklist: taskListId,
        requestBody: taskBody
      };

      if (task.previousTaskId) {
        params.previous = task.previousTaskId;
      }

      const response = await this.tasks.tasks.insert(params);
      console.log(`✅ [GOOGLE TASKS] Created task: ${response.data.title}`);
      return response.data;
    } catch (error) {
      console.error('❌ [GOOGLE TASKS] Error creating task:', error.message);
      throw error;
    }
  }

  async updateTask(taskListId, taskId, updates) {
    try {
      const existingTask = await this.getTask(taskListId, taskId);
      
      const taskBody = {
        id: taskId,
        title: updates.title ?? existingTask.title,
        notes: updates.notes !== undefined ? updates.notes : existingTask.notes,
        status: updates.status ?? existingTask.status
      };

      if (updates.dueDate !== undefined) {
        taskBody.due = updates.dueDate ? new Date(updates.dueDate).toISOString() : null;
      } else if (existingTask.due) {
        taskBody.due = existingTask.due;
      }

      if (updates.completed !== undefined && updates.completed) {
        taskBody.completed = new Date().toISOString();
        taskBody.status = 'completed';
      } else if (updates.status === 'completed') {
        taskBody.completed = new Date().toISOString();
      }

      const response = await this.tasks.tasks.update({
        tasklist: taskListId,
        task: taskId,
        requestBody: taskBody
      });
      console.log(`✅ [GOOGLE TASKS] Updated task: ${response.data.title}`);
      return response.data;
    } catch (error) {
      console.error('❌ [GOOGLE TASKS] Error updating task:', error.message);
      throw error;
    }
  }

  async completeTask(taskListId, taskId) {
    try {
      return await this.updateTask(taskListId, taskId, {
        status: 'completed',
        completed: true
      });
    } catch (error) {
      console.error('❌ [GOOGLE TASKS] Error completing task:', error.message);
      throw error;
    }
  }

  async uncompleteTask(taskListId, taskId) {
    try {
      const existingTask = await this.getTask(taskListId, taskId);
      
      const response = await this.tasks.tasks.update({
        tasklist: taskListId,
        task: taskId,
        requestBody: {
          id: taskId,
          title: existingTask.title,
          notes: existingTask.notes,
          due: existingTask.due,
          status: 'needsAction',
          completed: null
        }
      });
      console.log(`✅ [GOOGLE TASKS] Uncompleted task: ${response.data.title}`);
      return response.data;
    } catch (error) {
      console.error('❌ [GOOGLE TASKS] Error uncompleting task:', error.message);
      throw error;
    }
  }

  async deleteTask(taskListId, taskId) {
    try {
      await this.tasks.tasks.delete({
        tasklist: taskListId,
        task: taskId
      });
      console.log(`✅ [GOOGLE TASKS] Deleted task: ${taskId}`);
      return true;
    } catch (error) {
      console.error('❌ [GOOGLE TASKS] Error deleting task:', error.message);
      throw error;
    }
  }

  async moveTask(taskListId, taskId, options = {}) {
    try {
      const params = {
        tasklist: taskListId,
        task: taskId
      };

      if (options.parent) {
        params.parent = options.parent;
      }

      if (options.previous) {
        params.previous = options.previous;
      }

      const response = await this.tasks.tasks.move(params);
      console.log(`✅ [GOOGLE TASKS] Moved task: ${response.data.title}`);
      return response.data;
    } catch (error) {
      console.error('❌ [GOOGLE TASKS] Error moving task:', error.message);
      throw error;
    }
  }

  async clearCompletedTasks(taskListId) {
    try {
      await this.tasks.tasks.clear({
        tasklist: taskListId
      });
      console.log(`✅ [GOOGLE TASKS] Cleared completed tasks from list: ${taskListId}`);
      return true;
    } catch (error) {
      console.error('❌ [GOOGLE TASKS] Error clearing completed tasks:', error.message);
      throw error;
    }
  }

  async getOrCreateDefaultTaskList() {
    try {
      const { taskLists } = await this.listTaskLists();
      
      if (taskLists.length > 0) {
        const defaultList = taskLists.find(list => list.title === 'My Tasks') || taskLists[0];
        console.log(`📋 [GOOGLE TASKS] Using existing task list: ${defaultList.title}`);
        return defaultList;
      }

      return await this.createTaskList('NOVE Tasks');
    } catch (error) {
      console.error('❌ [GOOGLE TASKS] Error getting/creating default task list:', error.message);
      throw error;
    }
  }

  async getOrCreateProjectTaskList(projectName) {
    try {
      const { taskLists } = await this.listTaskLists();
      const listName = `NOVE: ${projectName}`;
      
      const existingList = taskLists.find(list => list.title === listName);
      if (existingList) {
        console.log(`📋 [GOOGLE TASKS] Using existing project task list: ${listName}`);
        return existingList;
      }

      return await this.createTaskList(listName);
    } catch (error) {
      console.error('❌ [GOOGLE TASKS] Error getting/creating project task list:', error.message);
      throw error;
    }
  }
}

module.exports = GoogleTasksService;
