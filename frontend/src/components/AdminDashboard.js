import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import './AdminDashboard.css';

const AdminDashboard = () => {
  const [questions, setQuestions] = useState([]);
  const [newQuestion, setNewQuestion] = useState({
    question: '',
    options: ['', '', '', ''],
    correctAnswer: '',
    timeLimit: 30
  });
  const [editingQuestion, setEditingQuestion] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const { user } = useAuth();

  useEffect(() => {
    fetchQuestions();
  }, []);

  const fetchQuestions = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get('http://localhost:5000/api/quiz/questions', {
        headers: { Authorization: `Bearer ${token}` }
      });
      console.log('Fetched questions:', response.data);
      setQuestions(response.data);
    } catch (err) {
      console.error('Fetch error:', err);
      setError('Failed to fetch questions');
    }
  };

  const handleOptionChange = (index, value, isEditing = false) => {
    if (isEditing && editingQuestion) {
      const newOptions = [...editingQuestion.options];
      newOptions[index] = value;
      setEditingQuestion({ ...editingQuestion, options: newOptions });
    } else {
      const newOptions = [...newQuestion.options];
      newOptions[index] = value;
      setNewQuestion({ ...newQuestion, options: newOptions });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      await axios.post(
        'http://localhost:5000/api/quiz/questions',
        newQuestion,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setSuccess('Question added successfully');
      setNewQuestion({
        question: '',
        options: ['', '', '', ''],
        correctAnswer: '',
        timeLimit: 30
      });
      fetchQuestions();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add question');
    }
  };

  const handleEdit = (question) => {
    console.log('Original question:', question);
    // Format the question data to match the form structure
    const formattedQuestion = {
      id: question.id,
      question: question.question,
      options: question.options || [question.option1, question.option2, question.option3, question.option4],
      correctAnswer: question.correctAnswer,
      timeLimit: question.timeLimit || 30
    };
    console.log('Formatted for editing:', formattedQuestion);
    setEditingQuestion(formattedQuestion);
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!editingQuestion) return;

    try {
      const token = localStorage.getItem('token');
      
      // Ensure we have all 4 options
      const options = [...editingQuestion.options];
      while (options.length < 4) {
        options.push('');
      }

      // Validate correctAnswer is in options
      const correctAnswer = editingQuestion.correctAnswer;
      if (!options.includes(correctAnswer)) {
        setError('Correct answer must be one of the options');
        return;
      }

      // Format the question data to match backend expectations
      const questionData = {
        question: editingQuestion.question,
        options: options.slice(0, 4), // Ensure exactly 4 options
        correctAnswer: correctAnswer,
        timeLimit: editingQuestion.timeLimit || 30
      };

      console.log('Sending update data:', questionData);
      
      const response = await axios.put(
        `http://localhost:5000/api/quiz/questions/${editingQuestion.id}`,
        questionData,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      console.log('Update response:', response.data);
      setSuccess('Question updated successfully');
      setEditingQuestion(null);
      await fetchQuestions(); // Refresh the questions list
    } catch (err) {
      console.error('Update error:', err.response || err);
      setError(err.response?.data?.message || 'Failed to update question');
    }
  };

  const handleCancelEdit = () => {
    setEditingQuestion(null);
    setError('');
  };

  const handleDelete = async (id) => {
    try {
      const token = localStorage.getItem('token');
      await axios.delete(
        `http://localhost:5000/api/quiz/questions/${id}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setSuccess('Question deleted successfully');
      fetchQuestions();
    } catch (err) {
      setError('Failed to delete question');
    }
  };

  if (!user || user.role !== 'admin') {
    return <div className="alert alert-danger">Access denied</div>;
  }

  return (
    <div className="admin-container">
      <div className="admin-header">
        <h2>Admin Dashboard</h2>
      </div>

      <div className="admin-grid">
        <div className="admin-card">
          <h3>
            <i className="fas fa-plus-circle"></i>
            {editingQuestion ? 'Edit Question' : 'Add New Question'}
          </h3>

          {error && (
            <div className="alert alert-danger">
              <i className="fas fa-exclamation-circle"></i>
              {error}
            </div>
          )}

          {success && (
            <div className="alert alert-success">
              <i className="fas fa-check-circle"></i>
              {success}
            </div>
          )}

          <form onSubmit={editingQuestion ? handleUpdate : handleSubmit}>
            <div className="form-group">
              <textarea
                className="form-control"
                placeholder="Enter question"
                value={editingQuestion ? editingQuestion.question : newQuestion.question}
                onChange={(e) => 
                  editingQuestion 
                    ? setEditingQuestion({ ...editingQuestion, question: e.target.value })
                    : setNewQuestion({ ...newQuestion, question: e.target.value })
                }
                required
              />
            </div>

            {(editingQuestion ? editingQuestion.options : newQuestion.options).map((option, index) => (
              <div className="form-group" key={index}>
                <input
                  type="text"
                  className="form-control"
                  placeholder={`Option ${index + 1}`}
                  value={option}
                  onChange={(e) => handleOptionChange(index, e.target.value, !!editingQuestion)}
                  required
                />
              </div>
            ))}

            <div className="form-group">
              <select
                className="form-control"
                value={editingQuestion ? editingQuestion.correctAnswer : newQuestion.correctAnswer}
                onChange={(e) => 
                  editingQuestion
                    ? setEditingQuestion({ ...editingQuestion, correctAnswer: e.target.value })
                    : setNewQuestion({ ...newQuestion, correctAnswer: e.target.value })
                }
                required
              >
                <option value="">Select correct answer</option>
                {(editingQuestion ? editingQuestion.options : newQuestion.options).map((option, index) => (
                  <option key={index} value={option}>
                    {option || `Option ${index + 1}`}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="timeLimit">Time Limit (seconds)</label>
              <input
                type="number"
                id="timeLimit"
                className="form-control"
                min="5"
                max="120"
                value={editingQuestion ? editingQuestion.timeLimit : newQuestion.timeLimit}
                onChange={(e) => {
                  const value = Math.max(5, Math.min(120, parseInt(e.target.value) || 30));
                  editingQuestion
                    ? setEditingQuestion({ ...editingQuestion, timeLimit: value })
                    : setNewQuestion({ ...newQuestion, timeLimit: value });
                }}
                required
              />
            </div>

            <div className="form-actions">
              <button type="submit" className="admin-btn">
                <i className={`fas ${editingQuestion ? 'fa-save' : 'fa-plus'}`}></i>
                {editingQuestion ? 'Update Question' : 'Add Question'}
              </button>
              {editingQuestion && (
                <button type="button" className="admin-btn cancel-btn" onClick={handleCancelEdit}>
                  <i className="fas fa-times"></i>
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>

        <div className="admin-card">
          <h3>
            <i className="fas fa-list"></i>
            Question List
          </h3>

          <div className="questions-list">
            {questions.map((question, index) => (
              <div key={index} className="question-item">
                <div className="question-content">
                  <div className="question-text">{question.question}</div>
                  <div className="time-limit">
                    <i className="fas fa-clock"></i>
                    Time Limit: {question.timeLimit || 30}s
                  </div>
                  <div className="options-list">
                    {(question.options || [
                      question.option1,
                      question.option2,
                      question.option3,
                      question.option4
                    ]).map((option, optIndex) => (
                      <div
                        key={optIndex}
                        className={`option-item ${option === question.correctAnswer ? 'correct' : ''}`}
                      >
                        {option}
                      </div>
                    ))}
                  </div>
                </div>
                <div className="action-buttons">
                  <button 
                    className="action-btn edit-btn"
                    onClick={() => handleEdit(question)}
                  >
                    <i className="fas fa-edit"></i>
                  </button>
                  <button
                    className="action-btn delete-btn"
                    onClick={() => handleDelete(question.id)}
                  >
                    <i className="fas fa-trash"></i>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard; 