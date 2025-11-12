import React, { useState, useRef, useEffect } from 'react';
import './FaceRegistration.css';

const FaceRegistration = ({ onClose, onSuccess, hasExistingFace }) => {
  const [status, setStatus] = useState('idle'); // idle, capturing, processing, success, error
  const [message, setMessage] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  useEffect(() => {
    return () => {
      // Cleanup: stop video stream when component unmounts
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const deleteFaceData = async () => {
    try {
      setStatus('processing');
      setMessage('Deleting your face data...');
      
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5000/api/face/delete', {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (data.success) {
        setStatus('success');
        setMessage('Face data deleted successfully!');
        
        setTimeout(() => {
          if (onSuccess) onSuccess();
          if (onClose) onClose();
        }, 2000);
      } else {
        setStatus('error');
        setMessage('Failed to delete face data: ' + data.message);
      }
    } catch (error) {
      console.error('Error deleting face data:', error);
      setStatus('error');
      setMessage('Error deleting face data. Please try again.');
    }
  };

  const startCapture = async () => {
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
      
      setMessage('Camera ready! Click "Register Face" to start capturing');
    } catch (error) {
      console.error('Error accessing camera:', error);
      setStatus('error');
      setMessage('Failed to access camera. Please allow camera permissions.');
    }
  };

  const registerFace = async () => {
    try {
      setStatus('processing');
      setMessage('Capturing your face images... Please stay still and look at the camera.');
      
      const video = videoRef.current;
      
      if (!video) {
        throw new Error('Video not available');
      }
      
      if (!video.videoWidth || !video.videoHeight) {
        throw new Error('Video not ready. Please wait for camera to initialize.');
      }
      
      console.log(`Video dimensions: ${video.videoWidth}x${video.videoHeight}`);
      
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      
      const token = localStorage.getItem('token');
      const images = [];
      
      // Capture 30 images (reduced from 100 for faster processing)
      for (let i = 0; i < 30; i++) {
        // Draw current video frame to canvas
        ctx.drawImage(video, 0, 0);
        
        // Convert to blob
        const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.8));
        
        if (blob && blob.size > 0) {
          images.push(blob);
          console.log(`Captured image ${i + 1}: ${blob.size} bytes`);
        } else {
          console.warn(`Failed to capture image ${i + 1}`);
        }
        
        // Update progress
        setMessage(`Capturing image ${i + 1}/30... Keep looking at the camera.`);
        
        // Small delay between captures
        await new Promise(resolve => setTimeout(resolve, 100));
      }
      
      console.log(`Total images captured: ${images.length}`);
      
      if (images.length === 0) {
        throw new Error('No images were captured. Please try again.');
      }
      
      setMessage(`Uploading ${images.length} images and training model... This may take a minute.`);
      
      // Upload all images
      const formData = new FormData();
      images.forEach((blob, index) => {
        formData.append('images', blob, `face_${index}.jpg`);
      });
      
      console.log(`Uploading ${images.length} images to server...`);
      
      const response = await fetch('http://localhost:5000/api/face/register', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });
      
      const data = await response.json();
      
      if (data.success) {
        setStatus('success');
        setMessage('Face registered successfully! You can now use face login.');
        
        // Stop camera
        if (streamRef.current) {
          streamRef.current.getTracks().forEach(track => track.stop());
        }
        
        setTimeout(() => {
          if (onSuccess) onSuccess();
          if (onClose) onClose();
        }, 2000);
      } else {
        setStatus('error');
        const errorMsg = data.error || data.message || 'Face registration failed';
        console.error('Registration error:', errorMsg);
        setMessage(`Failed: ${errorMsg}`);
      }
    } catch (error) {
      console.error('Error registering face:', error);
      setStatus('error');
      setMessage(`Error: ${error.message}`);
    }
  };

  return (
    <div className="face-registration-overlay">
      <div className="face-registration-modal">
        <div className="modal-header">
          <h2>
            <i className="fas fa-user-shield"></i>
            Register Your Face
          </h2>
          <button className="close-btn" onClick={onClose}>
            <i className="fas fa-times"></i>
          </button>
        </div>

        <div className="modal-body">
          {status === 'idle' && !showDeleteConfirm && (
            <div className="instructions">
              <div className="instruction-icon">
                <i className="fas fa-camera"></i>
              </div>
              <h3>Face Registration Instructions</h3>
              <ul>
                <li><i className="fas fa-check"></i> Make sure you're in a well-lit area</li>
                <li><i className="fas fa-check"></i> Look directly at the camera</li>
                <li><i className="fas fa-check"></i> Keep your face centered</li>
                <li><i className="fas fa-check"></i> Move your head slightly during capture</li>
              </ul>
              <div className="action-buttons-group">
                <button className="action-btn primary-btn" onClick={startCapture}>
                  <i className="fas fa-video"></i>
                  Start Camera
                </button>
                <button className="action-btn danger-btn" onClick={() => setShowDeleteConfirm(true)}>
                  <i className="fas fa-trash-alt"></i>
                  Delete Face Data
                </button>
              </div>
            </div>
          )}

          {status === 'idle' && showDeleteConfirm && (
            <div className="delete-confirm-view">
              <div className="warning-icon">
                <i className="fas fa-exclamation-triangle"></i>
              </div>
              <h3>Delete Face Data?</h3>
              <p className="confirm-message">
                Are you sure you want to delete your face data? 
                You will need to register again to use face login.
              </p>
              <div className="action-buttons-group">
                <button className="action-btn danger-btn" onClick={deleteFaceData}>
                  <i className="fas fa-trash-alt"></i>
                  Yes, Delete
                </button>
                <button className="action-btn secondary-btn" onClick={() => setShowDeleteConfirm(false)}>
                  <i className="fas fa-times"></i>
                  Cancel
                </button>
              </div>
            </div>
          )}

          {status === 'capturing' && (
            <div className="camera-view">
              <video 
                ref={videoRef} 
                autoPlay 
                playsInline
                className="video-preview"
              />
              <div className="camera-overlay">
                <div className="face-guide"></div>
              </div>
              <p className="status-message">{message}</p>
              <button className="action-btn primary-btn" onClick={registerFace}>
                <i className="fas fa-user-plus"></i>
                Register Face
              </button>
            </div>
          )}

          {status === 'processing' && (
            <div className="processing-view">
              <div className="spinner"></div>
              <p className="status-message">{message}</p>
              <p className="sub-message">This may take a minute...</p>
            </div>
          )}

          {status === 'success' && (
            <div className="success-view">
              <div className="success-icon">
                <i className="fas fa-check-circle"></i>
              </div>
              <p className="status-message">{message}</p>
            </div>
          )}

          {status === 'error' && (
            <div className="error-view">
              <div className="error-icon">
                <i className="fas fa-exclamation-circle"></i>
              </div>
              <p className="status-message">{message}</p>
              <button className="action-btn secondary-btn" onClick={() => setStatus('idle')}>
                <i className="fas fa-redo"></i>
                Try Again
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default FaceRegistration;
