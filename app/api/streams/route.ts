import { NextResponse } from "next/server";

// This would be a database in a real application
const streams = [
  {
    id: "1",
    title: "Competitive Gaming Tournament",
    creatorId: "user1",
    creatorName: "Emma Davis",
    channel: "XVALID Gaming",
    description:
      "Join me for an exciting competitive gaming tournament featuring the latest games.",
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
    description:
      "Exploring the newest RPG games with commentary and gameplay tips.",
    scheduledTime: "2025-05-25T14:00:00Z",
    duration: 60, // minutes
    status: "pending",
    isLive: false,
    viewers: 0,
    recordingUrl: null,
  },
];

// GET /api/streams - Get all streams
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const isLive = searchParams.get("isLive");
  const channel = searchParams.get("channel");

  let filteredStreams = [...streams];

  if (status) {
    filteredStreams = filteredStreams.filter(
      (stream) => stream.status === status
    );
  }

  if (isLive) {
    filteredStreams = filteredStreams.filter((stream) =>
      isLive === "true" ? stream.isLive : !stream.isLive
    );
  }

  if (channel) {
    filteredStreams = filteredStreams.filter(
      (stream) => stream.channel === channel
    );
  }

  return NextResponse.json(filteredStreams);
}

// POST /api/streams - Create a new stream request
export async function POST(request: Request) {
  try {
    const body = await request.json();

    // Validate required fields
    const requiredFields = [
      "title",
      "creatorId",
      "creatorName",
      "description",
      "scheduledTime",
      "duration",
    ];
    for (const field of requiredFields) {
      if (!body[field]) {
        return NextResponse.json(
          { error: `Missing required field: ${field}` },
          { status: 400 }
        );
      }
    }

    // Create new stream with pending status
    const newStream = {
      id: Date.now().toString(),
      title: body.title,
      creatorId: body.creatorId,
      creatorName: body.creatorName,
      channel: "", // Will be assigned by admin
      description: body.description,
      scheduledTime: body.scheduledTime,
      duration: body.duration,
      status: "pending",
      isLive: false,
      viewers: 0,
      recordingUrl: null,
    };

    streams.push(newStream);

    return NextResponse.json(newStream, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Failed to create stream request" },
      { status: 500 }
    );
  }
}
