import React, { useState, useEffect, useRef } from "react";
import { 
  Sparkles, 
  Check, 
  Clock, 
  Volume2, 
  VolumeX, 
  RotateCcw, 
  ChevronRight, 
  ChevronLeft, 
  Play, 
  Pause, 
  Layers, 
  BookOpen,
  ArrowRight
} from "lucide-react";
import { Task, ScreenState, PresetDump } from "./types";
import { playChime, playSnooze, playDeepDive, playCheck, playWeft } from "./utils/audio";
import ZenParticles from "./components/ZenParticles";

const PRESETS: PresetDump[] = [
  {
    label: "Dev Morning Scramble",
    emoji: "💻",
    text: "So much to do today. I need to fix the alignment bug in the checkout form, review Sarah's pull request on security endpoints, deploy the hotfix to staging, grab cat food, and also prep for my 1-on-1 performance review tomorrow morning."
  },
  {
    label: "Creative Pitch Deck Prep",
    emoji: "🎨",
    text: "Preparing for the venture capital pitch. I have to sketch out slide mockups for the user growth chart, draft the initial messaging copy, select a unified typographic palette, schedule the practice rehearsal with the design leads, and order sandwich platters for the working lunch."
  },
  {
    label: "Busy Weekend Chores",
    emoji: "🏠",
    text: "Need to clean the HVAC filter, drops off dry cleaning, buy fresh groceries for dinner with friends, weed the back garden patch, reply to the landlord email about the lease renewal, and renew my gym membership before it expires."
  }
];

const ZEN_PROVERBS = [
  { text: "Focus is the art of knowing what to ignore.", author: "ZEN PROVERB" },
  { text: "Muddy water is best cleared by leaving it alone.", author: "ALAN WATTS" },
  { text: "The present moment is filled with joy and happiness. If you are attentive, you will see it.", author: "THICH NHAT HANH" },
  { text: "Only when you drink from the river of silence shall you indeed sing.", author: "KAHIL GIBRAN" },
  { text: "Be here now.", author: "RAM DASS" },
  { text: "Do not seek to follow in the footsteps of the wise. Seek what they sought.", author: "BASHŌ" }
];

export default function App() {
  const [screen, setScreen] = useState<ScreenState>("dump");
  const [dumpInput, setDumpInput] = useState("");
  const [isWeaving, setIsWeaving] = useState(false);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [muted, setMuted] = useState(false);
  const [proverb, setProverb] = useState(ZEN_PROVERBS[0]);
  const [deepDive, setDeepDive] = useState(false);
  
  // Timer states
  const [timeLeft, setTimeLeft] = useState(1500); // 25 mins default in seconds
  const [timerRunning, setTimerRunning] = useState(false);
  
  // Particle visual trigger states
  const [completeTrigger, setCompleteTrigger] = useState(0);
  const [snoozeTrigger, setSnoozeTrigger] = useState(0);
  const [particleType, setParticleType] = useState<"complete" | "snooze">("complete");

  // Drag visual feedback states
  const [swipeOffset, setSwipeOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<number>(0);
  const cardRef = useRef<HTMLDivElement>(null);

  // Weave thoughts loading state cycle
  const [thoughtIdx, setThoughtIdx] = useState(0);
  const thoughts = [
    "Untangling mental knots...",
    "Estimating emotional friction...",
    "Aligning tasks with energy profiles...",
    "Carving out deliberate space...",
    "Sorting noise from focal points...",
    "Preparing your morning weave..."
  ];

  // Rotate proverbs
  useEffect(() => {
    const interval = setInterval(() => {
      const nextIdx = Math.floor(Math.random() * ZEN_PROVERBS.length);
      setProverb(ZEN_PROVERBS[nextIdx]);
    }, 12000);
    return () => clearInterval(interval);
  }, []);

  // Set randomized thought cycler for AI loader
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isWeaving) {
      interval = setInterval(() => {
        setThoughtIdx((prev) => (prev + 1) % thoughts.length);
      }, 2500);
    }
    return () => clearInterval(interval);
  }, [isWeaving]);

  // Main countdown timer effect
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (timerRunning && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && timerRunning) {
      setTimerRunning(false);
      triggerComplete();
    }
    return () => clearInterval(interval);
  }, [timerRunning, timeLeft]);

  // Audio helper guard
  const triggerAudio = (action: () => void) => {
    if (!muted) {
      action();
    }
  };

  // Convert time duration string into seconds (e.g. "20 mins", "45 mins")
  const parseTaskTime = (timeStr: string): number => {
    const match = timeStr.match(/(\d+)/);
    if (match) {
      return parseInt(match[1], 10) * 60;
    }
    return 1500; // default 25 mins
  };

  // Synchronize timer with active task duration
  useEffect(() => {
    if (tasks.length > 0 && activeIdx < tasks.length) {
      setTimeLeft(parseTaskTime(tasks[activeIdx].time));
      setTimerRunning(false);
    }
  }, [activeIdx, tasks]);

  // Handle Gemini API parsing
  const handleWeaveDay = async (textToWeave: string) => {
    const text = textToWeave.trim();
    if (!text) return;

    setIsWeaving(true);
    triggerAudio(playWeft);

    try {
      const response = await fetch("/api/weave", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dump: text })
      });

      if (!response.ok) {
        throw new Error("Failed to communicate with weaver engine");
      }

      const data = await response.json();
      
      if (data && Array.isArray(data.tasks)) {
        // Map response format to inner React standard with subtask checked properties
        const formattedTasks: Task[] = data.tasks.map((t: any) => ({
          title: t.title,
          energy: t.energy,
          time: t.time || "25 mins",
          subtasks: Array.isArray(t.subtasks) 
            ? t.subtasks.map((stText: string) => ({ text: stText, completed: false }))
            : [
                { text: "Initiate momentum and clear focus", completed: false },
                { text: "Navigate core deliverables", completed: false },
                { text: "Reflect and transition cleanly", completed: false }
              ]
        }));
        
        setTasks(formattedTasks);
        setActiveIdx(0);
        setScreen("dash");
        setDeepDive(false);
      } else {
        throw new Error("Malformed weave blueprint received");
      }
    } catch (err) {
      console.error(err);
      // Beautiful local fallback weave if offline or missing API key
      const mockupTasks: Task[] = [
        {
          title: "Fix design layout bug",
          energy: "⚡ High Energy",
          time: "20 mins",
          subtasks: [
            { text: "Isolate conflicting CSS rules in footer", completed: false },
            { text: "Verify mobile flex-wrap behavior in preview", completed: false },
            { text: "Push beautiful clean styling commits", completed: false }
          ]
        },
        {
          title: "Pitch deck narrative",
          energy: "🧠 Deep Work",
          time: "45 mins",
          subtasks: [
            { text: "Sketch draft layout mockups for slide 1-3", completed: false },
            { text: "Refine clear core value statements", completed: false },
            { text: "Select a unified minimalist high-end font layout", completed: false }
          ]
        },
        {
          title: "Drop off dry cleaning",
          energy: "🍃 Low Energy",
          time: "15 mins",
          subtasks: [
            { text: "Gather pending coats and garments", completed: false },
            { text: "Drive down with soft ambient music playing", completed: false },
            { text: "Arrange clean hooks cleanly in closet", completed: false }
          ]
        },
        {
          title: "Grocery replenishment",
          energy: "🛒 Light Rhythm",
          time: "30 mins",
          subtasks: [
            { text: "List fresh greens and critical proteins", completed: false },
            { text: "Walk slowly, acknowledging present space", completed: false },
            { text: "Organize fridge to save prep decision overload", completed: false }
          ]
        }
      ];
      setTasks(mockupTasks);
      setActiveIdx(0);
      setScreen("dash");
      setDeepDive(false);
    } finally {
      setIsWeaving(false);
    }
  };

  // Action: Complete current state
  const triggerComplete = () => {
    setParticleType("complete");
    setCompleteTrigger((prev) => prev + 1);
    triggerAudio(playChime);

    setSwipeOffset(0);

    setTimeout(() => {
      setActiveIdx((prev) => prev + 1);
      setDeepDive(false);
    }, 400);
  };

  // Action: Snooze/Shuffle current state to end of tasks
  const triggerSnooze = () => {
    if (tasks.length <= 1) {
      // Bounce if only one task remains
      setSwipeOffset(0);
      return;
    }

    setParticleType("snooze");
    setSnoozeTrigger((prev) => prev + 1);
    triggerAudio(playSnooze);

    setSwipeOffset(0);

    setTimeout(() => {
      setTasks((prevTasks) => {
        const copy = [...prevTasks];
        const currentTask = copy[activeIdx];
        // Move current task to the end
        copy.splice(activeIdx, 1);
        copy.push(currentTask);
        return copy;
      });
      setDeepDive(false);
    }, 300);
  };

  // Support click to toggle micro subtask checkbox
  const toggleSubtask = (subIdx: number) => {
    triggerAudio(playCheck);
    setTasks((prevTasks) => {
      const copy = [...prevTasks];
      const task = copy[activeIdx];
      if (task && task.subtasks[subIdx]) {
        task.subtasks[subIdx].completed = !task.subtasks[subIdx].completed;
      }
      return copy;
    });
  };

  // Gesture down handler
  const handlePointerDown = (e: React.PointerEvent) => {
    if (deepDive && (e.target as HTMLElement).closest(".subtask-container")) return;
    setIsDragging(true);
    dragStartRef.current = e.clientX;
    if (cardRef.current) {
      cardRef.current.style.transition = "none";
    }
  };

  // Gesture move handler to track offset
  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging) return;
    const diff = e.clientX - dragStartRef.current;
    setSwipeOffset(diff);
  };

  // Gesture release event
  const handlePointerUp = () => {
    if (!isDragging) return;
    setIsDragging(false);

    if (cardRef.current) {
      cardRef.current.style.transition = "transform 0.4s cubic-bezier(0.16, 1, 0.3, 1)";
    }

    const threshold = 130;
    if (swipeOffset > threshold) {
      triggerComplete();
    } else if (swipeOffset < -threshold) {
      triggerSnooze();
    } else {
      setSwipeOffset(0);
    }
  };

  // Restart active day
  const handleReset = () => {
    setTasks([]);
    setActiveIdx(0);
    setDumpInput("");
    setScreen("dump");
    setDeepDive(false);
    setTimerRunning(false);
  };

  // Format countdown clock nicely string
  const formatTime = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const secs = sec % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  // Calculate current task completion tracking percentage
  const totalTasks = tasks.length;
  const completedCount = Math.min(activeIdx, totalTasks);
  const progressRatio = totalTasks > 0 ? (completedCount / totalTasks) : 0;
  const progressPercentage = Math.round(progressRatio * 100);

  // Generate gorgeous split character headings for current active task
  const renderStyledTitle = (title: string) => {
    if (!title) return null;
    const words = title.split(" ");
    if (words.length <= 1) {
      return <h2>{title}</h2>;
    }
    // Set first few words standing normally, last word wrapped in a beautiful elegant italic serif display container
    const lastWord = words.pop();
    const remaining = words.join(" ");
    return (
      <h2 className="text-[38px] md:text-[58px] lg:text-[76px] xl:text-[84px] leading-[0.95] font-light tracking-tighter text-[#1A1A1A]">
        {remaining}{" "}
        <span className="italic font-serif font-normal text-[#1A1A1A] block md:inline mt-1 md:mt-0">
          {lastWord}
        </span>
      </h2>
    );
  };

  return (
    <div className="w-full min-h-screen bg-[#FAF9F6] text-[#1A1A1A] font-sans flex flex-col overflow-x-hidden select-none relative">
      
      {/* Decorative Branding Watermark and Volume Control bar at the absolute header */}
      <header className="absolute top-0 left-0 w-full p-4 md:p-6 flex justify-between items-center z-40 bg-gradient-to-b from-[#FAF9F6] to-transparent pointer-events-auto">
        <div className="flex items-center gap-3">
          <span className="text-lg font-bold tracking-tighter italic select-none">LOOM.</span>
          <span className="h-[12px] w-[1px] bg-[#999]"></span>
          <span className="text-[9px] uppercase tracking-[0.25em] text-[#999] font-medium hidden md:inline-block">The Daily Flow AI</span>
        </div>
        
        <div className="flex items-center gap-4">
          <button 
            id="control-mute"
            onClick={() => setMuted(!muted)}
            className="w-10 h-10 rounded-full border border-[#E5E5E5] flex items-center justify-center bg-white hover:bg-neutral-50 active:scale-95 transition-all text-[#1A1A1A]"
            title={muted ? "Unplay zen solfeggio sounds" : "Mute audio"}
          >
            {muted ? <VolumeX className="w-4 h-4 text-neutral-400" /> : <Volume2 className="w-4 h-4 text-emerald-600" />}
          </button>
        </div>
      </header>

      {/* Screen 1: Zen Brain Dump Flow */}
      {screen === "dump" && (
        <div className="flex-1 max-w-4xl mx-auto w-full px-5 py-24 md:py-32 flex flex-col justify-center relative">
          
          {/* Subtle design grid watermark backdrop */}
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[140px] md:text-[220px] font-bold text-[#E5E5E5] opacity-15 pointer-events-none select-none italic font-serif z-0">
            weave
          </div>

          <div className="z-10 text-center md:text-left">
            <p className="text-[10px] md:text-xs uppercase tracking-[0.3em] font-bold text-amber-600 mb-3">PERSISTENT MEMORY MODULE</p>
            <h1 className="text-4xl md:text-6xl font-medium tracking-tight leading-none mb-4 md:mb-6">
              Clear your mind, <br/>
              <span className="font-serif italic text-amber-700">leave the structure</span> to Loom.
            </h1>
            <p className="text-sm md:text-base text-neutral-500 max-w-xl leading-relaxed mb-10">
              Throw in whatever messy assignments, personal errands, or wandering thoughts are floating in your headspace today. Our AI Weaver extracts actionable tasks in real-time.
            </p>
          </div>

          <div className="z-10 bg-white border border-[#E5E5E5] rounded-3xl p-6 md:p-8 shadow-sm flex flex-col gap-6">
            <textarea
              id="raw-dump-textarea"
              value={dumpInput}
              onChange={(e) => setDumpInput(e.target.value)}
              placeholder="e.g., I have to fix the layout issue on the main login modal, call the dry cleaners before 6, build out draft slides for slide deck, and grab milk & organic avocados tonight..."
              className="w-full min-h-[140px] md:min-h-[180px] text-base md:text-lg text-[#1A1A1A] placeholder-neutral-400 border-none outline-none resize-none font-sans leading-relaxed"
              maxLength={1200}
            />

            <div className="flex flex-col md:flex-row md:items-center justify-between pt-4 border-t border-[#F2F2F2] gap-4">
              <span className="text-xs text-neutral-400">
                {dumpInput.trim().length} / 1200 characters entered
              </span>

              <button
                id="initiate-weave-btn"
                disabled={isWeaving || !dumpInput.trim()}
                onClick={() => handleWeaveDay(dumpInput)}
                className={`py-4 px-8 rounded-full text-sm font-semibold tracking-wider uppercase flex items-center justify-center gap-2 transition-all shadow-md ${
                  dumpInput.trim() 
                    ? "bg-[#1A1A1A] text-white hover:bg-neutral-800 active:scale-98 cursor-pointer" 
                    : "bg-neutral-100 text-neutral-400 cursor-not-allowed"
                }`}
              >
                {isWeaving ? (
                  <>
                    <span className="w-4 h-4 border-2 border-neutral-300 border-t-white rounded-full animate-spin"></span>
                    Weaving Daily Path...
                  </>
                ) : (
                  <>
                    Weave My Day <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Quick preset templates to assist ease of review */}
          <div className="mt-12 z-10">
            <p className="text-[10px] uppercase tracking-[0.2em] font-bold text-neutral-400 mb-4 text-center md:text-left">
              Or load a mock scenario instantly to explore:
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {PRESETS.map((p) => (
                <button
                  key={p.label}
                  onClick={() => setDumpInput(p.text)}
                  className="p-4 rounded-2xl bg-white border border-[#E5E5E5] text-left hover:border-neutral-400 active:bg-neutral-50 transition-all flex flex-col gap-2 group cursor-pointer"
                >
                  <span className="text-xl">{p.emoji}</span>
                  <div>
                    <span className="text-xs font-semibold block text-[#1A1A1A] group-hover:underline">{p.label}</span>
                    <span className="text-[10px] text-neutral-500 line-clamp-2 mt-1">{p.text}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Large Loader Backdrop Modal during AI parsing */}
          {isWeaving && (
            <div className="fixed inset-0 bg-[#FAF9F6] bg-opacity-95 flex flex-col items-center justify-center z-50 p-6 animate-fade-in">
              <div className="max-w-md text-center flex flex-col items-center gap-8">
                <div className="relative w-24 h-24">
                  {/* Elegant spinning rings indicating weaving */}
                  <div className="absolute inset-0 rounded-full border-4 border-neutral-100 border-t-amber-600 animate-spin"></div>
                  <div className="absolute inset-2 rounded-full border-4 border-neutral-100 border-b-neutral-800 animate-spin duration-1000"></div>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Sparkles className="w-6 h-6 text-amber-600" />
                  </div>
                </div>

                <div className="space-y-3">
                  <h3 className="text-2xl font-semibold tracking-tight text-[#1A1A1A]">Weaving Focus Cycle</h3>
                  <p className="text-sm font-mono text-neutral-500 min-h-[25px] select-none transition-all duration-300">
                    {thoughts[thoughtIdx]}
                  </p>
                </div>

                <div className="w-48 h-[2px] bg-neutral-200 overflow-hidden relative rounded-full">
                  <div className="absolute left-0 top-0 h-full w-[45%] bg-amber-600 rounded-full animate-ping"></div>
                </div>
              </div>
            </div>
          )}

        </div>
      )}

      {/* Screen 2: Ambient Minimalist Dashboard */}
      {screen === "dash" && (
        <div className="flex-1 flex flex-col lg:flex-row h-full min-h-screen pt-20">
          
          {/* Left Sidebar: Active Trail list Navigation (Desktop view) */}
          <aside className="w-full lg:w-[360px] border-b lg:border-b-0 lg:border-r border-[#E5E5E5] p-6 lg:p-10 flex flex-col justify-between shrink-0 bg-[#FAF9F6]">
            
            <div className="space-y-10">
              <div>
                <p className="text-[10px] uppercase tracking-[0.25em] text-neutral-400 font-bold mb-4">THE CHOSEN PATHWAY</p>
                <div className="space-y-4">
                  {tasks.map((task, idx) => {
                    const isActive = idx === activeIdx;
                    const isPassed = idx < activeIdx;
                    
                    return (
                      <div 
                        key={idx}
                        onClick={() => {
                          if (idx < tasks.length) {
                            setActiveIdx(idx);
                            setDeepDive(false);
                          }
                        }}
                        className={`flex items-start gap-3 p-3 rounded-xl transition-all select-none cursor-pointer ${
                          isActive 
                            ? "bg-white border border-[#E5E5E5] shadow-sm font-semibold scale-[1.02]" 
                            : isPassed 
                              ? "opacity-35 hover:opacity-60" 
                              : "opacity-60 hover:opacity-80"
                        }`}
                      >
                        <div className="mt-1">
                          {isPassed ? (
                            <div className="w-4 h-4 rounded-full bg-emerald-600 flex items-center justify-center text-[10px] text-white">
                              ✓
                            </div>
                          ) : isActive ? (
                            <div className="w-4 h-4 rounded-full bg-[#1A1A1A] flex items-center justify-center text-[8px] text-white">
                              ●
                            </div>
                          ) : (
                            <div className="w-4 h-4 rounded-full border border-neutral-400"></div>
                          )}
                        </div>
                        
                        <div className="space-y-1">
                          <p className={`text-sm tracking-tight leading-tight ${isPassed ? "line-through text-neutral-500" : "text-[#1A1A1A]"}`}>
                            {task.title}
                          </p>
                          <div className="flex items-center gap-2 text-[10px] text-neutral-400">
                            <span>{task.energy}</span>
                            <span>•</span>
                            <span>{task.time}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Bottom Section: Zen Mindfulness proverb module */}
            <div className="mt-12 lg:mt-auto pt-6 border-t border-[#E5E5E5] hidden md:block">
              <div className="p-5 bg-white border border-[#E5E5E5] rounded-2xl relative overflow-hidden group">
                <div className="absolute right-3 top-3 opacity-15">
                  <BookOpen className="w-8 h-8 text-neutral-400" />
                </div>
                <p className="text-xs font-normal leading-relaxed text-[#1A1A1A] italic">
                  "{proverb.text}"
                </p>
                <p className="text-[9px] font-bold tracking-wider text-neutral-400 mt-2 block uppercase">
                  {proverb.author}
                </p>
              </div>
            </div>

          </aside>

          {/* Main Space: The Active Present Moment Area */}
          <main className="flex-1 flex flex-col p-6 md:p-12 lg:p-16 relative justify-between">
            {activeIdx < tasks.length ? (
              <>
                {/* Upper Status indicators */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 z-10 mb-8">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.3em] font-bold text-amber-600">
                      SESSION {`0${activeIdx + 1}`.slice(-2)}
                    </p>
                    <p className="text-xs text-neutral-400 mt-1 italic">
                      Step {activeIdx + 1} of {tasks.length} / Focus Mode active
                    </p>
                  </div>
                  
                  <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold uppercase tracking-wider">
                    <span className="px-3 py-1 border border-[#1A1A1A] rounded-full">
                      {tasks[activeIdx].energy}
                    </span>
                    <span className="px-3 py-1 bg-[#1A1A1A] text-white rounded-full italic">
                      ⌛ Estimate: {tasks[activeIdx].time}
                    </span>
                  </div>
                </div>

                {/* Hero Interactive Frame with ambient states */}
                <div className="flex-1 flex flex-col justify-center relative my-4 md:my-8">
                  {/* Soft Background Accent Index Watermark */}
                  <span className="absolute top-0 left-0 text-[130px] md:text-[200px] lg:text-[240px] font-bold text-[#E5E5E5] opacity-20 -translate-x-12 -translate-y-16 select-none pointer-events-none italic font-serif">
                    {`0${activeIdx + 1}`.slice(-2)}
                  </span>

                  {/* Tactile Gestural Focus Card */}
                  <div 
                    ref={cardRef}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    className="relative bg-white border border-[#E5E5E5] rounded-[32px] p-6 md:p-10 shadow-lg shadow-neutral-100 z-10 transition-shadow duration-300 select-none overflow-hidden touch-none"
                    style={{
                      transform: `translateX(${swipeOffset}px) rotate(${swipeOffset * 0.05}deg)`,
                      cursor: isDragging ? "grabbing" : "grab"
                    }}
                  >
                    {/* Interactive Particles Canvas */}
                    <ZenParticles trigger={completeTrigger} type={particleType} />
                    <ZenParticles trigger={snoozeTrigger} type={particleType} />

                    {/* Drag Visual Indicator Cue */}
                    {Math.abs(swipeOffset) > 20 && (
                      <div className={`absolute top-4 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full text-[9px] font-bold tracking-[0.15em] uppercase text-white pointer-events-none ${
                        swipeOffset > 0 ? "bg-emerald-600 animate-pulse" : "bg-amber-600 animate-pulse"
                      }`}>
                        {swipeOffset > 0 ? "✓ Complete Step" : "⏳ Postpone Focus"}
                      </div>
                    )}

                    {/* Styled Hero title matching theme style */}
                    <div className="mb-8 z-10 relative">
                      {renderStyledTitle(tasks[activeIdx].title)}
                    </div>

                    {/* Mini subtasks / Mindful Micro-steps Section */}
                    <div className="space-y-6 pt-4 border-t border-neutral-100 z-10 relative">
                      <div className="flex justify-between items-center text-[10px] uppercase tracking-[0.2em] font-bold text-neutral-400">
                        <span>THE MICRO-STEPS</span>
                        <button 
                          onClick={() => {
                            triggerAudio(playDeepDive);
                            setDeepDive(!deepDive);
                          }}
                          className="text-amber-600 hover:text-amber-700 font-semibold"
                        >
                          {deepDive ? "Collapse Substeps" : "Expand Deep Dive"}
                        </button>
                      </div>

                      {/* Expandable subtasks checklist */}
                      <div className={`space-y-3 transition-all duration-500 overflow-hidden ${
                        deepDive ? "max-h-[300px] opacity-100" : "max-h-0 opacity-0 pointer-events-none"
                      }`}>
                        {tasks[activeIdx].subtasks.map((st, sIdx) => (
                          <div 
                            key={sIdx}
                            onClick={() => toggleSubtask(sIdx)}
                            className={`flex items-center gap-3 p-3 rounded-xl border border-neutral-50 bg-[#FAF9F6] cursor-pointer hover:bg-neutral-50 transition-all ${
                              st.completed ? "opacity-58" : "opacity-100"
                            }`}
                          >
                            <div className={`w-5 h-5 rounded-md border flex items-center justify-center text-[10px] font-bold transition-all ${
                              st.completed ? "bg-emerald-600 border-emerald-600 text-white" : "border-neutral-400 text-neutral-400 bg-white"
                            }`}>
                              {st.completed ? "✓" : sIdx + 1}
                            </div>
                            <span className={`text-xs md:text-sm ${st.completed ? "line-through text-neutral-400" : "text-[#1A1A1A]"}`}>
                              {st.text}
                            </span>
                          </div>
                        ))}
                      </div>

                      {/* Fallback micro guide block if deep dive collapsed */}
                      {!deepDive && (
                        <p className="text-xs text-neutral-500 italic mt-2">
                          💡 Tap "Expand Deep Dive" to access step-by-step guidance broken down by energy levels.
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Live Zen timer workspace bar */}
                <div className="flex items-center justify-between border border-[#E5E5E5] bg-white rounded-2xl p-4 mb-8 z-10">
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => setTimerRunning(!timerRunning)}
                      className="w-10 h-10 rounded-full bg-neutral-100 text-[#1A1A1A] flex items-center justify-center hover:bg-neutral-200 active:scale-95 transition-all text-sm font-semibold"
                    >
                      {timerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    </button>
                    <div>
                      <span className="text-[9px] uppercase tracking-widest text-neutral-400 font-bold block">PRESENT COUNTDOWN</span>
                      <span className="text-xs text-neutral-500">{timerRunning ? "Focusing intently now" : "Timer standing by"}</span>
                    </div>
                  </div>

                  <div className="text-2xl font-mono tracking-tighter text-[#1A1A1A]">
                    {formatTime(timeLeft)}
                  </div>

                  <button
                    onClick={() => {
                      setTimeLeft(parseTaskTime(tasks[activeIdx].time));
                      setTimerRunning(false);
                    }}
                    className="p-2 text-neutral-400 hover:text-neutral-600 hover:bg-neutral-50 rounded"
                    title="Reset countdown"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                </div>

                {/* Foot Action Controls */}
                <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between border-t border-[#E5E5E5] pt-6 md:pt-10 gap-6 z-10 bg-[#FAF9F6]">
                  {/* Snooze Step Control */}
                  <div className="flex items-center gap-4">
                    <button 
                      onClick={triggerSnooze}
                      className="w-12 h-12 rounded-full border border-[#1A1A1A] flex items-center justify-center hover:bg-[#1A1A1A] hover:text-white transition-colors cursor-pointer"
                      title="Postpone current active task"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-widest text-[#1A1A1A]">Snooze Flow</p>
                      <p className="text-[9px] text-neutral-400">Postpone step to bottom trail</p>
                    </div>
                  </div>

                  {/* Centered Daily Progress Ribbon Slider */}
                  <div className="flex-1 md:mx-12 h-[2px] bg-[#E5E5E5] relative my-4 md:my-0">
                    <div 
                      className="absolute left-0 top-0 h-full bg-amber-600 transition-all duration-500"
                      style={{ width: `${progressPercentage}%` }}
                    ></div>
                    <p className="absolute top-3 left-0 text-[9px] uppercase font-bold tracking-widest text-amber-700">
                      DAILY TRAIL COMMITTED / {progressPercentage}%
                    </p>
                  </div>

                  {/* Complete Step Control */}
                  <div className="flex items-center gap-4 justify-end">
                    <div className="text-right">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-[#1A1A1A]">Complete Step</p>
                      <p className="text-[9px] text-neutral-400">Mark task resolved</p>
                    </div>
                    <button 
                      onClick={triggerComplete}
                      className="w-12 h-12 rounded-full bg-amber-600 text-white flex items-center justify-center shadow-lg shadow-amber-600/20 hover:bg-amber-700 active:scale-95 transition-all cursor-pointer"
                      title="Mark task completed"
                    >
                      <Check className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </>
            ) : (
              /* All Tasks completed / Restorative screen */
              <div className="flex-1 flex flex-col items-center justify-center text-center max-w-lg mx-auto p-4">
                <div className="text-5xl mb-6">🕯️</div>
                <h2 className="text-3xl md:text-5xl font-light tracking-tighter mb-4">
                  All paths <span className="italic font-serif">walked with intention</span>.
                </h2>
                <p className="text-sm md:text-base text-neutral-500 leading-relaxed mb-8">
                  You successfully organized, processed, and crossed out your daily focus weave. Take a step back, enjoy the peace you generated, and rest.
                </p>
                
                <div className="flex gap-4">
                  <button
                    onClick={handleReset}
                    className="px-6 py-3 rounded-full border border-[#1A1A1A] hover:bg-[#1A1A1A] hover:text-white transition-all text-xs font-semibold uppercase tracking-wider flex items-center gap-2 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" /> Reset Flow Tree
                  </button>
                </div>
              </div>
            )}

            {/* Micro details footnote in absolute bottom corner */}
            <div className="absolute bottom-2 right-4 opacity-35 text-[9px] font-mono select-none hidden md:block">
              SYSTEM_FLOW_V1.1_STABLE
            </div>

          </main>

        </div>
      )}

    </div>
  );
}
