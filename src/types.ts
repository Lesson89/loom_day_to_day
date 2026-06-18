export interface Subtask {
  text: string;
  completed: boolean;
}

export interface Task {
  title: string;
  energy: string; // e.g., "⚡ High Energy", "🧠 Deep Work", "🍃 Low Energy", "🛒 Light Rhythm"
  time: string; // e.g., "15 mins", "30 mins"
  subtasks: Subtask[]; // breaks down the task for Deep Dive
}

export type ScreenState = "dump" | "dash";

export type AmbientState = "neutral" | "completed" | "snoozed" | "deepdive";

export interface PresetDump {
  label: string;
  emoji: string;
  text: string;
}
