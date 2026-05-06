"use client";

import type React from "react";
import { useState, useEffect } from "react";
import axios from "axios";
import Image from "next/image";
import { toast } from "sonner";
import { useEth } from "@/context/EthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import ContentValidationAbi from "@/contracts/ContentValidation.json";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/liveui/select";
import { Badge } from "@/components/ui/badge";
import { Calendar, Clock, Upload, RefreshCw, ArrowLeft } from "lucide-react";
import { ethers } from "ethers";

interface Booking {
  id: string;
  title: string;
  description?: string;
  walletAddress: string;
  date: string;
  time: string;
  duration: number;
  status:
    | "PENDING"
    | "APPROVED"
    | "REJECTED"
    | "COMPLETED"
    | "CANCELLED"
    | "STREAMING";
  createdAt: string;
  updatedAt: string;
  youtubeUrl: string;
  isPostedOnXValid: boolean;
}

export default function UserDashboard() {
  const { address, getContract, initializeContracts } = useEth();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [duration, setDuration] = useState("60"); // Default 60 minutes
  const [loading, setLoading] = useState(false);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [showLivestream, setShowLivestream] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [contractsInitialized, setContractsInitialized] = useState(false);

  // Initialize contracts
  useEffect(() => {
    if (address) {
      initializeContracts([
        {
          name: "ContentValidation",
          address: ContentValidationAbi.address,
          abi: ContentValidationAbi.abi,
        },
      ]).then(() => {
        setContractsInitialized(true);
      });
    }
  }, [address]);

  // Livestream states
  const [streamTitle, setStreamTitle] = useState("");
  const [streamDescription, setStreamDescription] = useState("");
  const [streamKey, setStreamKey] = useState("");
  const [youtubeUrl, setYoutubeUrl] = useState(""); // ✅
  const [streamLoading, setStreamLoading] = useState(false);
  const [thumbnail, setThumbnail] = useState<File | null>(null);
  const [thumbnailPreview, setThumbnailPreview] = useState<string>("");

  const fetchBookings = async () => {
    try {
      if (!address) {
        setBookings([]);
        return;
      }

      // Ensure the address is properly formatted
      const formattedAddress = address.toLowerCase();

      const res = await axios.get(
        `/api/bookings?walletAddress=${formattedAddress}`,
      );
      const fetchedBookings = Array.isArray(res.data) ? res.data : [];

      setBookings(fetchedBookings);
    } catch (err) {
      console.error("Error fetching bookings:", err);
      setBookings([]);
      toast.error("Failed to fetch bookings");
    }
  };

  // Log when wallet address changes
  useEffect(() => {
    fetchBookings();
  }, [address]);

  const bookSlot = async () => {
    if (!title || !date || !time) {
      toast.error("Please fill in all required fields");
      return;
    }

    if (!address) {
      toast.error("Please connect your wallet first");
      return;
    }

    setLoading(true);
    try {
      // Ensure consistent case when creating bookings
      const formattedAddress = address.toLowerCase();

      const response = await axios.post("/api/bookings", {
        title,
        description,
        walletAddress: formattedAddress,
        date,
        time,
        duration: parseInt(duration),
      });

      if (response.status === 201) {
        setTitle("");
        setDescription("");
        setDate("");
        setTime("");
        setDuration("60");
        fetchBookings();
        toast.success("Booking request sent successfully!");
      }
    } catch (err) {
      console.error("Booking error:", err);
      if (axios.isAxiosError(err)) {
        toast.error(
          `Failed to book slot: ${err.response?.data?.error || err.message}`,
        );
      } else {
        toast.error("Failed to book slot");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleThumbnailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setThumbnail(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setThumbnailPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleStartLivestream = (booking: Booking) => {
    setSelectedBooking(booking);
    setStreamTitle(booking.title);
    setStreamDescription(booking.description || "");
    setShowLivestream(true);
  };

  const createStream = async () => {
    if (!selectedBooking || !address) {
      toast.error("Missing booking information or wallet address");
      return;
    }

    setStreamLoading(true);
    try {
      const formData = new FormData();
      formData.append("title", streamTitle);
      formData.append("description", streamDescription);
      formData.append("bookingId", selectedBooking.id);
      formData.append("walletAddress", address);
      if (thumbnail) {
        formData.append("thumbnail", thumbnail);
      }

      const res = await axios.post("/api/create-stream", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });
      setStreamKey(res.data.streamKey);
      setYoutubeUrl(res.data.youtubeUrl);
      // Refresh bookings to get updated status
      fetchBookings();
      toast.success("Stream created successfully!");
    } catch (err) {
      console.error(err);
      if (axios.isAxiosError(err)) {
        toast.error(err.response?.data?.error || "Failed to create stream");
      } else {
        toast.error("Failed to create stream");
      }
    } finally {
      setStreamLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "APPROVED":
        return "bg-green-100 text-green-800 border-green-200";
      case "REJECTED":
        return "bg-red-100 text-red-800 border-red-200";
      case "COMPLETED":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "CANCELLED":
        return "bg-gray-100 text-gray-800 border-gray-200";
      default:
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
    }
  };

  const handlePostOnXValid = async (booking: Booking) => {
    try {
      if (!contractsInitialized) {
        toast.warning("Please wait for contracts to initialize...");
        return;
      }

      const contentValidationContract = getContract("ContentValidation");

      if (!contentValidationContract) {
        toast.warning("Smart contracts not found. Please try again.");
        return;
      }

      // Submit content with type 0 for VIDEO content
      const tx = await contentValidationContract.submitContent(
        booking.youtubeUrl,
        0,
      );
      const receipt = await tx.wait();

      if (receipt.status === 1) {
        const res = await axios.patch(`/api/bookings/${booking.id}`, {
          status: "COMPLETED",
          isPostedOnXValid: true,
        });
        if (res.status === 200) {
          toast.success("Content posted on XValid platform to earn tokens");
          // Refresh bookings after successful post
          fetchBookings();
        } else {
          toast.error("Failed to post content on XValid platform");
        }
      }
    } catch (error: any) {
      console.error("Error posting content:", error);
      toast.error(
        "Failed to post content: " + (error?.message || "Unknown error"),
      );
    }
  };

  if (showLivestream && selectedBooking) {
    return (
      <main className="container mx-auto p-6 max-w-8xl">
        <Button
          variant="ghost"
          onClick={() => {
            setShowLivestream(false);
            setSelectedBooking(null);
            setStreamKey("");
            setThumbnail(null);
            setThumbnailPreview("");
          }}
          className="mb-6"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Dashboard
        </Button>

        <Card>
          <CardHeader>
            <CardTitle>YouTube Livestream Setup</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-4 rounded-lg bg-blue-50 border border-blue-200">
              <p className="text-sm text-blue-700">
                Setting up livestream for booking on {selectedBooking.date} at{" "}
                {selectedBooking.time}
              </p>
            </div>
            <div className="space-y-2 text-text-secondary">
              <Label htmlFor="streamTitle">Stream Title</Label>
              <Input
                id="streamTitle"
                placeholder="Enter stream title"
                value={streamTitle}
                className="w-full px-4 py-3 border text-text-primary border-gray-300 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
                onChange={(e) => setStreamTitle(e.target.value)}
              />
            </div>
            <div className="space-y-2 text-text-primary">
              <Label htmlFor="streamDescription">Stream Description</Label>
              <Textarea
                id="streamDescription"
                placeholder="Enter stream description"
                value={streamDescription}
                onChange={(e) => setStreamDescription(e.target.value)}
              />
            </div>
            <div className="space-y-2 text-text-primary">
              <Label htmlFor="thumbnail">Thumbnail (Optional)</Label>
              <div className="flex items-center gap-4">
                <Input
                  id="thumbnail"
                  type="file"
                  accept="image/*"
                  onChange={handleThumbnailChange}
                />
                <Upload className="h-5 w-5 text-gray-500" />
              </div>
              {thumbnailPreview && (
                <div className="mt-2 relative aspect-video rounded-lg overflow-hidden">
                  <Image
                    src={thumbnailPreview}
                    alt="Thumbnail preview"
                    fill
                    className="object-cover"
                  />
                </div>
              )}
            </div>
            {/* {streamKey && (
              <div className="mt-6 p-4 rounded-lg bg-green-50 border border-green-200 space-y-2">
                <h3 className="font-medium text-green-800">
                  Stream Created Successfully!
                </h3>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-green-700">
                    RTMP URL:
                  </p>
                  <code className="block p-2 bg-white rounded border border-green-200 text-sm">
                    rtmp://a.rtmp.youtube.com/live2
                  </code>
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-green-700">
                    Stream Key:
                  </p>
                  <code className="block p-2 bg-white rounded border border-green-200 text-sm">
                    {streamKey}
                  </code>
                </div>
              </div>
            )} */}
            {streamKey && youtubeUrl && (
              <div className="mt-6 space-y-4">
                <div className="p-4 rounded-lg bg-green-50 border border-green-200">
                  <h3 className="font-medium text-green-800 mb-2">
                    Your YouTube Live Stream Details
                  </h3>
                  <div>
                    <p className="text-sm font-medium text-green-700">
                      RTMP URL:
                    </p>
                    <code className="block p-2 bg-white rounded border text-sm">
                      rtmp://a.rtmp.youtube.com/live2
                    </code>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-green-700">
                      Stream Key:
                    </p>
                    <code className="block p-2 bg-white rounded border text-sm">
                      {streamKey}
                    </code>
                    <p>
                      YouTube Link: <a href={youtubeUrl}>{youtubeUrl}</a>
                    </p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-green-700">
                      Watch Live:
                    </p>
                    <a
                      href={youtubeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 underline break-all"
                    >
                      {youtubeUrl}
                    </a>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
          <CardFooter>
            <Button
              onClick={createStream}
              disabled={streamLoading || !streamTitle || !streamDescription}
              className="w-full"
            >
              {streamLoading ? "Creating Stream..." : "Create Stream"}
            </Button>
          </CardFooter>
        </Card>
      </main>
    );
  }

  return (
    <div className="container mx-auto p-6 max-w-8xl">
      <Card className="mb-4">
        <CardHeader>
          <CardTitle>
            Book a <span className="text-[#2C88FA]">YouTube</span> Live Stream
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2 text-text-primary">
            <Label htmlFor="title">Stream Title</Label>
            <Input
              id="title"
              placeholder="Enter stream title"
              className="w-full px-4 py-3 text-text-primary border border-gray-300 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div className="space-y-2 text-text-primary">
            <Label htmlFor="description">Description (Optional)</Label>
            <Textarea
              id="description"
              placeholder="Enter stream description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
            />
          </div>
          <div className="space-y-2 text-text-primary">
            <Label htmlFor="wallet">Wallet Address</Label>
            <Input
              id="wallet"
              value={address}
              disabled
              className="bg-gray-50"
              title="Wallet address is automatically detected from your connected wallet"
            />
            {!address && (
              <p className="text-sm text-red-600 mt-1">
                Please connect your wallet using the button in the navbar
              </p>
            )}
          </div>
          <div className="grid grid-cols-2 gap-4 text-text-primary">
            <div className="space-y-2">
              <Label htmlFor="date">Date</Label>
              <Input
                id="date"
                type="date"
                value={date}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="time">Time</Label>
              <Input
                id="time"
                type="time"
                value={time}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
                onChange={(e) => setTime(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-2 text-text-primary">
            <Label htmlFor="duration">Duration</Label>
            <Select value={duration} onValueChange={setDuration}>
              <SelectTrigger>
                <SelectValue placeholder="Select duration" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="30">30 minutes</SelectItem>
                <SelectItem value="60">1 hour</SelectItem>
                <SelectItem value="90">1.5 hours</SelectItem>
                <SelectItem value="120">2 hours</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
        <CardFooter>
          <Button onClick={bookSlot} disabled={loading} className="w-full">
            {loading ? "Booking..." : "Book Slot"}
          </Button>
        </CardFooter>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center text-text-primary justify-between">
          <CardTitle>Your Bookings</CardTitle>
          <Button variant="outline" size="sm" onClick={fetchBookings}>
            <RefreshCw className="mr-2 h-4 w-4" />
            Refresh
          </Button>
        </CardHeader>
        <CardContent>
          {!Array.isArray(bookings) || bookings.length === 0 ? (
            <div className="text-center py-8 text-text-secondary">
              <p className="text-sm">No bookings yet</p>
            </div>
          ) : (
            <div className="space-y-4">
              {bookings.map((booking) => (
                <Card key={booking.id}>
                  <CardContent className="pt-6">
                    <div className="flex flex-col space-y-4">
                      <div className="flex items-start justify-between">
                        <div>
                          <h3 className="font-semibold text-lg">
                            {booking.title}
                          </h3>
                          {booking.description && (
                            <p className="text-gray-600 mt-1">
                              {booking.description}
                            </p>
                          )}
                        </div>
                        <Badge
                          variant="secondary"
                          className={getStatusColor(booking.status)}
                        >
                          {booking.status}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-gray-600">
                        <div className="flex items-center">
                          <Calendar className="h-4 w-4 mr-1" />
                          {booking.date}
                        </div>
                        <div className="flex items-center">
                          <Clock className="h-4 w-4 mr-1" />
                          {booking.time} ({booking.duration} minutes)
                        </div>
                      </div>
                      <p className="text-xs text-gray-500">
                        Booked on:{" "}
                        {new Date(booking.createdAt).toLocaleString()}
                      </p>
                      {booking.status === "APPROVED" && (
                        <Button
                          onClick={() => handleStartLivestream(booking)}
                          className="w-full mt-2"
                        >
                          Go Live
                        </Button>
                      )}
                      {booking.status === "COMPLETED" &&
                        !booking.isPostedOnXValid && (
                          <Button
                            onClick={() => handlePostOnXValid(booking)}
                            className="w-full mt-2"
                          >
                            Post on XValid platform to earn tokens
                          </Button>
                        )}
                      {booking.status === "COMPLETED" &&
                        booking.isPostedOnXValid && (
                          <p className="w-full mt-2">
                            Content already posted on XValid platform to earn
                            tokens
                          </p>
                        )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
