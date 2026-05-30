import { Router } from 'express'
import { getSnapshot } from '../redis.js'

const router = Router()

router.get('/status', async (_req, res) => {
  try {
    const snapshot = await getSnapshot()
    res.json({ success: true, data: snapshot })
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to get status' })
  }
})

router.get('/slots', async (_req, res) => {
  try {
    const snapshot = await getSnapshot()
    res.json({ success: true, data: snapshot.slots })
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to get slots' })
  }
})

router.get('/cranes', async (_req, res) => {
  try {
    const snapshot = await getSnapshot()
    res.json({ success: true, data: snapshot.cranes })
  } catch (err) {
    res.status(500).json({ success: false, error: 'Failed to get cranes' })
  }
})

export default router
