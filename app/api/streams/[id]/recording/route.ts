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
    isLive: false,
    viewers: 1245,
    recordingUrl: "https://example.com/recordings/stream1.mp4",
    startedAt: "2025-05-24T15:00:00Z",
    endedAt: "2025-05-24T17:00:00Z",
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

// GET /api/streams/[id]/recording - Get stream recording
export async function GET(request: Request, { params }: { params: { id: string } }) {
  const stream = streams.find((s) => s.id === params.id)

  if (!stream) {
    return NextResponse.json({ error: "Stream not found" }, { status: 404 })
  }

  if (!stream.recordingUrl) {
    return NextResponse.json({ error: "Recording not available for this stream" }, { status: 404 })
  }

  // In a real application, you would generate a signed URL or
  // handle authentication before returning the recording URL

  return NextResponse.json({ recordingUrl: stream.recordingUrl })
}
