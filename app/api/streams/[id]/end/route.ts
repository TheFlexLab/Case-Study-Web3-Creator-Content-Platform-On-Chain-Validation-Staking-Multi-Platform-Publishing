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
    startedAt: "2025-05-24T15:00:00Z",
    endedAt: null,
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
    startedAt: "2025-05-23T18:00:00Z",
    endedAt: "2025-05-23T19:00:00Z",
  },
]

// POST /api/streams/[id]/end - End a stream
export async function POST(request: Request, { params }: { params: { id: string } }) {
  try {
    const streamIndex = streams.findIndex((s) => s.id === params.id)

    if (streamIndex === -1) {
      return NextResponse.json({ error: "Stream not found" }, { status: 404 })
    }

    // Check if stream is live
    if (!streams[streamIndex].isLive) {
      return NextResponse.json({ error: "Stream is not live" }, { status: 400 })
    }

    // Generate a mock recording URL
    const recordingUrl = `https://example.com/recordings/stream${params.id}.mp4`

    // Update stream to ended status
    streams[streamIndex] = {
      ...streams[streamIndex],
      isLive: false,
      endedAt: new Date().toISOString(),
      recordingUrl,
    }

    // In a real application, you would stop the streaming process
    // and process the recording

    return NextResponse.json(streams[streamIndex])
  } catch (error) {
    return NextResponse.json({ error: "Failed to end stream" }, { status: 500 })
  }
}
