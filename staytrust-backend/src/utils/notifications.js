import Notification from '../models/Notification.js';

export async function notify(recipientId, type, title, message, metadata = {}) {
  if (!recipientId) return null;
  return Notification.create({ recipientId, type, title, message, metadata });
}

export async function notifyMany(recipientIds, type, title, message, metadata = {}) {
  const ids = [...new Set(recipientIds.filter(Boolean).map(String))];
  if (!ids.length) return;
  await Notification.insertMany(ids.map((recipientId) => ({ recipientId, type, title, message, metadata })));
}
