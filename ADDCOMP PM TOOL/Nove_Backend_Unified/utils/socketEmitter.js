let io = null;

const setSocketIO = (socketIO) => {
  io = socketIO;
  console.log('🔌 [SOCKET EMITTER] Socket.IO instance set');
};

const getSocketIO = () => {
  return io;
};

const emitToUser = (userUuid, event, data) => {
  if (io) {
    io.to(`user-${userUuid}`).emit(event, data);
    console.log(`📤 [SOCKET EMITTER] Emitted "${event}" to user ${userUuid}`);
  } else {
    console.warn('⚠️ [SOCKET EMITTER] Socket.IO not initialized, cannot emit event');
  }
};

const emitToProject = (projectId, event, data) => {
  if (io) {
    io.to(`project-${projectId}`).emit(event, data);
    console.log(`📤 [SOCKET EMITTER] Emitted "${event}" to project ${projectId}`);
  } else {
    console.warn('⚠️ [SOCKET EMITTER] Socket.IO not initialized, cannot emit event');
  }
};

module.exports = {
  setSocketIO,
  getSocketIO,
  emitToUser,
  emitToProject
};
