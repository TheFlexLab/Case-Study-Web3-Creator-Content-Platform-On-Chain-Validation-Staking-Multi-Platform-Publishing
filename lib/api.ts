
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api"

// Helper function for API requests
async function apiRequest(endpoint: string, options: RequestInit = {}) {
  try {
    const url = `${API_URL}${endpoint}`
    console.log(
      `API Request to: ${url}`,
      options.method || "GET",
      options.body ? JSON.parse(options.body as string) : "",
    )

    const response = await fetch(url, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
    })

    console.log(`API Response Status: ${response.status} ${response.statusText}`)

    // Handle different response types
    let data
    const contentType = response.headers.get("content-type")

    if (contentType && contentType.includes("application/json")) {
      try {
        const text = await response.text()
        console.log("Raw response text:", text.substring(0, 200) + "...")

        if (text.trim()) {
          data = JSON.parse(text)
        } else {
          data = { success: false, error: "Empty response from server" }
        }
      } catch (jsonError) {
        console.error("Error parsing JSON response:", jsonError)
        throw new Error("Invalid JSON response from server. The API server might be returning malformed data.")
      }
    } else {
      const text = await response.text()
      console.error("Non-JSON response received:", text.substring(0, 150) + "...")
      throw new Error(
        `Server returned non-JSON response (${response.status}). The API server might be unavailable or misconfigured.`,
      )
    }

    if (!response.ok) {
      console.error("API Error Response:", data)
      const errorMessage =
        data?.message ||
        data?.error ||
        (typeof data === "string" && data) ||
        `Request failed with status ${response.status}: ${response.statusText}`

      // If the error message is still empty, show a generic error
      throw new Error(errorMessage || "Unknown error from server. Please check your stream key and try again.")
    }

    console.log("API Success Response:", data)
    return data
  } catch (error) {
    console.error("API request failed:", error)

    if (error instanceof TypeError && error.message.includes("fetch")) {
      throw new Error(
        `Network error: Cannot connect to API server at ${API_URL}. Please check if the backend server is running.`,
      )
    }
    if (error instanceof SyntaxError) {
      throw new Error("Invalid JSON response from server. The API server might be unavailable.")
    }
    throw error
  }
}

// Channels
export async function getChannels() {
  return apiRequest("/channels")
}

// Streams
export async function getStreams(filters = {}) {
  const queryParams = new URLSearchParams()

  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      queryParams.append(key, String(value))
    }
  })

  const queryString = queryParams.toString() ? `?${queryParams.toString()}` : ""
  return apiRequest(`/streams${queryString}`)
}

export async function getStream(id: string) {
  return apiRequest(`/streams/${id}`)
}

// Enhanced startStream function with better YouTube integration
export async function startStream(id: string, platform = "xvalid", youtubeKey?: string) {
  console.log(
    `API: Starting stream ${id} on platform ${platform}${youtubeKey ? " with YouTube Key: " + youtubeKey : ""}`,
  )

  try {
    // Validate inputs
    if (!id) {
      throw new Error("Stream ID is required")
    }

    // Check API server availability first
    try {
      const healthCheck = await fetch(`${API_URL}/channels`, { method: "GET" })
      if (!healthCheck.ok) {
        throw new Error(`API server health check failed. Status: ${healthCheck.status}`)
      }
    } catch (error) {
      console.error("API server health check failed:", error)
      throw new Error(
        `Cannot connect to API server at ${API_URL}. Please ensure the backend server is running on port 3001.`,
      )
    }

    // Prepare the request payload
    const payload: { platform: string; youtubeKey?: string } = { platform }

    // Only send the YouTube stream key (not full RTMP URL)
    if (platform.includes("youtube") && youtubeKey) {
      payload.youtubeKey = youtubeKey
    }

    console.log("API: Sending start stream payload:", payload)

    const response = await apiRequest(`/streams/${id}/start`, {
      method: "POST",
      body: JSON.stringify(payload),
    })

    console.log("API: Stream start response:", response)

    if (!response.success) {
      throw new Error(response.error || response.message || "Failed to start stream")
    }

    return response
  } catch (error) {
    console.error("API: Error starting stream:", error)
    throw error
  }
}

export async function endStream(id: string) {
  return apiRequest(`/streams/${id}/end`, {
    method: "POST",
  })
}

export async function getStreamRecording(id: string) {
  return apiRequest(`/streams/${id}/recording`)
}

export async function getStreamKey(id: string, creatorId: string) {
  return apiRequest(`/streams/${id}/key?creatorId=${creatorId}`)
}

// Bookings
export async function getBookings(filters = {}) {
  const queryParams = new URLSearchParams()

  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      queryParams.append(key, String(value))
    }
  })

  const queryString = queryParams.toString() ? `?${queryParams.toString()}` : ""
  return apiRequest(`/bookings${queryString}`)
}

export interface BookingData {
  // Define the expected properties for a booking
  // Example:
  // date: string;
  // channelId: string;
  // userId: string;
  // [key: string]: unknown;
  [key: string]: unknown;
}

export async function createBooking(bookingData: BookingData) {
  return apiRequest("/bookings", {
    method: "POST",
    body: JSON.stringify(bookingData),
  })
}

export async function approveBooking(id: string, channelId: string, youtubeChannelId?: string) {
  return apiRequest(`/bookings/${id}/approve`, {
    method: "POST",
    body: JSON.stringify({ channelId, youtubeChannelId }),
  })
}

export async function rejectBooking(id: string, reason?: string) {
  return apiRequest(`/bookings/${id}/reject`, {
    method: "POST",
    body: JSON.stringify({ reason }),
  })
}

// Time slots
export async function getAvailableSlots(date: string, channelId?: string) {
  const queryParams = new URLSearchParams({ date })

  if (channelId) {
    queryParams.append("channelId", channelId)
  }

  return apiRequest(`/available-slots?${queryParams.toString()}`)
}

export async function getBookedDates(month?: string, year?: string) {
  const queryParams = new URLSearchParams()

  if (month) queryParams.append("month", month)
  if (year) queryParams.append("year", year)

  const queryString = queryParams.toString() ? `?${queryParams.toString()}` : ""
  return apiRequest(`/booked-dates${queryString}`)
}

// YouTube Integration
export async function connectYouTubeChannel(channelId: string, youtubeChannelId: string, youtubeApiKey: string) {
  return apiRequest(`/channels/${channelId}/youtube`, {
    method: "POST",
    body: JSON.stringify({ youtubeChannelId, youtubeApiKey }),
  })
}

export async function getYouTubeStatus(streamId: string) {
  return apiRequest(`/streams/${streamId}/youtube-status`)
}

// Users (for demo purposes)
export async function getUsers() {
  return apiRequest("/users")
}

// Define a User interface for type safety
export interface User {
  id: string
  [key: string]: unknown
}

// Mock login function (for demo purposes)
export async function login(userId: string) {
  const response = await getUsers()
  const user = (response.data as User[]).find((u: User) => u.id === userId)

  if (!user) {
    throw new Error("User not found")
  }

  return { success: true, data: user }
}
