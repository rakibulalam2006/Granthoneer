import { Router } from 'express'
import { readLibraryCollections } from '../lib/library.js'

const router = Router()

router.get('/', async (_request, response) => {
  try {
    return response.status(200).json(await readLibraryCollections())
  } catch (error) {
    console.error('Library data read failed:', error)
    return response
      .status(500)
      .json({ message: 'লাইব্রেরির তথ্য আনা যায়নি। পরে আবার চেষ্টা করুন।' })
  }
})

export default router
