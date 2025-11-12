import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import jsPDF from 'jspdf';
import './Results.css';

const Results = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const results = location.state?.results;
  const [username, setUsername] = useState('');

  useEffect(() => {
    // Get username from localStorage
    const token = localStorage.getItem('token');
    if (token) {
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        setUsername(payload.username || 'Candidate');
      } catch (error) {
        setUsername('Candidate');
      }
    }
  }, []);

  const calculatePercentage = (score, total) => {
    return ((score / total) * 100).toFixed(1);
  };

  const getScoreColor = (percentage) => {
    if (percentage >= 80) return 'excellent';
    if (percentage >= 60) return 'good';
    if (percentage >= 40) return 'average';
    return 'needs-improvement';
  };

  const getRank = (percentage) => {
    if (percentage >= 90) return '🏆 LEGENDARY';
    if (percentage >= 80) return '⭐ MASTER';
    if (percentage >= 70) return '💎 EXPERT';
    if (percentage >= 60) return '🎯 SKILLED';
    if (percentage >= 50) return '🔥 RISING';
    return '💪 ROOKIE';
  };

  const getRankForPDF = (percentage) => {
    if (percentage >= 90) return 'LEGENDARY';
    if (percentage >= 80) return 'MASTER';
    if (percentage >= 70) return 'EXPERT';
    if (percentage >= 60) return 'SKILLED';
    if (percentage >= 50) return 'RISING';
    return 'ROOKIE';
  };

  const exportToPDF = async () => {
    if (!results) return;

    try {
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pageWidth = 210;
      const pageHeight = 297;
      const margin = 20;
      
      // Background gradient effect
      pdf.setFillColor(15, 15, 30);
      pdf.rect(0, 0, pageWidth, pageHeight, 'F');
      
      // Header section with border
      pdf.setFillColor(22, 33, 62);
      pdf.roundedRect(margin, margin, pageWidth - 2 * margin, 50, 3, 3, 'F');
      
      // Decorative line
      pdf.setDrawColor(0, 212, 255);
      pdf.setLineWidth(2);
      pdf.line(margin, margin + 50, pageWidth - margin, margin + 50);
      
      // Title
      pdf.setFontSize(28);
      pdf.setTextColor(0, 212, 255);
      pdf.setFont('helvetica', 'bold');
      pdf.text('QUIZ RESULTS REPORT', pageWidth / 2, margin + 20, { align: 'center' });
      
      // Candidate name with icon
      pdf.setFontSize(18);
      pdf.setTextColor(255, 255, 255);
      pdf.text(`Candidate: ${username.toUpperCase()}`, pageWidth / 2, margin + 35, { align: 'center' });
      
      // Date
      pdf.setFontSize(11);
      pdf.setTextColor(150, 150, 150);
      const date = new Date().toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
      pdf.text(`Generated: ${date}`, pageWidth / 2, margin + 45, { align: 'center' });
      
      // Score section
      const percentage = calculatePercentage(results.score, results.totalQuestions);
      const rankForPDF = getRankForPDF(percentage);
      
      let yPos = margin + 70;
      
      // Score box with rank badge
      pdf.setFillColor(22, 33, 62);
      pdf.roundedRect(margin, yPos, pageWidth - 2 * margin, 50, 3, 3, 'F');
      
      // Rank badge at top
      pdf.setFontSize(12);
      pdf.setTextColor(255, 107, 53);
      pdf.setFont('helvetica', 'bold');
      pdf.text(rankForPDF, pageWidth / 2, yPos + 12, { align: 'center' });
      
      // Score percentage - large and centered
      pdf.setFontSize(48);
      pdf.setTextColor(0, 212, 255);
      pdf.setFont('helvetica', 'bold');
      pdf.text(`${percentage}%`, pageWidth / 2, yPos + 35, { align: 'center' });
      
      // Label
      pdf.setFontSize(10);
      pdf.setTextColor(150, 150, 150);
      pdf.setFont('helvetica', 'normal');
      pdf.text('FINAL SCORE', pageWidth / 2, yPos + 45, { align: 'center' });
      
      yPos += 65;
      
      // Stats section
      pdf.setFontSize(14);
      pdf.setTextColor(255, 255, 255);
      pdf.setFont('helvetica', 'bold');
      pdf.text('PERFORMANCE STATISTICS', margin, yPos);
      
      yPos += 10;
      
      // Stats boxes
      const stats = [
        { label: 'Correct Answers', value: results.score, color: [0, 255, 136] },
        { label: 'Incorrect Answers', value: results.totalQuestions - results.score, color: [255, 51, 102] },
        { label: 'Total Questions', value: results.totalQuestions, color: [0, 212, 255] }
      ];
      
      const boxWidth = (pageWidth - 2 * margin - 20) / 3;
      stats.forEach((stat, index) => {
        const xPos = margin + index * (boxWidth + 10);
        
        pdf.setFillColor(22, 33, 62);
        pdf.roundedRect(xPos, yPos, boxWidth, 30, 2, 2, 'F');
        
        pdf.setFontSize(24);
        pdf.setTextColor(...stat.color);
        pdf.setFont('helvetica', 'bold');
        pdf.text(stat.value.toString(), xPos + boxWidth / 2, yPos + 15, { align: 'center' });
        
        pdf.setFontSize(9);
        pdf.setTextColor(200, 200, 200);
        pdf.setFont('helvetica', 'normal');
        pdf.text(stat.label, xPos + boxWidth / 2, yPos + 24, { align: 'center' });
      });
      
      yPos += 45;
      
      // Performance message
      pdf.setFontSize(12);
      pdf.setTextColor(255, 255, 255);
      pdf.setFont('helvetica', 'bold');
      pdf.text('PERFORMANCE SUMMARY', margin, yPos);
      
      yPos += 8;
      
      pdf.setFillColor(22, 33, 62);
      pdf.roundedRect(margin, yPos, pageWidth - 2 * margin, 15, 2, 2, 'F');
      
      let message = '';
      if (percentage >= 80) message = 'Outstanding Performance! Mastered this quiz!';
      else if (percentage >= 60) message = 'Great Job! Doing really well!';
      else if (percentage >= 40) message = 'Keep Practicing! Making progress!';
      else message = 'More Practice Needed! Keep going!';
      
      pdf.setFontSize(11);
      pdf.setTextColor(0, 212, 255);
      pdf.setFont('helvetica', 'normal');
      const textLines = pdf.splitTextToSize(message, pageWidth - 2 * margin - 10);
      pdf.text(textLines, pageWidth / 2, yPos + 10, { align: 'center' });
      
      yPos += 25;
      
      // Footer
      pdf.setDrawColor(0, 212, 255);
      pdf.setLineWidth(0.5);
      pdf.line(margin, pageHeight - 30, pageWidth - margin, pageHeight - 30);
      
      pdf.setFontSize(9);
      pdf.setTextColor(150, 150, 150);
      pdf.text('Quiz Application - Powered by AI', pageWidth / 2, pageHeight - 20, { align: 'center' });
      pdf.text(`Certificate ID: QZ-${Date.now()}`, pageWidth / 2, pageHeight - 15, { align: 'center' });
      
      // Save the PDF
      pdf.save(`${username}-quiz-results-${Date.now()}.pdf`);
    } catch (error) {
      console.error('Error generating PDF:', error);
    }
  };

  if (!results) {
    return (
      <div className="results-container">
        <div className="results-card">
          <div className="error-message">
            <i className="fas fa-exclamation-circle"></i>
            No results available. Please complete a quiz first.
          </div>
          <div className="action-buttons">
            <button 
              className="action-btn home-btn"
              onClick={() => navigate('/')}
            >
              <i className="fas fa-home"></i>
              Return Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  const percentage = results ? calculatePercentage(results.score, results.totalQuestions) : 0;
  const scoreClass = getScoreColor(percentage);
  const rank = getRank(percentage);

  return (
    <div className="results-container">
      <div className="results-card">
        <div className="results-header">
          <div className="player-badge">
            <div className="player-avatar">
              <i className="fas fa-user-astronaut"></i>
            </div>
            <div className="player-info">
              <div className="player-label">PLAYER</div>
              <div className="player-name">{username.toUpperCase()}</div>
            </div>
          </div>
          <h1 className="results-title">
            <span className="title-icon">🎮</span>
            MISSION COMPLETE
            <span className="title-icon">🎮</span>
          </h1>
        </div>
        
        <div className="score-overview">
          <div className={`score-circle ${scoreClass}`}>
            <div className="rank-badge">{rank}</div>
            <div className="score-number">{percentage}%</div>
            <div className="score-label">FINAL SCORE</div>
          </div>
        </div>

        <div className="stats-grid">
          <div className="stat-item">
            <i className="fas fa-check-circle"></i>
            <div className="stat-value">{results.score}</div>
            <div className="stat-label">Correct Answers</div>
          </div>
          <div className="stat-item">
            <i className="fas fa-times-circle"></i>
            <div className="stat-value">{results.totalQuestions - results.score}</div>
            <div className="stat-label">Incorrect Answers</div>
          </div>
          <div className="stat-item">
            <i className="fas fa-list"></i>
            <div className="stat-value">{results.totalQuestions}</div>
            <div className="stat-label">Total Questions</div>
          </div>
        </div>

        <div className="performance-summary">
          <h2>Performance Summary</h2>
          <div className={`summary-message ${scoreClass}`}>
            {percentage >= 80 && "Excellent! You've mastered this quiz!"}
            {percentage >= 60 && percentage < 80 && "Good job! You're doing well!"}
            {percentage >= 40 && percentage < 60 && "Keep practicing, you're getting there!"}
            {percentage < 40 && "More practice will help improve your score."}
          </div>
        </div>

        <div className="answers-review">
          <h2>Answer Review</h2>
          {results.answers.map((answer, index) => (
            <div 
              key={answer.questionId} 
              className={`answer-item ${
                results.results[index].isCorrect ? 'correct' : 'incorrect'
              }`}
            >
              <div className="answer-number">Question {index + 1}</div>
              <div className="answer-question">{answer.question}</div>
              <div className="answer-details">
                <div className="answer-row">
                  <span className="answer-label">Your Answer:</span>
                  <span className={`answer-value ${results.results[index].isCorrect ? 'correct' : 'incorrect'}`}>
                    {answer.selectedAnswer || 'No answer (Time expired)'}
                  </span>
                </div>
                <div className="answer-row">
                  <span className="answer-label">Correct Answer:</span>
                  <span className="answer-value correct">
                    {results.results[index].correctAnswer}
                  </span>
                </div>
              </div>
              <div className="answer-status">
                {results.results[index].isCorrect ? (
                  <i className="fas fa-check-circle"></i>
                ) : (
                  <i className="fas fa-times-circle"></i>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="action-buttons">
          <button 
            className="action-btn export-btn"
            onClick={exportToPDF}
          >
            <i className="fas fa-file-pdf"></i>
            Export to PDF
          </button>
          <button 
            className="action-btn retry-btn"
            onClick={() => navigate('/quiz')}
          >
            <i className="fas fa-redo"></i>
            Try Again
          </button>
          <button 
            className="action-btn home-btn"
            onClick={() => navigate('/')}
          >
            <i className="fas fa-home"></i>
            Return Home
          </button>
        </div>
      </div>
    </div>
  );
};

export default Results; 