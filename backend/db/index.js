import pg from 'pg'
import dotenv from 'dotenv'

dotenv.config()

const { Pool } = pg

export const db = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'dashboard_db',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
})

// Test database connection
db.on('connect', () => {
  console.log('Connected to PostgreSQL database')
})

db.on('error', (err) => {
  console.error('Database connection error:', err)
})

// Setup database schema
export async function setupDatabase() {
  try {
    // Create table if it doesn't exist
    await db.query(`
      CREATE TABLE IF NOT EXISTS dashboard_data (
        id SERIAL PRIMARY KEY,
        date DATE NOT NULL,
        title VARCHAR(255) NOT NULL,
        value TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `)

    // Create index on date for faster queries
    await db.query(`
      CREATE INDEX IF NOT EXISTS idx_dashboard_data_date 
      ON dashboard_data(date)
    `)

    // Create function to notify on changes
    await db.query(`
      CREATE OR REPLACE FUNCTION notify_dashboard_change()
      RETURNS TRIGGER AS $$
      DECLARE
        record_date DATE;
        record_id INTEGER;
      BEGIN
        IF TG_OP = 'DELETE' THEN
          record_date := OLD.date;
          record_id := OLD.id;
        ELSE
          record_date := NEW.date;
          record_id := NEW.id;
        END IF;
        
        PERFORM pg_notify(
          'dashboard_data_change',
          json_build_object(
            'date', record_date,
            'id', record_id,
            'operation', TG_OP
          )::text
        );
        
        IF TG_OP = 'DELETE' THEN
          RETURN OLD;
        ELSE
          RETURN NEW;
        END IF;
      END;
      $$ LANGUAGE plpgsql;
    `)

    // Create trigger for INSERT, UPDATE, DELETE
    await db.query(`
      DROP TRIGGER IF EXISTS dashboard_data_trigger ON dashboard_data;
      CREATE TRIGGER dashboard_data_trigger
      AFTER INSERT OR UPDATE OR DELETE ON dashboard_data
      FOR EACH ROW
      EXECUTE FUNCTION notify_dashboard_change();
    `)

    console.log('Database schema created successfully')
  } catch (error) {
    console.error('Error setting up database:', error)
    throw error
  }
}

// Setup PostgreSQL LISTEN/NOTIFY
export function setupNotifications(io) {
  const client = new pg.Client({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    database: process.env.DB_NAME || 'dashboard_db',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
  })

  client.connect((err) => {
    if (err) {
      console.error('Error connecting to database for notifications:', err)
      return
    }

    client.query('LISTEN dashboard_data_change')

    client.on('notification', async (msg) => {
      try {
        const payload = JSON.parse(msg.payload)
        const date = payload.date
        const operation = payload.operation

        // Fetch updated data for the date
        const result = await db.query(
          'SELECT * FROM dashboard_data WHERE date = $1 ORDER BY created_at DESC',
          [date]
        )

        // Emit to all connected clients
        io.emit('data-updated', {
          date: date,
          records: result.rows,
          lastUpdated: new Date().toISOString(),
          operation: operation,
        })

        console.log(`Broadcasted ${operation} update for date: ${date}`)
      } catch (error) {
        console.error('Error handling notification:', error)
      }
    })

    client.on('error', (err) => {
      console.error('Database client error:', err)
      // Attempt to reconnect
      setTimeout(() => {
        client.end()
        setupNotifications(io)
      }, 5000)
    })
  })
}

