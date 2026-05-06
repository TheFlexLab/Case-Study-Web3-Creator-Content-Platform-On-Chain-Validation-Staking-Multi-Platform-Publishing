"use client";
import Image from "next/image";
import { ChevronRight } from "lucide-react";
import { useRef } from "react";

const storyImages = [
  "/storiesslider/image1.png", "/storiesslider/image2.png", "/storiesslider/image3.png",
  "/storiesslider/image4.png", "/storiesslider/image5.png", "/storiesslider/image6.png",
];

export default function StoriesSlider() {
  const scrollRef = useRef<HTMLDivElement>(null);

  const scrollRight = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollLeft += 100;
    }
  };

  // const scrollLeft = () => {
  //   if (scrollRef.current) {
  //     scrollRef.current.scrollLeft -= 100;
  //   }
  // };

  return (
    <div className="shadow p-2 rounded-xl mt-2 flex min-h-[80px] bg-card">
      {/* Left 1/4 Side */}
      <div className="w-[23%] pr-2 border-r-2 border-gray-300 flex flex-col justify-between items-center">
        <div className="flex flex-col justify-between h-full py-4">
          <button className="bg-[#2C88FA] text-white px-3 py-1 shadow-bottom rounded-2xl text-sm">Top Validator</button>
          <button className="bg-[#2C88FA] text-white px-3 py-1 shadow-bottom rounded-2xl text-sm">Content Creator</button>
        </div>
      </div>

 {/* Right 3/4 Side */}
      <div className="w-3/4 pl-2 flex flex-col justify-between mb-2">
        {/* Heading */}
        <h3 className="text-lg text-text-secondary font-semibold mb-2 ml-6">Stories</h3>

        {/* Image scroll section with arrows centered */}
        <div className="flex items-center w-full ml-6">
          {/* Left Arrow */}
          {/* <button onClick={scrollLeft} className="text-gray-500 hover:text-black mx-2">
            <ChevronLeft size={24} />
          </button> */}

          {/* Scrollable images */}
          <div
            ref={scrollRef}
            className="flex gap-4 overflow-x-auto no-scrollbar"
          >
            {storyImages.map((src, idx) => (
              <Image
                key={idx}
                src={src}
                alt={`Story ${idx}`}
                width={60}
                height={60}
                // className="rounded-lg border border-gray-300"
              />
            ))}
          </div>

          {/* Right Arrow */}
          <button onClick={scrollRight} className="text-text-secondary hover:text-black mx-2 pl-6">
            <ChevronRight size={24} />
          </button>
        </div>
      </div>
    </div>
  );
}