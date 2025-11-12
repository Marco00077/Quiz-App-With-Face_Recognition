const XLSX = require('xlsx');
const path = require('path');

const fixDuplicateIds = () => {
  try {
    const workbook = XLSX.readFile(path.join(__dirname, '../data/quiz_questions.xlsx'));
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(worksheet);

    console.log('Fixing duplicate IDs...');
    console.log('Original data:', data);

    // Create a map to track seen questions and their new IDs
    const seenQuestions = new Map();
    let nextId = 1;

    // Reassign IDs while preserving the order
    const fixedData = data.map(row => {
      // Create a unique key based on the question content
      const questionKey = row.question.toLowerCase().trim();
      
      // If we've seen this question before, use its assigned ID
      if (seenQuestions.has(questionKey)) {
        return { ...row, id: seenQuestions.get(questionKey) };
      }

      // Otherwise, assign a new ID
      seenQuestions.set(questionKey, nextId);
      return { ...row, id: nextId++ };
    });

    console.log('Fixed data:', fixedData);

    // Write back to worksheet
    const newWs = XLSX.utils.json_to_sheet(fixedData);
    workbook.Sheets[sheetName] = newWs;
    XLSX.writeFile(workbook, path.join(__dirname, '../data/quiz_questions.xlsx'));

    return fixedData;
  } catch (error) {
    console.error('Error fixing duplicate IDs:', error);
    return null;
  }
};

const readQuizData = () => {
  try {
    const workbook = XLSX.readFile(path.join(__dirname, '../data/quiz_questions.xlsx'));
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(worksheet);

    console.log('Raw Excel data:', data);

    // Check for duplicate IDs
    const ids = data.map(row => row.id);
    const hasDuplicates = ids.length !== new Set(ids).size;
    if (hasDuplicates) {
      console.log('Found duplicate IDs, fixing...');
      return fixDuplicateIds();
    }

    return data.map(row => {
      // Ensure we have all the required fields
      if (!row.id || !row.question || !row.correctAnswer) {
        console.error('Invalid question data:', row);
        return null;
      }

      const formatted = {
        id: row.id,
        question: row.question,
        options: [row.option1, row.option2, row.option3, row.option4].filter(Boolean),
        correctAnswer: row.correctAnswer,
        timeLimit: row.timeLimit || 30,
        // Preserve the original option fields
        option1: row.option1 || '',
        option2: row.option2 || '',
        option3: row.option3 || '',
        option4: row.option4 || ''
      };

      // Validate that correctAnswer is one of the options
      if (!formatted.options.includes(formatted.correctAnswer)) {
        console.error('Correct answer not in options:', {
          question: formatted.question,
          correctAnswer: formatted.correctAnswer,
          options: formatted.options
        });
      }

      console.log('Formatted question:', formatted);
      return formatted;
    }).filter(Boolean); // Remove any null entries
  } catch (error) {
    console.error('Error reading Excel file:', error);
    return [];
  }
};

module.exports = {
  readQuizData,
  fixDuplicateIds
}; 