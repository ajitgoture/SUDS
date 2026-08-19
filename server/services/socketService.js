let ioInstance = null;

const initialize = (io) => {
  ioInstance = io;
};

const getIO = () => {
  if (!ioInstance) {
    throw new Error('Socket.IO has not been initialized');
  }
  return ioInstance;
};

/**
 * Emit an event to a specific room
 * @param {string} roomName
 * @param {string} eventName
 * @param {object} payload
 */
const emitToRoom = (roomName, eventName, payload) => {
  if (ioInstance) {
    ioInstance.to(roomName).emit(eventName, payload);
  }
};

/**
 * Emit an event to a specific user's private room
 * @param {string} userId
 * @param {string} eventName
 * @param {object} payload
 */
const emitToUser = (userId, eventName, payload) => {
  if (ioInstance && userId) {
    ioInstance.to(`user:${userId.toString()}`).emit(eventName, payload);
  }
};

/**
 * Broadcast an event to all connected clients
 * @param {string} eventName
 * @param {object} payload
 */
const broadcast = (eventName, payload) => {
  if (ioInstance) {
    ioInstance.emit(eventName, payload);
  }
};

module.exports = {
  initialize,
  getIO,
  emitToRoom,
  emitToUser,
  broadcast
};
