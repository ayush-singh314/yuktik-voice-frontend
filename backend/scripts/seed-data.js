import { db, setupDatabase } from '../db/index.js'
import dotenv from 'dotenv'

dotenv.config()
const info = await db.query(`SELECT current_database() AS db, current_user AS user, inet_server_addr() AS server_addr, inet_server_port() AS server_port, current_schema() AS schema`);
console.log('DB connection info:', info.rows[0]);

async function seedData() {
  try {
    // Setup database first
    await setupDatabase()
    console.log('Database setup complete')

    // Get today's date and a few other dates
    const today = new Date()
    const yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)

    const dates = [
      today.toISOString().split('T')[0],
      yesterday.toISOString().split('T')[0],
      tomorrow.toISOString().split('T')[0],
    ]

    // Insert sample data
    const sampleData = [
      { date: dates[0], title: 'Morning Meeting', value: 'Discuss project progress' },
      { date: dates[0], title: 'Code Review', value: 'Review PR #123' },
      { date: dates[0], title: 'Lunch Break', value: 'Team lunch at 12:30' },
      { date: dates[1], title: 'Client Call', value: 'Quarterly review discussion' },
      { date: dates[1], title: 'Documentation', value: 'Update API docs' },
      { date: dates[2], title: 'Sprint Planning', value: 'Plan next sprint tasks' },
      { date: dates[2], title: 'hoii', value: 'Plan next  sprint tasks' },
    ]

    for (const item of sampleData) {
      await db.query(
        'INSERT INTO dashboard_data (date, title, value) VALUES ($1, $2, $3)',
        [item.date, item.title, item.value]
      )
      console.log(`Inserted: ${item.title} for ${item.date}`)
    }

    console.log('\nSample data seeded successfully!')
    console.log(`\nYou can now view data for these dates:`)
    dates.forEach(date => {
      console.log(`  - ${date}`)
    })
    
    process.exit(0)
  } catch (error) {
    console.error('Error seeding data:', error)
    process.exit(1)
  }
}

seedData()

