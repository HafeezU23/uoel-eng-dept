import axios from "axios";
import React, { useState, useMemo, useRef } from "react";
import { parseTimetableCSV } from "./utils"; // Assuming you kept the utils file from the previous step
import { toPng, toBlob } from "html-to-image";
import Footer from "./components/Footer";
import Navbar from "./components/Navbar";

const App = () => {
  const [loading, setLoading] = useState(false);
  const [selectedShift, setSelectedShift] = useState(null);
  const [schedules, setSchedules] = useState([]);
  const [selectedClassId, setSelectedClassId] = useState("");

  const timetableRef = useRef(null);

  // URLs
  // URLs
  const EVE_URL = import.meta.env.VITE_EVENING_SHEET_URL;
  const MORN_URL = import.meta.env.VITE_MORNING_SHEET_URL;

  // Fetch Data
  const fetchData = async (shift) => {
    setLoading(true);
    setSelectedShift(shift);
    setSchedules([]);
    setSelectedClassId("");

    try {
      const url = shift === "Morning" ? MORN_URL : EVE_URL;
      let response = await axios.get(url);
      const parsedData = parseTimetableCSV(response.data);
      setSchedules(parsedData);
    } catch (error) {
      console.error("Error fetching Data:", error);
    } finally {
      setLoading(false);
    }
  };

  const activeSchedule = schedules.find(
    (s) => s.id.toString() === selectedClassId,
  );

  // Helper: Group the flat list of classes by Day
  // Result: { "Monday": [class1, class2], "Tuesday": [class3] ... }
  const groupedTimetable = useMemo(() => {
    if (!activeSchedule) return {};

    // Define explicit order if you want sorted days
    const dayOrder = [
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
      "Sunday",
    ];

    const grouped = activeSchedule.timetable.reduce((acc, curr) => {
      const day = curr.day.trim();
      if (!day) return acc; // Skip empty days
      if (!acc[day]) acc[day] = [];
      acc[day].push(curr);
      return acc;
    }, {});

    // Sort keys based on dayOrder
    return Object.keys(grouped)
      .sort((a, b) => dayOrder.indexOf(a) - dayOrder.indexOf(b))
      .reduce((obj, key) => {
        obj[key] = grouped[key];
        return obj;
      }, {});
  }, [activeSchedule]);

  const handleDownload = async () => {
    if (!timetableRef.current) return;
    try {
      const node = timetableRef.current;
      const width = node.scrollWidth;
      const height = node.scrollHeight;

      // Calculate scale to target ~3564px width
      const targetWidth = 3564;
      const pixelRatio = targetWidth / width;

      const dataUrl = await toPng(node, {
        cacheBust: true,
        pixelRatio: pixelRatio,
        width: width,
        height: height,
        style: {
          transform: "scale(1)",
          transformOrigin: "top left",
          width: `${width}px`,
          height: `${height}px`,
        },
      });
      const link = document.createElement("a");
      link.href = dataUrl;
      link.download = `${activeSchedule.program}_Timetable.png`;
      link.click();
    } catch (err) {
      console.error("Error generating image:", err);
    }
  };

  const handleShare = async () => {
    if (!timetableRef.current) return;
    try {
      const blob = await toBlob(timetableRef.current, { cacheBust: true });
      if (!blob) return;

      const file = new File([blob], "timetable.png", { type: "image/png" });
      if (navigator.share) {
        await navigator.share({
          files: [file],
          title: "Timetable",
          text: `Check out the timetable for ${activeSchedule.program}`,
        });
      } else {
        alert("Sharing is not supported on this device/browser.");
      }
    } catch (err) {
      console.error("Error sharing:", err);
    }
  };

  // Color Palette for cards (Green, Yellow, Blue)
  const cardColors = ["bg-[#e6f4ea]", "bg-[#fff8e1]", "bg-[#e3f2fd]"];

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-gray-50 p-6 font-sans text-gray-800">
        {/* --- Control Panel (Shift & Class Selection) --- */}
        <div className="max-w-7xl w-full mx-auto mb-10 flex flex-col md:flex-row gap-4 items-center justify-between no-print">
          <div className="flex justify-start w-full items-center gap-4">
            <button
              onClick={() => fetchData("Morning")}
              className={`px-6 py-2 rounded border-2 font-bold uppercase tracking-wider transition-all
              ${selectedShift === "Morning" ? "bg-black text-white border-black" : "bg-white text-gray-500 border-gray-300 hover:border-black"}`}
            >
              Morning
            </button>
            <button
              onClick={() => fetchData("Evening")}
              className={`px-6 py-2 rounded border-2 font-bold uppercase tracking-wider transition-all
              ${selectedShift === "Evening" ? "bg-black text-white border-black" : "bg-white text-gray-500 border-gray-300 hover:border-black"}`}
            >
              Evening
            </button>
          </div>

          <div className="flex gap-4 w-full md:w-auto mt-4 md:mt-0">
            {schedules.length > 0 && (
              <div className="w-full md:w-96">
                <select
                  className="w-full p-3 bg-white border-2 border-gray-300 rounded focus:border-black focus:outline-none font-medium"
                  value={selectedClassId}
                  onChange={(e) => setSelectedClassId(e.target.value)}
                >
                  <option value="">-- Select Your Section --</option>
                  {schedules.map((sch) => (
                    <option key={sch.id} value={sch.id}>
                      {sch.program} - {sch.semester} ({sch.session})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>

        {/* --- Loading State --- */}
        {loading && (
          <div className="text-center py-20 text-gray-400 font-mono animate-pulse">
            LOADING DATA...
          </div>
        )}

        {/* --- Main Timetable View --- */}
        {activeSchedule && (
          <div className="max-w-7xl mx-auto">
            {/* Download/Share Buttons */}
            <div className="flex justify-end gap-3 mb-4 no-print">
              <button
                onClick={handleDownload}
                className="bg-black text-white px-4 py-2 font-bold text-sm uppercase tracking-wider hover:bg-gray-800 transition-colors"
                id="download-btn"
              >
                Download Image
              </button>
              <button
                onClick={handleShare}
                className="bg-gray-200 text-black px-4 py-2 font-bold text-sm uppercase tracking-wider hover:bg-gray-300 transition-colors"
                id="share-btn"
              >
                Share
              </button>
            </div>

            <div className="overflow-x-auto pb-4">
              <div
                ref={timetableRef}
                className="min-w-[900px] border-2 border-black bg-white p-1"
              >
                {" "}
                {/* Outer thick border */}
                {/* 1. Header Section */}
                <div className="p-8 border-b-2 border-black">
                  <div className="flex justify-between items-start">
                    <div className="flex flex-col gap-4">
                      <p className="text-gray-400 font-mono text-sm uppercase tracking-widest">
                        // Timetable
                      </p>
                      <h1 className="text-lg md:text-2xl font-black uppercase tracking-tighter text-gray-900 leading-relaxed mb-4">
                        {activeSchedule.program}
                      </h1>
                      <div className="flex gap-2">
                        <p className="text-sm font-bold text-gray-600">
                          Semester: {activeSchedule.semester}
                        </p>
                        <p className="text-sm font-bold text-gray-600">
                          Session: {activeSchedule.session}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
                {/* 2. Days Loop */}
                <div className="flex flex-col">
                  {Object.keys(groupedTimetable).map((day, dayIndex) => (
                    <div
                      key={day}
                      className="border-b-2 border-black last:border-b-0"
                    >
                      {/* Day Name Header */}
                      <div className="bg-white px-4 py-2 border-b border-dashed border-gray-300">
                        <h2 className="text-lg font-bold uppercase tracking-widest">
                          {day}
                        </h2>
                      </div>

                      {/* Grid of Classes */}
                      <div className="grid grid-cols-4 divide-x divide-gray-200 border-b border-gray-200">
                        {groupedTimetable[day].map((item, idx) => {
                          // Cycle through colors based on index
                          const bgColor = cardColors[idx % 3];

                          return (
                            <div
                              key={idx}
                              className={`p-3 flex flex-col h-full ${bgColor}`}
                            >
                              {/* Time Row */}
                              <div className="mb-2 pb-1 border-b border-dotted border-gray-400/50 flex justify-between items-center">
                                <span className="font-mono text-[10px] font-bold text-gray-600">
                                  {item.time}
                                </span>
                              </div>

                              {/* Course Title */}
                              <h3 className="font-bold text-sm leading-snug mb-1 text-gray-900">
                                {item.title}
                              </h3>

                              {/* Teacher Name */}
                              <p className="text-xs font-medium text-gray-600 mb-2 mt-auto">
                                {item.teacher}
                              </p>

                              {/* Room Badge */}
                              <div>
                                <span className="inline-block bg-gray-200/80 px-2 py-0.5 text-[10px] font-bold text-gray-700 uppercase tracking-wide">
                                  Room {item.room}
                                </span>
                              </div>
                            </div>
                          );
                        })}

                        {/* Fill empty cells if needed for grid alignment (Optional visual tweak) */}
                        {[
                          ...Array(
                            Math.max(0, 4 - groupedTimetable[day].length),
                          ),
                        ].map((_, i) => (
                          <div key={`empty-${i}`} className="bg-white"></div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                {/* Footer */}
                <div className="p-4 border-t-2 border-black flex justify-between text-[10px] text-gray-400 font-mono uppercase">
                  <span>Generated by uoel-eng-dept.netlify.app</span>
                  <span>Developed with ♥ by Hafeez Ullah</span>
                </div>
              </div>
            </div>
          </div>
        )}
        <Footer />
      </div>
    </>
  );
};

export default App;
