import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import './Quiz.css';

const Quiz = () => {
  const [questions, setQuestions] = useState([]);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [timeLeft, setTimeLeft] = useState(30);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isQuizComplete, setIsQuizComplete] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [timerActive, setTimerActive] = useState(true);
  const navigate = useNavigate();

  const handleQuizComplete = useCallback(async (finalAnswers) => {
    try {
      const token = localStorage.getItem('token');
      
      // Ensure we have an answer entry for each question
      const completeAnswers = questions.map((question, index) => {
        const existingAnswer = finalAnswers.find(a => a.questionId === question.id);
        const isLastQuestion = index === questions.length - 1;
        
        if (isLastQuestion && existingAnswer) {
          return existingAnswer;
        }
        
        return existingAnswer || {
          questionId: question.id,
          question: question.question,
          selectedAnswer: null,
          timeSpent: question.timeLimit || 30
        };
      });

      const response = await axios.post(
        'http://localhost:5000/api/quiz/submit',
        { 
          answers: completeAnswers,
          timeSpent: questions.reduce((total, q) => total + (q.timeLimit || 30), 0)
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      navigate('/results', { 
        state: { 
          results: {
            ...response.data,
            answers: completeAnswers
          }
        } 
      });
    } catch (err) {
      setError('Failed to submit quiz');
    }
  }, [questions, navigate]);



  const moveToNextQuestion = useCallback(() => {
    if (currentQuestion >= questions.length - 1) {
      setIsQuizComplete(true);
      setTimerActive(false);
      handleQuizComplete(answers);
      return;
    }

    // Ensure we're moving to the next question in sequence
    const nextQuestionIndex = currentQuestion + 1;
    if (nextQuestionIndex < questions.length) {
      setTimerActive(false);
      setCurrentQuestion(nextQuestionIndex);
      setSelectedAnswer(null);
      setIsTransitioning(false);
      
      // Reset timer for next question
      const nextQuestion = questions[nextQuestionIndex];
      if (nextQuestion) {
        setTimeout(() => {
          setTimeLeft(nextQuestion.timeLimit || 30);
          setTimerActive(true);
        }, 0);
      }
    }
  }, [currentQuestion, questions, answers, handleQuizComplete]);

  const handleTimeout = useCallback(() => {
    if (!isTransitioning && !isQuizComplete && timerActive) {
      setIsTransitioning(true);
      setTimerActive(false);
      
      const currentQuestionData = questions[currentQuestion];
      if (!currentQuestionData) return;

      // Record the timeout answer
      const timeoutAnswer = {
        questionId: currentQuestionData.id,
        question: currentQuestionData.question,
        selectedAnswer: null,
        timeSpent: currentQuestionData.timeLimit || 30
      };

      setAnswers(prev => {
        const newAnswers = [...prev];
        const existingIndex = newAnswers.findIndex(a => a.questionId === timeoutAnswer.questionId);
        if (existingIndex >= 0) {
          newAnswers[existingIndex] = timeoutAnswer;
        } else {
          newAnswers.push(timeoutAnswer);
        }
        return newAnswers;
      });

      // Handle last question or move to next
      if (currentQuestion >= questions.length - 1) {
        setIsQuizComplete(true);
        handleQuizComplete([...answers, timeoutAnswer]);
      } else {
        setTimeout(moveToNextQuestion, 1000);
      }
    }
  }, [isTransitioning, isQuizComplete, timerActive, currentQuestion, questions, answers, moveToNextQuestion, handleQuizComplete]);

  const handleAnswer = useCallback((answer) => {
    if (!isTransitioning && !isQuizComplete) {
      setIsTransitioning(true);
      setTimerActive(false);
      setSelectedAnswer(answer);
      
      const currentQuestionData = questions[currentQuestion];
      if (!currentQuestionData) return;

      const answerData = {
        questionId: currentQuestionData.id,
        question: currentQuestionData.question,
        selectedAnswer: answer,
        timeSpent: (currentQuestionData.timeLimit || 30) - timeLeft
      };

      setAnswers(prev => {
        const newAnswers = [...prev];
        const existingIndex = newAnswers.findIndex(a => a.questionId === answerData.questionId);
        if (existingIndex >= 0) {
          newAnswers[existingIndex] = answerData;
        } else {
          newAnswers.push(answerData);
        }
        return newAnswers;
      });

      if (currentQuestion >= questions.length - 1) {
        setIsQuizComplete(true);
        handleQuizComplete([...answers, answerData]);
      } else {
        setTimeout(moveToNextQuestion, 1000);
      }
    }
  }, [isTransitioning, isQuizComplete, currentQuestion, questions, answers, timeLeft, moveToNextQuestion, handleQuizComplete]);

  useEffect(() => {
    fetchQuestions();
  }, []);

  useEffect(() => {
    let timerId = null;
    
    if (questions.length > 0 && !isTransitioning && !isQuizComplete && timerActive) {
      const currentTimeLimit = questions[currentQuestion]?.timeLimit || 30;
      
      // Only reset timer when first mounting or moving to a new question
      if (timeLeft === 30) {
        setTimeLeft(currentTimeLimit);
      }

      timerId = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1 && !isTransitioning && !isQuizComplete && timerActive) {
            clearInterval(timerId);
            handleTimeout();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (timerId) {
        clearInterval(timerId);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentQuestion, questions, isTransitioning, isQuizComplete, timerActive, handleTimeout]);

  const fetchQuestions = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get('http://localhost:5000/api/quiz/questions', {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (!response.data || !Array.isArray(response.data) || response.data.length === 0) {
        throw new Error('No questions available');
      }
      
      // Validate question format
      const validQuestions = response.data.filter(q => 
        q && q.question && Array.isArray(q.options) && q.options.length > 0
      );
      
      if (validQuestions.length === 0) {
        throw new Error('No valid questions found');
      }
      
      setQuestions(validQuestions);
      setTimeLeft(validQuestions[0]?.timeLimit || 30);
      setIsLoading(false);
    } catch (err) {
      console.error('Error fetching questions:', err);
      setError(err.message || 'Failed to fetch questions');
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="quiz-container">
        <div className="loading-spinner">Loading questions...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="quiz-container">
        <div className="error-message">
          <i className="fas fa-exclamation-circle"></i>
          {error}
        </div>
      </div>
    );
  }

  const question = questions[currentQuestion];
  if (!question) {
    return (
      <div className="quiz-container">
        <div className="error-message">
          <i className="fas fa-exclamation-circle"></i>
          Error loading question
        </div>
      </div>
    );
  }

  const progress = ((currentQuestion + 1) / questions.length) * 100;

  return (
    <div className="quiz-container">
      <div className="quiz-header">
        <div className="quiz-progress">
          <div className="progress-text">
            Question {currentQuestion + 1} of {questions.length}
          </div>
          <div className="progress-bar">
            <div 
              className="progress-fill" 
              style={{ 
                width: `${progress}%`,
                transition: 'width 0.3s ease'
              }}
            ></div>
          </div>
        </div>
        <div className="timer-display">
          <i className="fas fa-clock"></i>
          {timeLeft}s
        </div>
      </div>

      <div className="question-card">
        <h2 className="question-text">{question.question}</h2>
        <div className="time-info">Time limit: {question.timeLimit || 30}s</div>
        <div className="options-grid">
          {question.options.map((option, index) => (
            <button
              key={index}
              className={`option-button ${selectedAnswer === option ? 'selected' : ''}`}
              onClick={() => handleAnswer(option)}
              disabled={selectedAnswer !== null || isTransitioning}
            >
              <span className="option-letter">{String.fromCharCode(65 + index)}</span>
              {option}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Quiz; 