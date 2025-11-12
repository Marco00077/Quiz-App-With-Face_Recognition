import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import FaceRegistration from './FaceRegistration';
import './Home.css';

const Home = () => {
  const navigate = useNavigate();
  const [showFaceRegistration, setShowFaceRegistration] = useState(false);
  const [faceRegistered, setFaceRegistered] = useState(false);

  useEffect(() => {
    checkFaceStatus();
  }, []);

  const checkFaceStatus = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5000/api/face/status', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      setFaceRegistered(data.faceRegistered || false);
    } catch (error) {
      console.error('Error checking face status:', error);
    }
  };

  const deleteFaceData = async () => {
    if (!window.confirm('Are you sure you want to delete your face data? You will need to register again to use face login.')) {
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:5000/api/face/delete', {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (data.success) {
        setFaceRegistered(false);
        alert('Face data deleted successfully!');
      } else {
        alert('Failed to delete face data: ' + data.message);
      }
    } catch (error) {
      console.error('Error deleting face data:', error);
      alert('Error deleting face data. Please try again.');
    }
  };

  return (
    <div className="welcome-section">
      <h1>Welcome to the Quiz App</h1>
      
      {!faceRegistered ? (
        <div className="face-registration-banner">
          <div className="banner-content">
            <i className="fas fa-user-shield"></i>
            <div className="banner-text">
              <h3>Secure Your Account</h3>
              <p>Register your face for quick and secure login</p>
            </div>
            <button 
              className="register-face-btn"
              onClick={() => setShowFaceRegistration(true)}
            >
              <i className="fas fa-camera"></i>
              Register Face
            </button>
          </div>
        </div>
      ) : (
        <div className="face-registered-banner">
          <div className="banner-content">
            <i className="fas fa-check-circle"></i>
            <div className="banner-text">
              <h3>Face Login Enabled</h3>
              <p>You can now login using face recognition</p>
            </div>
            <button 
              className="delete-face-btn"
              onClick={deleteFaceData}
            >
              <i className="fas fa-trash-alt"></i>
              Delete Face Data
            </button>
          </div>
        </div>
      )}

      <div className="instructions-card">
        <h2>Quiz Instructions</h2>
        <ul className="instructions-list">
          <li>
            <i className="fas fa-clock"></i>
            Each question has a time limit of 30 seconds
          </li>
          <li>
            <i className="fas fa-undo-alt"></i>
            You cannot go back to previous questions
          </li>
          <li>
            <i className="fas fa-chart-bar"></i>
            Your final score will be displayed at the end
          </li>
          <li>
            <i className="fas fa-star"></i>
            Points are awarded for correct answers only
          </li>
        </ul>
        <button 
          className="start-quiz-btn"
          onClick={() => navigate('/quiz')}
        >
          <i className="fas fa-play-circle"></i>
          Start Quiz
        </button>
      </div>

      {showFaceRegistration && (
        <FaceRegistration 
          onClose={() => setShowFaceRegistration(false)}
          onSuccess={() => {
            setFaceRegistered(false);
            checkFaceStatus();
          }}
          hasExistingFace={faceRegistered}
        />
      )}
    </div>
  );
};

export default Home; 