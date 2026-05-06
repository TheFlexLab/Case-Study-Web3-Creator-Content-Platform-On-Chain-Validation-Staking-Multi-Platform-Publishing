"use client";

import { useState } from "react";
// import { Label } from "./ui/label";
import { Input } from "./ui/input";
import { Button } from "./ui/button";
import { Textarea } from "./ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import AiAnalyzedContents from "./AiAnalyzedContents";
import Content from "./Content";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { Card } from "./ui/card";
import { useEth } from "@/context/EthContext";

export default function AiValidations() {
  const queryClient = useQueryClient();
  const { address } = useEth();
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [image, setImage] = useState<File | null>(null);
  const [video, setVideo] = useState<File | null>(null);
  const [loadingText, setLoadingText] = useState(false);
  const [loadingFile, setLoadingFile] = useState(false);
  const [loadingImage, setLoadingImage] = useState(false);
  const [loadingVideo, setLoadingVideo] = useState(false);

  // Handle text analysis
  const handleTextSubmit = async () => {
    if (!text) return toast.warning("Please enter text");
    if (!address) return toast.warning("Please connect your wallet first");

    setLoadingText(true);
    try {
      const response = await fetch("/api/analyze-text", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, walletAddress: address }),
      });

      if (!response.ok) {
        throw new Error("Server error");
      }

      await response.json();
      toast.success("Text analyzed successfully!");
      queryClient.invalidateQueries({ queryKey: ["analyzed-contents"] });
    } catch (error) {
      toast.error("Failed to analyze text");
    } finally {
      setLoadingText(false);
    }
  };

  // Handle image upload
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setImage(e.target.files[0]);
    }
  };

  // Handle image analysis
  const handleImageSubmit = async () => {
    if (!image) return toast.warning("Please upload an image");
    if (!address) return toast.warning("Please connect your wallet first");

    setLoadingImage(true);
    const formData = new FormData();
    formData.append("image", image);
    formData.append("walletAddress", address);

    try {
      const response = await fetch("/api/analyze-image", {
      method: "POST",
      body: formData,
      });

      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        toast.error(
          result?.details?.message ||
            result?.error ||
            "Error analyzing image. Please try again."
        );
        return;
      }

      toast.success("Image analyzed successfully!");
      queryClient.invalidateQueries({ queryKey: ["analyzed-contents"] });
    } catch (e) {
      toast.error("Error analyzing image. Please try again.");
    } finally {
      setLoadingImage(false);
    }
  };

  // Handle video upload
  const handleVideoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setVideo(file);
    }
  };

  // Handle Video analysis
  const handleVideoSubmit = async () => {
    if (!video) return toast.warning("Please upload a video");
    if (!address) return toast.warning("Please connect your wallet first");

    setLoadingVideo(true);
    const formData = new FormData();
    formData.append("video", video);
    formData.append("walletAddress", address);

    try {
      const response = await fetch("/api/analyze-video", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error("Failed to analyze video");
      }

      await response.json();
      queryClient.invalidateQueries({ queryKey: ["analyzed-contents"] });
    } catch (error) {
      console.error("Video Analysis Error:", error);
      toast.error("Error analyzing video. Please try again.");
    } finally {
      setLoadingVideo(false);
    }
  };

  // Handle file upload
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  // Handle file analysis
  const handleFileSubmit = async () => {
    if (!file) return toast.warning("Please upload an file");
    if (!address) return toast.warning("Please connect your wallet first");

    setLoadingFile(true);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("walletAddress", address);

    const response = await fetch("/api/analyze-file", {
      method: "POST",
      body: formData,
    });

    await response.json();
    setLoadingFile(false);
    queryClient.invalidateQueries({ queryKey: ["analyzed-contents"] });
  };

  return (
    <div className="w-full flex flex-col gap-4 font-play">
      {/* {" "} */}
      {/* Full width + vertical gap */}
      {/* Card 1 - Tabs */}
      <Card className="w-full p-6 border rounded-2xl text-text-primary shadow-none">
        <Tabs defaultValue="text" className="text-text-primary w-full">
          <div className="flex flex-col gap-4 w-full">
            {/* Row 1: Heading + Tabs in one line */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full">
              <h2 className="text-lg font-bold shrink-0">1. AI Validations</h2>
              <TabsList className="inline-flex h-9 items-center rounded-lg p-1 bg-muted/50 w-full sm:w-auto shrink-0">
                <TabsTrigger value="text" className="flex-1 sm:flex-none min-w-0 px-3">Text</TabsTrigger>
                <TabsTrigger value="file" className="flex-1 sm:flex-none min-w-0 px-3">File</TabsTrigger>
                <TabsTrigger value="image" className="flex-1 sm:flex-none min-w-0 px-3">Image</TabsTrigger>
                <TabsTrigger value="video" className="flex-1 sm:flex-none min-w-0 px-3">Video</TabsTrigger>
              </TabsList>
            </div>

            {/* Row 2: Input area - fixed min-height so layout doesn't jump */}
            <div className="min-h-[120px] w-full">
              <TabsContent
                value="text"
                className="m-0 flex flex-col gap-2 text-text-primary"
              >
                <Textarea
                  id="message"
                  placeholder="Type your message here"
                  value={text}
                  className="w-full border rounded-2xl min-h-[100px] text-text-primary bg-background"
                  onChange={(e) => setText(e.target.value)}
                />
              </TabsContent>

              <TabsContent value="file" className="m-0 flex flex-col gap-2">
                <Input
                  id="file"
                  type="file"
                  className="w-full border rounded-2xl bg-background text-text-primary"
                  onChange={handleFileChange}
                />
              </TabsContent>

              <TabsContent value="image" className="m-0 flex flex-col gap-2">
                <Input
                  id="picture"
                  type="file"
                  accept="image/*"
                  className="w-full border rounded-2xl bg-background"
                  onChange={handleImageChange}
                />
              </TabsContent>

              <TabsContent value="video" className="m-0 flex flex-col gap-2">
                <Input
                  id="video"
                  type="file"
                  accept="video/*"
                  className="w-full border rounded-2xl bg-background shadow-bottom"
                  onChange={handleVideoChange}
                />
              </TabsContent>
            </div>

            {/* Row 3: Analyze button - always directly below input */}
            <div className="w-full">
              <TabsContent value="text" className="m-0">
                <Button
                  className="w-full sm:w-auto min-w-[140px] rounded-2xl bg-background shadow-[0_4px_6px_-1px_rgba(0,0,0,0.25)]"
                  variant="outline"
                  size="sm"
                  onClick={handleTextSubmit}
                  disabled={loadingText || !text.trim()}
                >
                  {loadingText ? "Analyzing..." : "Analyze Text"}
                </Button>
              </TabsContent>
              <TabsContent value="file" className="m-0">
                <Button
                  className="w-full sm:w-auto min-w-[140px] rounded-2xl bg-background shadow-[0_4px_6px_-1px_rgba(0,0,0,0.25)]"
                  variant="outline"
                  size="sm"
                  onClick={handleFileSubmit}
                  disabled={loadingFile || !file}
                >
                  {loadingFile ? "Analyzing..." : "Analyze File"}
                </Button>
              </TabsContent>
              <TabsContent value="image" className="m-0">
                <Button
                  className="w-full sm:w-auto min-w-[140px] rounded-2xl bg-background shadow-[0_4px_6px_-1px_rgba(0,0,0,0.25)]"
                  variant="outline"
                  size="sm"
                  onClick={handleImageSubmit}
                  disabled={loadingImage || !image}
                >
                  {loadingImage ? "Analyzing..." : "Analyze Image"}
                </Button>
              </TabsContent>
              <TabsContent value="video" className="m-0">
                <Button
                  className="w-full sm:w-auto min-w-[140px] rounded-2xl bg-background shadow-[0_4px_6px_-1px_rgba(0,0,0,0.25)]"
                  variant="outline"
                  size="sm"
                  onClick={handleVideoSubmit}
                  disabled={loadingVideo || !video}
                >
                  {loadingVideo ? "Analyzing..." : "Analyze Video"}
                </Button>
              </TabsContent>
            </div>
          </div>
        </Tabs>
      </Card>
      {/* Card 2 - AI Analyzed Content */}
      <Card className="w-full p-6 border rounded-2xl text-text-primary shadow-none">
        <AiAnalyzedContents />
      </Card>
      {/* Card 3 - Content */}
      <Card className="w-full p-6 border rounded-2xl text-text-primary shadow-none">
        <Content />
      </Card>
    </div>
  );
}
