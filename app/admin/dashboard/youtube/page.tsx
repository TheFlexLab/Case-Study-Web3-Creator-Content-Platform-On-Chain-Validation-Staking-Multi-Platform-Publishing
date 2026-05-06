"use client";

import axios from "axios";
import type React from "react";
import { toast } from "sonner";
import { format, isAfter } from "date-fns";
import { useState, useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Wallet, CheckCircle, XCircle, Flag } from "lucide-react";
import { Youtube, RefreshCw, ArrowLeft, Calendar, Clock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useEth } from "@/context/EthContext";

interface Booking {
  id: string;
  title: string;
  description?: string;
  walletAddress: string;
  date: string;
  time: string;
  duration: number;
  status: "PENDING" | "APPROVED" | "REJECTED" | "COMPLETED" | "CANCELLED";
  createdAt: string;
  updatedAt: string;
}

export default function YouTubeAdmin() {
  const { address } = useEth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [showYouTube, setShowYouTube] = useState(false);
  const [youtubeTokenExpiryDate, setYoutubeTokenExpiryDate] = useState<Date | null>(null);

  useEffect(() => {
    // Only fetch data if wallet is connected
    if (address) {
      fetchBookings();
      getYoutubeTokenExpiryDate();
    }
  }, [address]);

  const fetchBookings = async () => {
    try {
      const res = await axios.get("/api/bookings");
      setBookings(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Error fetching bookings:", err);
      setBookings([]);
      if (axios.isAxiosError(err)) {
        if (err.response?.status === 403) {
          toast.error("Admin access required. Please check your permissions.");
        } else {
          toast.error("Failed to fetch bookings");
        }
      } else {
        toast.error("Failed to fetch bookings");
      }
    }
  };

  const getYoutubeTokenExpiryDate = async () => {
    try {
      const res = await axios.get("/api/youtube/token-expiry");
      setYoutubeTokenExpiryDate(res.data.expiresAt);
    } catch (err) {
      console.error("Error fetching youtube token expiry date:", err);
    }
  };

  const updateBookingStatus = async (
    id: string,
    status: "APPROVED" | "REJECTED" | "COMPLETED" | "CANCELLED",
  ) => {
    try {
      const response = await axios.patch(`/api/bookings/${id}`, { status });

      if (response.status === 200) {
        fetchBookings();
        toast.success(`Booking ${status.toLowerCase()} successfully!`);
      }
    } catch (err) {
      console.error("Update error:", err);
      if (axios.isAxiosError(err)) {
        if (err.response?.status === 404) {
          toast.error("Booking not found. Please refresh the page and try again.");
          fetchBookings();
        } else {
          toast.error(`Failed to update booking: ${err.response?.data?.error || err.message}`);
        }
      } else {
        toast.error("Failed to update booking status");
      }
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

  const isTokenValid = youtubeTokenExpiryDate
    ? isAfter(new Date(youtubeTokenExpiryDate), new Date())
    : false;

  // Simple wallet check
  if (!address) {
    return (
      <div className="container mx-auto p-6 max-w-8xl">
        <Card>
          <CardContent className="p-6">
            <div className="text-center py-8">
              <Wallet className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-text-primary mb-2">
                Wallet Connection Required
              </h3>
              <p className="text-text-secondary">
                Please connect your wallet to access admin dashboard
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Admin address check
  const adminAddress = process.env.NEXT_PUBLIC_ADMIN_ADDRESS;
  if (adminAddress && address.toLowerCase() !== adminAddress.toLowerCase()) {
    return (
      <div className="container mx-auto p-6 max-w-8xl">
        <Card>
          <CardContent className="p-6">
            <div className="text-center py-8">
              <XCircle className="h-12 w-12 text-red-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-text-primary mb-2">
                Admin Access Required
              </h3>
              <p className="text-text-secondary">
                Only admin wallet can access this dashboard
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (showYouTube) {
    return (
      <div className="container mx-auto p-6 max-w-8xl">
        <Button variant="ghost" onClick={() => setShowYouTube(false)} className="mb-6">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Dashboard
        </Button>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Youtube className="h-6 w-6" />
              Connect Your YouTube Channel
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center py-8">
            <p className="text-text-secondary mb-6">
              Connect your YouTube channel to enable livestreaming functionality
            </p>
            <Button asChild size="lg" className="bg-red-500 hover:bg-red-600">
              <a href="/api/auth" className="flex items-center gap-2 text-text-primary">
                <Youtube className="h-5 w-5 text-text-primary" />
                Connect YouTube
              </a>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 max-w-8xl">
      <Card className="mb-8">
        <CardContent className="p-6">
          <div className="flex gap-4">
            {isTokenValid ? (
              <p className="text-sm text-gray-500">
                YouTube token expires on:{" "}
                {format(new Date(youtubeTokenExpiryDate || ""), "MM/dd/yyyy hh:mm a")}
              </p>
            ) : (
              <Button
                onClick={() => setShowYouTube(true)}
                className="flex-1 bg-red-500 hover:bg-red-600 text-text-primary"
              >
                <Youtube className="mr-2 h-4 w-4 text-text-primary" />
                YouTube Setup
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between text-text-primary">
          <CardTitle>Booking Requests</CardTitle>
          <Button variant="outline" size="sm" onClick={fetchBookings}>
            <RefreshCw className="mr-2 h-4 w-4" />
            Refresh
          </Button>
        </CardHeader>
        <CardContent>
          {!Array.isArray(bookings) || bookings.length === 0 ? (
            <div className="text-center py-8 text-gray-500 text-text-primary">
              <p className="text-sm">No booking requests</p>
            </div>
          ) : (
            <div className="space-y-4">
              {bookings.map((booking) => (
                <Card key={booking.id}>
                  <CardContent className="pt-6">
                    <div className="flex flex-col space-y-4">
                      <div className="flex items-start justify-between">
                        <div>
                          <h3 className="font-semibold text-lg text-text-primary">{booking.title}</h3>
                          {booking.description && (
                            <p className="text-gray-600 mt-1 text-text-secondary">{booking.description}</p>
                          )}
                        </div>
                        <Badge variant="secondary" className={getStatusColor(booking.status)}>
                          {booking.status}
                        </Badge>
                      </div>
                      <div className="grid grid-cols-2 gap-4 text-sm text-gray-600">
                        <div className="flex items-center gap-2 text-text-secondary">
                          <Calendar className="h-4 w-4" />
                          {booking.date}
                        </div>
                        <div className="flex items-center gap-2 text-text-secondary">
                          <Clock className="h-4 w-4" />
                          {booking.time} ({booking.duration} minutes)
                        </div>
                        <div className="flex items-center gap-2 col-span-2 text-text-secondary">
                          <Wallet className="h-4 w-4" />
                          {booking.walletAddress}
                        </div>
                      </div>
                      <p className="text-xs text-gray-500 text-text-secondary">
                        Booked on: {new Date(booking.createdAt).toLocaleString()}
                      </p>
                      {booking.status === "PENDING" && (
                        <div className="flex gap-2">
                          <Button
                            onClick={() => updateBookingStatus(booking.id, "APPROVED")}
                            className="flex-1 bg-green-500 hover:bg-green-600"
                          >
                            <CheckCircle className="mr-2 h-4 w-4" />
                            Approve
                          </Button>
                          <Button
                            onClick={() => updateBookingStatus(booking.id, "REJECTED")}
                            variant="destructive"
                            className="flex-1"
                          >
                            <XCircle className="mr-2 h-4 w-4" />
                            Reject
                          </Button>
                        </div>
                      )}
                      {booking.status === "APPROVED" && (
                        <Button
                          onClick={() => updateBookingStatus(booking.id, "COMPLETED")}
                          className="w-full bg-blue-500 hover:bg-blue-600"
                        >
                          <Flag className="mr-2 h-4 w-4" />
                          Mark Complete
                        </Button>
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
