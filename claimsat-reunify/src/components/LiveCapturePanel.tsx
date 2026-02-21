import React, { useState, useRef } from 'react';

interface LiveCapturePanelProps {
  onCapture: (file: File, metadata: any) => void;
}

const LiveCapturePanel: React.FC<LiveCapturePanelProps> = ({ onCapture }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recordingIntervalRef = useRef<number | null>(null);

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ 
        video: true, 
        audio: true 
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (error) {
      console.error('Camera access denied:', error);
      // Allow submission even if camera access is denied
      captureWithFallback();
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
  };

  const capturePhoto = async () => {
    if (!videoRef.current) return;

    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(videoRef.current, 0, 0);
      canvas.toBlob((blob) => {
        if (blob) {
          const file = new File([blob], `live-photo-${Date.now()}.jpg`, { type: 'image/jpeg' });
          const metadata = generateLiveMetadata();
          
          // Try to get geolocation
          if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
              (position) => {
                metadata.geo_location = {
                  lat: position.coords.latitude,
                  lng: position.coords.longitude
                };
                onCapture(file, metadata);
                stopCamera();
              },
              (error) => {
                console.warn('Geolocation denied:', error);
                onCapture(file, metadata);
                stopCamera();
              }
            );
          } else {
            onCapture(file, metadata);
            stopCamera();
          }
        }
      }, 'image/jpeg', 0.9);
    }
  };

  const startVideoRecording = () => {
    if (!stream) return;

    chunksRef.current = [];
    const mediaRecorder = new MediaRecorder(stream);
    mediaRecorderRef.current = mediaRecorder;

    mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        chunksRef.current.push(event.data);
      }
    };

    mediaRecorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: 'video/webm' });
      const file = new File([blob], `live-video-${Date.now()}.webm`, { type: 'video/webm' });
      const metadata = generateLiveMetadata();
      
      // Try to get geolocation
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            metadata.geo_location = {
              lat: position.coords.latitude,
              lng: position.coords.longitude
            };
            onCapture(file, metadata);
            stopCamera();
          },
          (error) => {
            console.warn('Geolocation denied:', error);
            onCapture(file, metadata);
            stopCamera();
          }
        );
      } else {
        onCapture(file, metadata);
        stopCamera();
      }
    };

    mediaRecorder.start();
    setIsRecording(true);
    setRecordingTime(0);

    recordingIntervalRef.current = setInterval(() => {
      setRecordingTime(prev => {
        if (prev >= 15) {
          stopVideoRecording();
          return prev;
        }
        return prev + 1;
      });
    }, 1000);
  };

  const stopVideoRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current);
      }
    }
  };

  const generateLiveMetadata = () => {
    const deviceId = localStorage.getItem('live_device_id') || generateDeviceId();
    localStorage.setItem('live_device_id', deviceId);

    return {
      capture_mode: 'live',
      captured_at: new Date().toISOString(),
      device_id: deviceId,
      geo_location: null as { lat: number; lng: number } | null,
      source: 'camera'
    };
  };

  const generateDeviceId = () => {
    return 'device_' + Math.random().toString(36).substr(2, 9) + '_' + Date.now();
  };

  const captureWithFallback = () => {
    // Fallback for when camera access is denied
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*,video/*';
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        const metadata = {
          capture_mode: 'live',
          captured_at: new Date().toISOString(),
          device_id: generateDeviceId(),
          geo_location: null,
          source: 'fallback'
        };
        onCapture(file, metadata);
      }
    };
    input.click();
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">Live Capture</h3>
      
      {!stream ? (
        <div className="space-y-4">
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
            <div className="text-4xl mb-4">📸</div>
            <p className="text-gray-600 mb-4">Click below to start live capture</p>
            <button
              onClick={startCamera}
              className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors"
            >
              Start Camera
            </button>
          </div>
          
          <div className="text-sm text-gray-500 text-center">
            Camera access is required for live capture. If denied, you can still submit evidence with standard verification.
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="relative">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full rounded-lg bg-black"
            />
            {isRecording && (
              <div className="absolute top-4 right-4 bg-red-600 text-white px-3 py-1 rounded-full text-sm font-medium flex items-center">
                <span className="w-2 h-2 bg-white rounded-full mr-2 animate-pulse"></span>
                REC {formatTime(recordingTime)}
              </div>
            )}
          </div>
          
          <div className="flex gap-3 justify-center">
            {!isRecording ? (
              <>
                <button
                  onClick={capturePhoto}
                  className="bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 transition-colors flex items-center"
                >
                  📸 Capture Photo
                </button>
                <button
                  onClick={startVideoRecording}
                  className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors flex items-center"
                >
                  🎥 Record Video
                </button>
              </>
            ) : (
              <button
                onClick={stopVideoRecording}
                className="bg-red-600 text-white px-6 py-3 rounded-lg hover:bg-red-700 transition-colors flex items-center"
              >
                ⏹️ Stop Recording
              </button>
            )}
            <button
              onClick={stopCamera}
              className="bg-gray-600 text-white px-6 py-3 rounded-lg hover:bg-gray-700 transition-colors"
            >
              Cancel
            </button>
          </div>
          
          <div className="text-sm text-gray-500 text-center">
            📸 Photo: Instant capture | 🎥 Video: 10-15 seconds recommended
          </div>
        </div>
      )}
    </div>
  );
};

export default LiveCapturePanel;
