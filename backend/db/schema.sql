-- Database schema for dashboard_data table
-- This file is for reference. The schema is automatically created by setupDatabase()

CREATE TABLE IF NOT EXISTS dashboard_data (
  id SERIAL PRIMARY KEY,
  date DATE NOT NULL,
  title VARCHAR(255) NOT NULL,
  value TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_dashboard_data_date 
ON dashboard_data(date);

-- Function to notify on changes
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

-- Trigger for INSERT, UPDATE, DELETE
DROP TRIGGER IF EXISTS dashboard_data_trigger ON dashboard_data;
CREATE TRIGGER dashboard_data_trigger
AFTER INSERT OR UPDATE OR DELETE ON dashboard_data
FOR EACH ROW
EXECUTE FUNCTION notify_dashboard_change();

