
import React, { useState, useMemo } from 'react';
import type { AppMode, Emotion, Predictions } from './types';
import { emotionMap } from './types';
import { useAudioRecorder } from './hooks/useAudioRecorder';
import { UploadIcon, MicIcon, BackIcon, StopIcon } from './components/icons';

const API_URL = 'http://127.0.0.1:5000/predict';

// Main App Component
const App: React.FC = () => {
  const [mode, setMode] = useState<AppMode>('select');
  const [predictedEmotion, setPredictedEmotion] = useState<Emotion | null>(null);
  const [emotionPredictions, setEmotionPredictions] = useState<Predictions | null>(null);
  const [error, setError] = useState<string | null>(null);

  const resetState = () => {
    setMode('select');
    setPredictedEmotion(null);
    setEmotionPredictions(null);
    setError(null);
  };

  const handlePrediction = async (data: File | Blob, filename: string) => {
    setMode('loading');
    setError(null);
    setEmotionPredictions(null);

    const formData = new FormData();
    formData.append('audio', data, filename);

    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || `HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      // Assume result format is { "predictions": { "Happy": 0.8, "Sad": 0.1, ... } }
      const predictions: Predictions = result.predictions;

      if (!predictions || Object.keys(predictions).length === 0) {
        throw new Error('Invalid prediction response from the server.');
      }

      const topEmotion = Object.entries(predictions).reduce(
        (a, b) => (b[1] > a[1] ? b : a)
      )[0] as Emotion;

      setPredictedEmotion(topEmotion);
      setEmotionPredictions(predictions);
      setMode('result');
    } catch (err) {
      console.error('Prediction failed:', err);
      // Mock data for frontend development if API fails
      if (process.env.NODE_ENV === 'development') {
        console.warn('Using mock data because API call failed.');
        const mockPredictions: Predictions = {
          Happy: 0.75,
          Sad: 0.10,
          Calm: 0.05,
          Angry: 0.04,
          Neutral: 0.03,
          Surprised: 0.01,
          Fearful: 0.01,
          Disgust: 0.01,
        };
        const topEmotion = 'Happy';
        setPredictedEmotion(topEmotion);
        setEmotionPredictions(mockPredictions);
        setMode('result');
        return;
      }
      setError(err instanceof Error ? err.message : 'An unknown error occurred.');
      setMode('error');
    }
  };

  const backgroundClass = useMemo(() => {
    if (mode === 'result' && predictedEmotion && emotionMap[predictedEmotion]) {
      return emotionMap[predictedEmotion].bgClass;
    }
    return 'bg-gradient-to-br from-gray-900 via-gray-800 to-gray-700';
  }, [mode, predictedEmotion]);

  const renderContent = () => {
    switch (mode) {
      case 'select':
        return <ModeSelector onSetMode={setMode} />;
      case 'upload':
        return <UploadView onPredict={handlePrediction} onBack={resetState} />;
      case 'record':
        return <RecordView onPredict={handlePrediction} onBack={resetState} />;
      case 'loading':
        return <LoadingView />;
      case 'result':
        return emotionPredictions ? <ResultView predictions={emotionPredictions} onBack={resetState} /> : null;
      case 'error':
        return <ErrorView message={error} onBack={resetState} />;
      default:
        return null;
    }
  };

  return (
    <div className={`min-h-screen flex items-center justify-center p-4 transition-all duration-1000 ${backgroundClass}`}>
      <div className="w-full max-w-md bg-white/20 backdrop-blur-xl rounded-2xl shadow-2xl p-8 text-white">
        <h1 className="text-3xl font-bold mb-6 text-center text-shadow">Speech Emotion Analyzer</h1>
        {renderContent()}
      </div>
    </div>
  );
};

const ModeSelector: React.FC<{ onSetMode: (mode: AppMode) => void }> = ({ onSetMode }) => (
  <div className="space-y-4 animate-fade-in">
    <button onClick={() => onSetMode('upload')} className="w-full flex items-center justify-center gap-3 bg-blue-600 hover:bg-blue-700 text-white py-3 px-6 rounded-lg font-semibold uppercase tracking-wide shadow-lg transition transform hover:scale-105">
      <UploadIcon className="w-6 h-6" /> Upload Audio File
    </button>
    <button onClick={() => onSetMode('record')} className="w-full flex items-center justify-center gap-3 bg-green-600 hover:bg-green-700 text-white py-3 px-6 rounded-lg font-semibold uppercase tracking-wide shadow-lg transition transform hover:scale-105">
      <MicIcon className="w-6 h-6" /> Record Audio
    </button>
  </div>
);

const UploadView: React.FC<{ onPredict: (file: File, filename: string) => void; onBack: () => void }> = ({ onPredict, onBack }) => {
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState('');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setError('');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError('Please select a file first.');
      return;
    }
    onPredict(file, file.name);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 animate-fade-in">
      <input type="file" accept="audio/*" onChange={handleFileChange} className="block w-full text-sm text-slate-200 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-violet-50 file:text-violet-700 hover:file:bg-violet-100" />
      {error && <p className="text-red-400 text-sm">{error}</p>}
      <button type="submit" disabled={!file} className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-500 disabled:cursor-not-allowed text-white py-3 px-6 rounded-lg font-semibold uppercase tracking-wide shadow-lg transition transform hover:scale-105">
        Upload and Predict
      </button>
      <BackButton onClick={onBack} />
    </form>
  );
};

const RecordView: React.FC<{ onPredict: (blob: Blob, filename: string) => void; onBack: () => void }> = ({ onPredict, onBack }) => {
  const { isRecording, recordedBlob, startRecording, stopRecording, error, resetRecording } = useAudioRecorder();

  const handleUpload = () => {
    if (recordedBlob) {
      onPredict(recordedBlob, 'recording.wav');
    }
  };
  
  const handleBack = () => {
    resetRecording();
    onBack();
  }

  return (
    <div className="space-y-4 animate-fade-in">
       {error && <p className="text-red-400 text-sm text-center">{error}</p>}
      {!isRecording && !recordedBlob && (
        <button onClick={startRecording} className="w-full flex items-center justify-center gap-3 bg-green-600 hover:bg-green-700 text-white py-3 px-6 rounded-lg font-semibold uppercase tracking-wide shadow-lg transition transform hover:scale-105">
          <MicIcon className="w-6 h-6" /> Start Recording
        </button>
      )}
      {isRecording && (
        <button onClick={stopRecording} className="w-full flex items-center justify-center gap-3 bg-red-600 hover:bg-red-700 text-white py-3 px-6 rounded-lg font-semibold uppercase tracking-wide shadow-lg transition transform hover:scale-105">
          <StopIcon className="w-6 h-6" /> Stop Recording
        </button>
      )}
      {recordedBlob && (
        <>
         <div className="text-center">
            <p className="font-semibold mb-2">Recording complete!</p>
            <audio controls src={URL.createObjectURL(recordedBlob)} className="w-full"></audio>
          </div>
          <button onClick={handleUpload} className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 px-6 rounded-lg font-semibold uppercase tracking-wide shadow-lg transition transform hover:scale-105">
            Upload Recording
          </button>
        </>
      )}
       <BackButton onClick={handleBack} />
    </div>
  );
};

const LoadingView: React.FC = () => (
  <div className="flex flex-col items-center justify-center space-y-4 animate-fade-in">
    <div className="w-16 h-16 border-4 border-t-transparent border-white rounded-full animate-spin"></div>
    <p className="text-lg font-semibold">Analyzing emotion...</p>
  </div>
);

const ResultView: React.FC<{ predictions: Predictions; onBack: () => void }> = ({ predictions, onBack }) => {
  const sortedPredictions = useMemo(() =>
    Object.entries(predictions)
      .sort(([, a], [, b]) => b - a)
      .map(([key, value]) => ({ emotion: key as Emotion, score: value })),
    [predictions]
  );

  const topEmotion = sortedPredictions[0].emotion;
  const { emoji } = emotionMap[topEmotion];

  return (
    <div className="flex flex-col items-center space-y-4 animate-fade-in-scale">
      <div className="text-center">
        <div className="text-8xl transition transform hover:scale-125 drop-shadow-lg">{emoji}</div>
        <p className="text-2xl font-bold mt-2">Detected Emotion: <span className="capitalize">{topEmotion}</span></p>
      </div>

      <div className="w-full space-y-2 pt-2">
        <h3 className="text-lg font-semibold text-center mb-2">Analysis Breakdown</h3>
        {sortedPredictions.map(({ emotion, score }) => (
          <div key={emotion} className="flex items-center gap-3" title={`${emotion}: ${(score * 100).toFixed(1)}%`}>
            <span className="w-6 text-xl text-center">{emotionMap[emotion].emoji}</span>
            <span className="w-20 text-sm font-medium">{emotion}</span>
            <div className="flex-1 bg-white/20 rounded-full h-4 overflow-hidden">
              <div 
                className={`h-full rounded-full transition-all duration-500 ease-out ${emotion === topEmotion ? 'bg-yellow-400' : 'bg-white/50'}`}
                style={{ width: `${score * 100}%` }}
              ></div>
            </div>
            <span className="w-12 text-right font-mono text-sm">{(score * 100).toFixed(0)}%</span>
          </div>
        ))}
      </div>
      
      <BackButton onClick={onBack} text="Try Again" />
    </div>
  );
};

const ErrorView: React.FC<{ message: string | null; onBack: () => void }> = ({ message, onBack }) => (
  <div className="flex flex-col items-center space-y-4 text-center animate-fade-in">
    <div className="text-6xl">😢</div>
    <p className="text-xl font-bold text-red-400">An Error Occurred</p>
    <p className="text-sm bg-red-500/20 p-2 rounded-md">{message || 'Something went wrong.'}</p>
    <BackButton onClick={onBack} text="Go Back" />
  </div>
);

const BackButton: React.FC<{ onClick: () => void; text?: string }> = ({ onClick, text = "Back" }) => (
    <button onClick={onClick} className="w-full flex items-center justify-center gap-2 bg-gray-600 hover:bg-gray-700 text-white py-3 px-6 rounded-lg font-semibold uppercase tracking-wide shadow-lg transition transform hover:scale-105">
        <BackIcon className="w-5 h-5" />
        {text}
    </button>
);

export default App;
