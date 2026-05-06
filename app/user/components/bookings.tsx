"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useEth } from "@/context/EthContext";
import { RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useEffect, useState } from "react";
import ContentValidationAbi from "@/contracts/ContentValidation.json";
import axios from "axios";
import { toast } from "sonner";

interface Booking {
  id: string;
  title: string;
  description?: string;
  walletAddress: string;
  date: string;
  time: string;
  duration: number;
  status: "PENDING" | "approved" | "REJECTED" | "COMPLETED" | "CANCELLED" | "STREAMING";
  createdAt: string;
  updatedAt: string;
  instagramUrl: string;
  isPostedOnXValid: boolean;
}

export default function Bookings() {
  const { address, getContract, initializeContracts } = useEth();
  const [contractsInitialized, setContractsInitialized] = useState(false);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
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
  const fetchBookings = async () => {
    setLoading(true);
    try {
      if (!address) {
        setBookings([]);
        toast.warning("Please connect your wallet");
        setLoading(false);
        return;
      }

      // Ensure the address is properly formatted
      const formattedAddress = address.toLowerCase();

      const res = await axios.get(
        `/api/instagram/bookings?walletAddress=${formattedAddress}`
      );
      const fetchedBookings = Array.isArray(res.data) ? res.data : [];

      setBookings(fetchedBookings);
      setLoading(false);
    } catch (err) {
      console.error("Error fetching bookings:", err);
      setBookings([]);
      setLoading(false);
      toast.error("Failed to fetch bookings");
    }
  };

  // Log when wallet address changes
  useEffect(() => {
    fetchBookings();
  }, [address]);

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
      console.log("booking.instagramUrl", booking.instagramUrl);
      const tx = await contentValidationContract.submitContent(booking.instagramUrl, 0);
      const receipt = await tx.wait();

      if (receipt.status === 1) {
        // const res = await axios.patch(`/api/bookings/${booking.id}`, {
        //   status: "COMPLETED",
        //   isPostedOnXValid: true,
        // });
        // if (res.status === 200) {
        toast.success("Content posted on XValid platform to earn tokens");
        // Refresh bookings after successful post
        fetchBookings();
      } else {
        toast.error("Failed to post content on XValid platform");
      }
    } catch (error: any) {
      console.error("Error posting content:", error);
      toast.error("Failed to post content: " + (error?.message || "Unknown error"));
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "approved":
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
  return (
    <Card className="my-2">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Your Bookings</CardTitle>
        <Button variant="outline" size="sm" onClick={fetchBookings} disabled={loading} className="text-text-primary">
          <RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} />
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
                        <h3 className="font-semibold text-lg">{booking.title}</h3>
                        {booking.description && (
                          <p className="text-gray-600 mt-1">{booking.description}</p>
                        )}
                      </div>
                      <Badge
                        variant="secondary"
                        className={getStatusColor(booking.status)}
                      >
                        {booking.status}
                      </Badge>
                    </div>
                    {/* <div className="flex items-center gap-4 text-sm text-gray-600">
                                <div className="flex items-center">
                                  <Calendar className="h-4 w-4 mr-1" />
                                  {booking.date}
                                </div>
                                <div className="flex items-center">
                                  <Clock className="h-4 w-4 mr-1" />
                                  {booking.time} ({booking.duration} minutes)
                                </div>
                              </div> */}
                    <p className="text-xs text-gray-500">
                      Booked on: {new Date(booking.createdAt).toLocaleString()}
                    </p>
                    {booking.status === "approved" && (
                      <Button
                        onClick={() => handlePostOnXValid(booking)}
                        className="w-full mt-2"
                      >
                        Post on XValid platform to earn tokens
                      </Button>
                    )}

                    {booking.status === "COMPLETED" && booking.isPostedOnXValid && (
                      <p className="w-full mt-2">
                        Content already posted on XValid platform to earn tokens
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
  );
}
