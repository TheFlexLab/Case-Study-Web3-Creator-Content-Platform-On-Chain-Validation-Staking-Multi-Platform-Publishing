import { NextResponse } from "next/server"

// This would be a database in a real application
type Stream = {
  id: string
  title: string
  creatorId: string
  creatorName: string
  channel: string | null
  description: string
  scheduledTime: string
  duration: number
  status: string
  isLive: boolean
  viewers: number
  recordingUrl: string | null
  rejectionReason?: string
}

const streams: Stream[] = [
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
    channel: null,
    description: "Exploring the newest RPG games with commentary and gameplay tips.",
    scheduledTime: "2025-05-25T14:00:00Z",
    duration: 60, // minutes
    status: "pending",
    isLive: false,
    viewers: 0,
    recordingUrl: null,
  },
]

// POST /api/streams/[id]/reject - Reject a stream request
export async function POST(request: Request, { params }: { params: { id: string } }) {
  try {
    const body = await request.json()
    const streamIndex = streams.findIndex((s) => s.id === params.id)

    if (streamIndex === -1) {
      return NextResponse.json({ error: "Stream not found" }, { status: 404 })
    }

    // Check if stream is already rejected
    if (streams[streamIndex].status === "rejected") {
      return NextResponse.json({ error: "Stream is already rejected" }, { status: 400 })
    }

    // Update stream status to rejected
    streams[streamIndex] = {
      ...streams[streamIndex],
      status: "rejected",
      rejectionReason: body.reason || "No reason provided",
    }

    // In a real application, you would send a notification to the creator

    return NextResponse.json(streams[streamIndex])
  } catch (error) {
    return NextResponse.json({ error: "Failed to reject stream" }, { status: 500 })
  }
}
