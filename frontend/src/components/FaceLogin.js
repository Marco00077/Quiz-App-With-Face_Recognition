import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './FaceLogin.css';

const FaceLogin = ({ onSuccess }) => {
  const [status, setStatus] = useState('idle'); // idle, capturing, processing, success, error
  const [message, setMessage] = useState('');
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    return () => {
      // Cleanup: stop video stream when component unmounts
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const startCamera = async () => {
    try {
      setStatus('capturing');
      setMessage('Starting camera...');
      
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { width: 640, height: 480 } 
      });
      
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      
      setMessage('Camera ready! Position your face and click "Login"');
    } catch (error) {
      console.error('Error accessing camera:', error);
      setStatus('error');
      setMessage('Failed to access camera. Please allow camera permissions.');
    }
  };

  const captureAndLogin = async () => {
    try {
      setStatus('processing');
      setMessage('Recognizing your face...');
      
      // Capture image from video
      const canvas = canvasRef.current;
      const video = videoRef.current;
      
      if (!canvas || !video) {
        throw new Error('Canvas or video not available');
      }
      
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(video, 0, 0);
      
      // Convert canvas to blob
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.95));
      
      // Create form data
      const formData = new FormData();
      formData.append('image', blob, 'face.jpg');
      
      // Send to backend
      const response = await fetch('http://localhost:5000/api/face/login', {
        method: 'POST',
        body: formData
      });
      
      const data = await response.json();
      
      if (data.success && data.token) {
        setStatus('success');
        setMessage(`Welcome back, ${data.user.username}!`);
        
        // Store token
        localStorage.setItem('token', data.token);
        
        // Stop camera
        if (streamRef.current) {
          streamRef.current.getTracks().forEach(track => track.stop());
        }
        
        // Navigate to home
        setTimeout(() => {
          if (onSuccess) {
            onSuccess(data);
          } else {
            navigate('/home');
          }
        }, 1500);
      } else {
        setStatus('error');
        setMessage(data.message || 'Face not recognized. Please try again.');
      }
    } catch (error) {
      console.error('Error during face login:', error);
      setStatus('error');
      setMessage('Failed to recognize face. Please try again.');
    }
  };

  return (
    <div className="face-login-container">
      <canvas ref={canvasRef} style={{ display: 'none' }} />
      
      {status === 'idle' && (
        <div className="face-login-idle">
          <div className="face-icon">
            <i className="fas fa-user-circle"></i>
          </div>
          <h3>Face Login</h3>
          <p>Use your face to login securely</p>
          <button className="face-btn primary" onClick={startCamera}>
            <i className="fas fa-camera"></i>
            Start Face Login
          </button>
        </div>
      )}

      {status === 'capturing' && (
        <div className="face-login-camera">
          <video 
            ref={videoRef} 
            autoPlay 
            playsInline
            className="video-feed"
          />
          <div className="face-overlay">
            <div className="face-circle"></div>
          </div>
          <p className="camera-message">{message}</p>
          <div className="camera-actions">
            <button className="face-btn primary" onClick={captureAndLogin}>
              <i className="fas fa-sign-in-alt"></i>
              Login
            </button>
            <button className="face-btn secondary" onClick={() => {
              if (streamRef.current) {
                streamRef.current.getTracks().forEach(track => track.stop());
              }
              setStatus('idle');
            }}>
              <i className="fas fa-times"></i>
              Cancel
            </button>
          </div>
        </div>
      )}

      {status === 'processing' && (
        <div className="face-login-processing">
          <div className="processing-spinner"></div>
          <p className="processing-message">{message}</p>
        </div>
      )}

      {status === 'success' && (
        <div className="face-login-success">
          <div className="success-check">
            <i className="fas fa-check-circle"></i>
          </div>
          <p className="success-message">{message}</p>
        </div>
      )}

      {status === 'error' && (
        <div className="face-login-error">
          <div className="error-icon">
            <i className="fas fa-times-circle"></i>
          </div>
          <p className="error-message">{message}</p>
          <button className="face-btn secondary" onClick={() => setStatus('idle')}>
            <i className="fas fa-redo"></i>
            Try Again
          </button>
        </div>
      )}
    </div>
  );
};

export default FaceLogin;
