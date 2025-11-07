import express from 'express'
import { db } from '../db/index.js'

const router = express.Router()

// GET /api/data?date=YYYY-MM-DD
router.get('/data', async (req, res) => {
  try {
    const { date } = req.query

    if (!date) {
      return res.status(400).json({ error: 'Date parameter is required' })
    }

    // Validate date format (YYYY-MM-DD)
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/
    if (!dateRegex.test(date)) {
      return res.status(400).json({ error: 'Invalid date format. Use YYYY-MM-DD' })
    }

    const result = await db.query(
      'SELECT * FROM dashboard_data WHERE date = $1 ORDER BY created_at DESC',
      [date]
    )

    res.json({
      date: date,
      records: result.rows,
      lastUpdated: new Date().toISOString(),
    })
  } catch (error) {
    console.error('Error fetching data:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// POST /api/data - Create new data entry
router.post('/data', async (req, res) => {
  try {
    const { date, title, value } = req.body

    if (!date || !title) {
      return res.status(400).json({ error: 'Date and title are required' })
    }

    const result = await db.query(
      'INSERT INTO dashboard_data (date, title, value) VALUES ($1, $2, $3) RETURNING *',
      [date, title, value || null]
    )

    res.status(201).json(result.rows[0])
  } catch (error) {
    console.error('Error creating data:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// PUT /api/data/:id - Update data entry
router.put('/data/:id', async (req, res) => {
  try {
    const { id } = req.params
    const { title, value } = req.body

    const result = await db.query(
      'UPDATE dashboard_data SET title = $1, value = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $3 RETURNING *',
      [title, value || null, id]
    )

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Record not found' })
    }

    res.json(result.rows[0])
  } catch (error) {
    console.error('Error updating data:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})

// DELETE /api/data/:id - Delete data entry
router.delete('/data/:id', async (req, res) => {
  try {
    const { id } = req.params

    const result = await db.query(
      'DELETE FROM dashboard_data WHERE id = $1 RETURNING *',
      [id]
    )

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Record not found' })
    }

    res.json({ message: 'Record deleted successfully', record: result.rows[0] })
  } catch (error) {
    console.error('Error deleting data:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})

export default router

