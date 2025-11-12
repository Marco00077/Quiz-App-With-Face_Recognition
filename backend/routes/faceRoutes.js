const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { authenticateToken } = require('../middleware/auth');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../data/temp');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
      console.log(`Created temp directory: ${uploadDir}`);
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const filename = `face_${Date.now()}_${Math.random().toString(36).substr(2, 9)}.jpg`;
    console.log(`Saving file: ${filename}`);
    cb(null, filename);
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  }
});

// Register face for authenticated user
router.post('/register', authenticateToken, upload.array('images', 50), async (req, res) => {
  const username = req.user.username;
  
  console.log(`Starting face registration for user: ${username}`);
  console.log(`Received ${req.files?.length || 0} images`);
  
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ 
      success: false, 
      message: 'No images provided' 
    });
  }
  
  try {
    // Create user directory
    const userDir = path.join(__dirname, '../data/faces', username);
    console.log(`User directory path: ${userDir}`);
    
    if (!fs.existsSync(userDir)) {
      fs.mkdirSync(userDir, { recursive: true });
      console.log(`Created user directory: ${userDir}`);
    } else {
      console.log(`User directory already exists: ${userDir}`);
    }
    
    // Save all uploaded images
    const savedImages = [];
    for (let i = 0; i < req.files.length; i++) {
      const file = req.files[i];
      const destPath = path.join(userDir, `face_${i}.jpg`);
      console.log(`Moving ${file.path} to ${destPath}`);
      
      try {
        fs.renameSync(file.path, destPath);
        savedImages.push(destPath);
        console.log(`✓ Saved image ${i + 1}/${req.files.length}`);
      } catch (err) {
        console.error(`✗ Failed to save image ${i}: ${err.message}`);
      }
    }
    
    console.log(`Successfully saved ${savedImages.length} images for ${username} in ${userDir}`);
    
    // Train the model using Python script
    const pythonScript = path.join(__dirname, '../../facial_feature/train_model.py');
    const dataDir = path.join(__dirname, '../data/faces');
    
    const pythonProcess = spawn('python', [pythonScript, dataDir]);
    
    let output = '';
    let errorOutput = '';
    
    pythonProcess.stdout.on('data', (data) => {
      output += data.toString();
      console.log(`Python stdout: ${data}`);
    });
    
    pythonProcess.stderr.on('data', (data) => {
      errorOutput += data.toString();
      console.error(`Python stderr: ${data}`);
    });
    
    pythonProcess.on('close', (code) => {
      console.log(`Python process exited with code ${code}`);
      
      if (code === 0) {
        // Update user's face registration status
        const usersFile = path.join(__dirname, '../data/users.json');
        try {
          const usersData = JSON.parse(fs.readFileSync(usersFile, 'utf8'));
          const userIndex = usersData.users.findIndex(u => u.username === username);
          
          if (userIndex !== -1) {
            usersData.users[userIndex].faceRegistered = true;
            fs.writeFileSync(usersFile, JSON.stringify(usersData, null, 2));
          }
        } catch (err) {
          console.error('Error updating user data:', err);
        }
        
        res.json({ 
          success: true, 
          message: 'Face registered successfully',
          imagesCount: savedImages.length
        });
      } else {
        res.status(500).json({ 
          success: false, 
          message: 'Model training failed',
          error: errorOutput || output
        });
      }
    });
    
    pythonProcess.on('error', (error) => {
      console.error(`Failed to start Python process: ${error}`);
      res.status(500).json({ 
        success: false, 
        message: 'Failed to train model',
        error: error.message
      });
    });
    
  } catch (error) {
    console.error('Error during face registration:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Server error during registration',
      error: error.message
    });
  }
});

// Login with face recognition
router.post('/login', upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No image provided' });
    }
    
    const imagePath = req.file.path;
    console.log(`Processing face login with image: ${imagePath}`);
    
    // Path to Python script
    const pythonScript = path.join(__dirname, '../../facial_feature/face_recognizer.py');
    
    // Spawn Python process
    const pythonProcess = spawn('python', [pythonScript, imagePath]);
    
    let output = '';
    let errorOutput = '';
    
    pythonProcess.stdout.on('data', (data) => {
      output += data.toString();
      console.log(`Python stdout: ${data}`);
    });
    
    pythonProcess.stderr.on('data', (data) => {
      errorOutput += data.toString();
      console.error(`Python stderr: ${data}`);
    });
    
    pythonProcess.on('close', (code) => {
      // Clean up uploaded file
      try {
        fs.unlinkSync(imagePath);
      } catch (err) {
        console.error('Error deleting temp file:', err);
      }
      
      console.log(`Python process exited with code ${code}`);
      
      if (code === 0 && output.includes('RECOGNIZED:')) {
        // Extract username from output
        const match = output.match(/RECOGNIZED:(\w+)/);
        if (match && match[1]) {
          const username = match[1];
          
          // Find user and generate token
          const { findUser } = require('../models/User');
          const { generateToken } = require('../middleware/auth');
          
          const user = findUser(username);
          if (user) {
            const token = generateToken(user);
            res.json({
              success: true,
              message: 'Face login successful',
              token: token,
              user: {
                id: user.id,
                username: user.username,
                role: user.role
              }
            });
          } else {
            res.status(404).json({ 
              success: false,
              message: 'User not found' 
            });
          }
        } else {
          res.status(401).json({ 
            success: false,
            message: 'Face not recognized' 
          });
        }
      } else {
        res.status(401).json({ 
          success: false,
          message: 'Face not recognized',
          error: errorOutput || output
        });
      }
    });
    
    pythonProcess.on('error', (error) => {
      // Clean up uploaded file
      try {
        fs.unlinkSync(imagePath);
      } catch (err) {
        console.error('Error deleting temp file:', err);
      }
      
      console.error(`Failed to start Python process: ${error}`);
      res.status(500).json({ 
        success: false,
        message: 'Failed to process face recognition',
        error: error.message
      });
    });
    
  } catch (error) {
    console.error('Face login error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error during face login',
      error: error.message
    });
  }
});

// Check if user has registered face
router.get('/status', authenticateToken, (req, res) => {
  const username = req.user.username;
  
  const usersFile = path.join(__dirname, '../data/users.json');
  try {
    const usersData = JSON.parse(fs.readFileSync(usersFile, 'utf8'));
    const user = usersData.users.find(u => u.username === username);
    
    res.json({
      faceRegistered: user?.faceRegistered || false
    });
  } catch (err) {
    res.status(500).json({ message: 'Error checking face status' });
  }
});

// Delete face data for authenticated user
router.delete('/delete', authenticateToken, async (req, res) => {
  const username = req.user.username;
  
  console.log(`Deleting face data for user: ${username}`);
  
  try {
    // Delete user's face images directory
    const userDir = path.join(__dirname, '../data/faces', username);
    
    if (fs.existsSync(userDir)) {
      // Delete all files in the directory
      const files = fs.readdirSync(userDir);
      for (const file of files) {
        fs.unlinkSync(path.join(userDir, file));
      }
      // Delete the directory
      fs.rmdirSync(userDir);
      console.log(`Deleted face data directory: ${userDir}`);
    } else {
      console.log(`No face data found for user: ${username}`);
    }
    
    // Update user's face registration status
    const usersFile = path.join(__dirname, '../data/users.json');
    try {
      const usersData = JSON.parse(fs.readFileSync(usersFile, 'utf8'));
      const userIndex = usersData.users.findIndex(u => u.username === username);
      
      if (userIndex !== -1) {
        usersData.users[userIndex].faceRegistered = false;
        fs.writeFileSync(usersFile, JSON.stringify(usersData, null, 2));
        console.log(`Updated user registration status to false`);
      }
    } catch (err) {
      console.error('Error updating user data:', err);
    }
    
    // Retrain model with remaining users
    const dataDir = path.join(__dirname, '../data/faces');
    const remainingUsers = fs.readdirSync(dataDir).filter(file => {
      return fs.statSync(path.join(dataDir, file)).isDirectory();
    });
    
    if (remainingUsers.length > 0) {
      console.log(`Retraining model with ${remainingUsers.length} remaining users...`);
      
      const pythonScript = path.join(__dirname, '../../facial_feature/train_model.py');
      const pythonProcess = spawn('python', [pythonScript, dataDir]);
      
      pythonProcess.on('close', (code) => {
        if (code === 0) {
          console.log('Model retrained successfully');
        } else {
          console.error('Failed to retrain model');
        }
      });
    } else {
      // No users left, delete the model files
      const classifierPath = path.join(__dirname, '../data/classifier.yml');
      const labelsPath = path.join(__dirname, '../data/user_labels.txt');
      
      if (fs.existsSync(classifierPath)) {
        fs.unlinkSync(classifierPath);
        console.log('Deleted classifier file');
      }
      if (fs.existsSync(labelsPath)) {
        fs.unlinkSync(labelsPath);
        console.log('Deleted labels file');
      }
    }
    
    res.json({
      success: true,
      message: 'Face data deleted successfully'
    });
    
  } catch (error) {
    console.error('Error deleting face data:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete face data',
      error: error.message
    });
  }
});

// Test endpoint
router.get('/test', (req, res) => {
  res.json({ 
    success: true, 
    message: 'Face recognition API is working',
    timestamp: new Date().toISOString()
  });
});

module.exports = router;
