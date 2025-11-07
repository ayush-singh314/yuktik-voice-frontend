import { io } from 'socket.io-client'

export const socket = io('http://localhost:5000', {
  transports: ['websocket', 'polling'],
  autoConnect: true,
})

socket.on('connect', () => {
  console.log('Connected to server via Socket.IO')
})

socket.on('disconnect', () => {
  console.log('Disconnected from server')
})

socket.on('connect_error', (error) => {
  console.error('Connection error:', error)
})

