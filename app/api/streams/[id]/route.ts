import { NextResponse } from "next/server"

// This would be a database in a real application
const streams = [
  {
    id: "1",
    title: "Competitive Gaming Tournament",
    creatorId: "user1",
    creatorName: "Emma Davis",
    channel: "XVALID Gaming",
    description: "Join me for an exciting competitive gaming tournament featuring the latest games.",
    scheduledTime: "2025-05-24T15:00:00Z",
    duration: 120, // minutes
    status: "approved",
    isLive: true,
    viewers: 1245,
    recordingUrl: null,
  },
  {
    id: "2",
    title: "Web Development Workshop",
    creatorId: "user2",
    creatorName: "James Wilson",
    channel: "XVALID Tech",
    description: "Learn the latest web development techniques and frameworks.",
    scheduledTime: "2025-05-23T18:00:00Z",
    duration: 60, // minutes
    status: "approved",
    isLive: false,
    viewers: 0,
    recordingUrl: "https://example.com/recordings/stream2.mp4",
  },
  {
    id: "3",
    title: "Gaming session featuring the latest RPG releases",
    creatorId: "user3",
    creatorName: "Alex Johnson",
    channel: "XVALID Gaming",
    description: "Exploring the newest RPG games with commentary and gameplay tips.",
    scheduledTime: "2025-05-25T14:00:00Z",
    duration: 60, // minutes
    status: "pending",
    isLive: false,
    viewers: 0,
    recordingUrl: null,
  },
]

// GET /api/streams/[id] - Get a specific stream
export async function GET(request: Request, { params }: { params: { id: string } }) {
  const stream = streams.find((s) => s.id === params.id)

  if (!stream) {
    return NextResponse.json({ error: "Stream not found" }, { status: 404 })
  }

  return NextResponse.json(stream)
}

// PATCH /api/streams/[id] - Update a stream
export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  try {
    const body = await request.json()
    const streamIndex = streams.findIndex((s) => s.id === params.id)

    if (streamIndex === -1) {
      return NextResponse.json({ error: "Stream not found" }, { status: 404 })
    }

    // Update stream with new data
    streams[streamIndex] = {
      ...streams[streamIndex],
      ...body,
    }

    return NextResponse.json(streams[streamIndex])
  } catch (error) {
    return NextResponse.json({ error: "Failed to update stream" }, { status: 500 })
  }
}

// DELETE /api/streams/[id] - Delete a stream
export async function DELETE(request: Request, { params }: { params: { id: string } }) {
  const streamIndex = streams.findIndex((s) => s.id === params.id)

  if (streamIndex === -1) {
    return NextResponse.json({ error: "Stream not found" }, { status: 404 })
  }

  // Remove stream from array
  streams.splice(streamIndex, 1)

  return NextResponse.json({ success: true })
}
