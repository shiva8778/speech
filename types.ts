
export type AppMode = 'select' | 'upload' | 'record' | 'loading' | 'result' | 'error';

export type Emotion = 'Neutral' | 'Calm' | 'Happy' | 'Sad' | 'Angry' | 'Fearful' | 'Disgust' | 'Surprised';

export type Predictions = Record<Emotion, number>;

export const emotionMap: Record<Emotion, { emoji: string; bgClass: string }> = {
  Happy: { emoji: '😊', bgClass: 'bg-gradient-to-br from-yellow-300 via-orange-400 to-red-400' },
  Sad: { emoji: '😢', bgClass: 'bg-gradient-to-br from-blue-400 via-blue-600 to-indigo-800' },
  Angry: { emoji: '😠', bgClass: 'bg-gradient-to-br from-red-500 via-red-700 to-red-900' },
  Fearful: { emoji: '😨', bgClass: 'bg-gradient-to-br from-purple-400 via-purple-600 to-indigo-700' },
  Disgust: { emoji: '🤢', bgClass: 'bg-gradient-to-br from-green-400 via-lime-600 to-emerald-800' },
  Surprised: { emoji: '😲', bgClass: 'bg-gradient-to-br from-pink-400 via-rose-500 to-fuchsia-600' },
  Calm: { emoji: '😌', bgClass: 'bg-gradient-to-br from-cyan-300 via-sky-500 to-blue-600' },
  Neutral: { emoji: '😐', bgClass: 'bg-gradient-to-br from-slate-400 via-gray-500 to-slate-700' },
};
