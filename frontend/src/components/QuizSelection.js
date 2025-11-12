import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import './QuizSelection.css';

const QuizSelection = () => {
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    fetchQuizzes();
  }, []);

  const fetchQuizzes = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get('http://localhost:5000/api/quizzes', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setQuizzes(response.data);
      setLoading(false);
    } catch (err) {
      setError('Failed to fetch quizzes');
      setLoading(false);
    }
  };

  const startQuiz = (quizId) => {
    navigate(`/quiz/${quizId}`);
  };

  if (loading) {
    return (
      <div className="quiz-selection">
        <div className="loading-spinner">Loading quizzes...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="quiz-selection">
        <div className="error-message">
          <i className="fas fa-exclamation-circle"></i>
          {error}
        </div>
      </div>
    );
  }

  return (
    <div className="quiz-selection">
      <h1>Available Quizzes</h1>
      <div className="quiz-grid">
        {quizzes.map((quiz) => (
          <div key={quiz._id} className="quiz-card">
            <div className="quiz-card-content">
              <h2>{quiz.title}</h2>
              <p className="quiz-description">{quiz.description}</p>
              <div className="quiz-meta">
                <span className="quiz-questions">
                  <i className="fas fa-list"></i>
                  {quiz.questionCount} Questions
                </span>
                <span className="quiz-time">
                  <i className="fas fa-clock"></i>
                  {quiz.timePerQuestion}s per question
                </span>
              </div>
            </div>
            <button 
              className="start-quiz-btn"
              onClick={() => startQuiz(quiz._id)}
            >
              Start Quiz
              <i className="fas fa-arrow-right"></i>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default QuizSelection; 