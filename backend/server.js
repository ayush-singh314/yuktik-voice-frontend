import express from 'express'
import { createServer } from 'http'
import { Server } from 'socket.io'
import cors from 'cors'
import dotenv from 'dotenv'
import { db, setupDatabase, setupNotifications } from './db/index.js'
import dataRoutes from './routes/data.js'

dotenv.config()

const app = express()
const httpServer = createServer(app)
const io = new Server(httpServer, {
  cors: {
    origin: 'http://localhost:3000',
    methods: ['GET', 'POST'],
  },
})

app.use(cors())
app.use(express.json())
app.use('/api', dataRoutes)

// Initialize database and notifications
setupDatabase()
  .then(() => {
    console.log('Database initialized successfully')
    setupNotifications(io)
    console.log('PostgreSQL LISTEN/NOTIFY setup complete')
  })
  .catch((err) => {
    console.error('Database initialization error:', err)
    process.exit(1)
  })

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id)

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id)
  })
})

const PORT = process.env.PORT || 5000

httpServer.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`)
  console.log(`API endpoint: http://localhost:${PORT}/api`)
})

