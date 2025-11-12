const express = require('express');
const router = express.Router();
const { readQuizData } = require('../utils/excelUtils');
const { isAdmin } = require('../middleware/auth');
const XLSX = require('xlsx');
const path = require('path');

// Get all quiz questions (users get questions without answers)
router.get('/questions', (req, res) => {
  try {
    const questions = readQuizData();
    // Remove correct answers for non-admin users
    const sanitizedQuestions = req.user.role === 'admin' 
      ? questions 
      : questions.map(({ correctAnswer, ...rest }) => rest);
    res.json(sanitizedQuestions);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching questions' });
  }
});

// Admin route to add new question
router.post('/questions', isAdmin, (req, res) => {
  try {
    const { question, options, correctAnswer, timeLimit } = req.body;
    
    // Read existing workbook
    const workbook = XLSX.readFile(path.join(__dirname, '../data/quiz_questions.xlsx'));
    const ws = workbook.Sheets[workbook.SheetNames[0]];
    
    // Convert to array and add new question
    const data = XLSX.utils.sheet_to_json(ws);
    
    // Find the highest existing ID
    const maxId = data.reduce((max, q) => Math.max(max, q.id || 0), 0);
    
    // Create new question with next available ID
    const newQuestion = {
      id: maxId + 1,
      question,
      option1: options[0],
      option2: options[1],
      option3: options[2],
      option4: options[3],
      correctAnswer,
      timeLimit: timeLimit || 30
    };

    console.log('Adding new question:', newQuestion);
    
    // Add to data array
    data.push(newQuestion);
    
    // Write back to worksheet
    const newWs = XLSX.utils.json_to_sheet(data);
    workbook.Sheets[workbook.SheetNames[0]] = newWs;
    
    // Write to file
    XLSX.writeFile(workbook, path.join(__dirname, '../data/quiz_questions.xlsx'));

    // Format response for frontend
    const responseData = {
      id: newQuestion.id,
      question: newQuestion.question,
      options: [
        newQuestion.option1,
        newQuestion.option2,
        newQuestion.option3,
        newQuestion.option4
      ],
      correctAnswer: newQuestion.correctAnswer,
      timeLimit: newQuestion.timeLimit
    };

    res.status(201).json(responseData);
  } catch (error) {
    console.error('Error adding question:', error);
    res.status(500).json({ message: 'Error adding question' });
  }
});

// Admin route to delete question
router.delete('/questions/:id', isAdmin, (req, res) => {
  try {
    const questionId = parseInt(req.params.id);
    const workbook = XLSX.readFile(path.join(__dirname, '../data/quiz_questions.xlsx'));
    const ws = workbook.Sheets[workbook.SheetNames[0]];
    
    // Convert to array and remove question
    const data = XLSX.utils.sheet_to_json(ws);
    const filteredData = data.filter(q => q.id !== questionId);
    
    // Write back to worksheet
    const newWs = XLSX.utils.json_to_sheet(filteredData);
    workbook.Sheets[workbook.SheetNames[0]] = newWs;
    
    // Write to file
    XLSX.writeFile(workbook, path.join(__dirname, '../data/quiz_questions.xlsx'));

    res.json({ message: 'Question deleted successfully' });
  } catch (error) {
    console.error('Error deleting question:', error);
    res.status(500).json({ message: 'Error deleting question' });
  }
});

// Admin route to update question
router.put('/questions/:id', isAdmin, (req, res) => {
  try {
    const questionId = parseInt(req.params.id);
    let { question, options, correctAnswer, timeLimit } = req.body;
    
    // Ensure options is an array with 4 elements
    options = Array.isArray(options) ? [...options] : [];
    while (options.length < 4) {
      options.push('');
    }
    options = options.slice(0, 4);

    // Validate correctAnswer is in options
    if (!options.includes(correctAnswer)) {
      return res.status(400).json({ 
        message: 'Correct answer must be one of the options',
        received: { correctAnswer, options }
      });
    }

    console.log('Processing update for question:', questionId);
    console.log('Update data:', { question, options, correctAnswer, timeLimit });
    
    // Read existing workbook
    const workbook = XLSX.readFile(path.join(__dirname, '../data/quiz_questions.xlsx'));
    const ws = workbook.Sheets[workbook.SheetNames[0]];
    
    // Convert to array and find question
    const data = XLSX.utils.sheet_to_json(ws);
    const questionIndex = data.findIndex(q => q.id === questionId);
    
    if (questionIndex === -1) {
      return res.status(404).json({ message: 'Question not found' });
    }

    // Get existing question data
    const existingQuestion = data[questionIndex];
    console.log('Found existing question:', existingQuestion);
    
    // Create updated question with all fields
    const updatedQuestion = {
      ...existingQuestion,
      id: questionId,
      question: question || existingQuestion.question,
      option1: options[0],
      option2: options[1],
      option3: options[2],
      option4: options[3],
      correctAnswer: correctAnswer, // Always use the new correctAnswer
      timeLimit: timeLimit || existingQuestion.timeLimit || 30
    };
    
    console.log('Saving updated question:', updatedQuestion);
    
    // Update in data array
    data[questionIndex] = updatedQuestion;
    
    // Write back to worksheet
    const newWs = XLSX.utils.json_to_sheet(data);
    workbook.Sheets[workbook.SheetNames[0]] = newWs;
    
    // Write to file
    XLSX.writeFile(workbook, path.join(__dirname, '../data/quiz_questions.xlsx'));

    // Format response for frontend
    const responseData = {
      id: updatedQuestion.id,
      question: updatedQuestion.question,
      options: [
        updatedQuestion.option1,
        updatedQuestion.option2,
        updatedQuestion.option3,
        updatedQuestion.option4
      ],
      correctAnswer: updatedQuestion.correctAnswer,
      timeLimit: updatedQuestion.timeLimit
    };
    
    console.log('Sending response:', responseData);
    res.json(responseData);
  } catch (error) {
    console.error('Update error:', error);
    res.status(500).json({ message: 'Error updating question' });
  }
});

// Submit quiz answers
router.post('/submit', (req, res) => {
  try {
    const { answers, timeSpent } = req.body;
    const questions = readQuizData();
    
    console.log('Processing quiz submission:');
    console.log('Submitted answers:', answers);
    console.log('Questions from DB:', questions);
    
    let score = 0;
    // Create a map of submitted answers by questionId
    const answersMap = new Map(answers.map(a => [a.questionId, a]));
    
    // Process all questions in order
    const results = questions.map(question => {
      const submittedAnswer = answersMap.get(question.id);
      const isCorrect = submittedAnswer && submittedAnswer.selectedAnswer === question.correctAnswer;
      
      if (isCorrect) score++;
      
      console.log('Comparing answer:', {
        questionId: question.id,
        submitted: submittedAnswer ? submittedAnswer.selectedAnswer : null,
        correct: question.correctAnswer
      });
      
      return {
        questionId: question.id,
        isCorrect,
        correctAnswer: question.correctAnswer
      };
    });

    const totalQuestions = questions.length;
    const percentage = (score / totalQuestions) * 100;

    // Ensure answers array matches questions order
    const orderedAnswers = questions.map(question => {
      const answer = answersMap.get(question.id);
      return answer || {
        questionId: question.id,
        question: question.question,
        selectedAnswer: null
      };
    });

    const response = {
      score,
      totalQuestions,
      percentage,
      timeSpent,
      results,
      answers: orderedAnswers
    };
    
    console.log('Quiz results:', response);
    res.json(response);
  } catch (error) {
    console.error('Quiz submission error:', error);
    res.status(500).json({ message: 'Error processing quiz submission' });
  }
});

module.exports = router; 