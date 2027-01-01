import { getDatabase } from '../config/db.js'

export async function recordActivity({
  actor,
  action,
  targetType,
  targetId,
  targetLabel,
}) {
  try {
    await getDatabase()
      .collection('activities')
      .insertOne({
        actorId: actor?._id?.toString() || null,
        actorName: actor?.name || 'গ্রন্থনীড়',
        action,
        targetType,
        targetId: String(targetId),
        targetLabel,
        createdAt: new Date(),
      })
  } catch (error) {
    console.error('Platform activity could not be recorded:', error)
  }
}
