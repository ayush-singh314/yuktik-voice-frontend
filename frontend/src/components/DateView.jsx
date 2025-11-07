import { useParams, useNavigate } from 'react-router-dom'
import useSWR from 'swr'
import { useEffect } from 'react'
import { format } from 'date-fns'
import { socket } from '../services/socket'

const fetcher = async (url) => {
  const res = await fetch(url)
  if (!res.ok) {
    throw new Error('Failed to fetch data')
  }
  return res.json()
}

function DateView() {
  const { date } = useParams()
  const navigate = useNavigate()

  const { data, error, isLoading, mutate } = useSWR(
    `/api/data?date=${date}`,
    fetcher,
    {
      revalidateOnFocus: true,
      revalidateOnReconnect: true,
    }
  )

  useEffect(() => {
    // Listen for real-time updates for this date
    socket.on('data-updated', (updatedData) => {
      if (updatedData.date === date) {
        mutate(updatedData, false) // Update cache without revalidating
      }
    })

    return () => {
      socket.off('data-updated')
    }
  }, [date, mutate])

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-xl text-gray-600">Loading...</div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          Error loading data: {error.message}
        </div>
      </div>
    )
  }

  const formattedDate = date ? format(new Date(date + 'T00:00:00'), 'MMMM d, yyyy') : ''

  return (
    <div className="container mx-auto px-4 py-8">
      <button
        onClick={() => navigate('/')}
        className="mb-6 px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600 transition-colors"
      >
        ← Back to Calendar
      </button>

      <div className="bg-white rounded-lg shadow-lg p-6">
        <h1 className="text-3xl font-bold text-gray-800 mb-4">
          Data for {formattedDate}
        </h1>

        <div className="mt-6">
          {data && data.records && data.records.length > 0 ? (
            <div className="space-y-4">
              <h2 className="text-xl font-semibold text-gray-700 mb-4">
                Records ({data.records.length})
              </h2>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        ID
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Title
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Value
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Created At
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {data.records.map((record) => (
                      <tr key={record.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {record.id}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {record.title}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {record.value}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {format(new Date(record.created_at), 'MMM d, yyyy HH:mm')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="text-center py-12 text-gray-500">
              <p className="text-lg">No data available for this date.</p>
              <p className="text-sm mt-2">
                Data will appear here when it's added to the database.
              </p>
            </div>
          )}
        </div>

        {data && (
          <div className="mt-6 p-4 bg-blue-50 rounded-lg">
            <p className="text-sm text-gray-600">
              <span className="font-semibold">Last updated:</span>{' '}
              {data.lastUpdated
                ? format(new Date(data.lastUpdated), 'MMM d, yyyy HH:mm:ss')
                : 'N/A'}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

export default DateView

