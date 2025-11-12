# 🎮 Quiz App with Face Recognition

A modern, gaming-themed quiz application with face recognition login built with React, Node.js, and Python OpenCV.

## ✨ Features

### Core Features
- **Interactive Quiz System** - Timed questions with multiple choice answers
- **Real-time Timer** - 30-second countdown for each question
- **Score Tracking** - Instant feedback and detailed results
- **Admin Dashboard** - Add, edit, and delete quiz questions
- **User Authentication** - Secure JWT-based login system
- **Face Recognition Login** - Login using facial recognition (optional)

### Face Recognition
- **Register Face** - Capture and train facial recognition model
- **Face Login** - Login without password using your face
- **Delete Face Data** - Remove your facial data anytime
- **Secure & Local** - All face data stored locally on server

### UI/UX
- **Gaming Theme** - Dark cyberpunk design with neon accents
- **Responsive Design** - Works on desktop, tablet, and mobile
- **Smooth Animations** - Polished transitions and effects
- **PDF Export** - Download quiz results with candidate name

## 🚀 Quick Start

### Prerequisites
- **Node.js** (v14 or higher)
- **Python** (v3.7 or higher)
- **npm** or **yarn**
- **Webcam** (for face recognition)

### Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd quiz-app
```

2. **Install Node.js dependencies**
```bash
npm install
```

3. **Install Python dependencies**
```bash
cd facial_feature
pip install -r requirements.txt
cd ..
```

4. **Start the application**

Backend server:
```bash
npm run server
```

Frontend (in a new terminal):
```bash
npm run client
```

Or run both together:
```bash
npm run dev
```

5. **Access the application**
- Frontend: http://localhost:3000
- Backend: http://localhost:5000

## 📁 Project Structure

```
quiz-app/
├── backend/
│   ├── data/
│   │   ├── faces/          # User face images
│   │   ├── temp/           # Temporary uploads
│   │   ├── admin.json      # Admin credentials
│   │   ├── users.json      # User data
│   │   ├── classifier.yml  # Face recognition model
│   │   └── quiz_questions.xlsx
│   ├── middleware/
│   │   └── auth.js         # JWT authentication
│   ├── models/
│   │   └── User.js         # User model
│   ├── routes/
│   │   ├── authRoutes.js   # Login/Register
│   │   ├── quizRoutes.js   # Quiz operations
│   │   └── faceRoutes.js   # Face recognition
│   ├── utils/
│   │   ├── initData.js     # Initialize data
│   │   └── excelUtils.js   # Excel operations
│   └── server.js           # Express server
├── frontend/
│   └── src/
│       ├── components/
│       │   ├── Home.js              # Home page
│       │   ├── Quiz.js              # Quiz interface
│       │   ├── Results.js           # Results page
│       │   ├── Login.js             # Login page
│       │   ├── Register.js          # Registration
│       │   ├── AdminDashboard.js    # Admin panel
│       │   ├── FaceRegistration.js  # Face registration
│       │   └── FaceLogin.js         # Face login
│       ├── context/
│       │   └── AuthContext.js       # Auth state
│       └── App.js
├── facial_feature/
│   ├── dataset_trainer.py   # Face capture & training
│   ├── face_recognizer.py   # Face recognition
│   ├── train_model.py       # Model training
│   ├── test_opencv.py       # Test OpenCV setup
│   └── requirements.txt     # Python dependencies
└── package.json
```

## 🎯 Usage

### For Users

#### 1. Register Account
- Click "Register" on login page
- Enter username and password
- Login with credentials

#### 2. Register Face (Optional)
- After login, click "Register Face" on home page
- Allow camera permissions
- Click "Start Camera"
- Position your face in the frame
- Click "Register Face"
- Wait for training to complete (1-2 minutes)

#### 3. Take Quiz
- Click "Start Quiz" on home page
- Answer questions within time limit
- View results and download PDF report

#### 4. Face Login (After Registration)
- On login page, click "Login with Face Recognition"
- Allow camera permissions
- Position your face and click "Login"
- Automatically logged in

### For Admins

#### Default Admin Credentials
- Username: `admin`
- Password: `admin123`

#### Admin Features
- Add new questions with options and time limits
- Edit existing questions
- Delete questions
- View all questions in the database

## 🔧 Configuration

### Backend Configuration
Edit `backend/server.js`:
```javascript
const PORT = process.env.PORT || 5000;
```

### Face Recognition Settings
Edit `facial_feature/train_model.py`:
- Image size: 200x200 pixels
- Number of images: 30 per user
- Algorithm: LBPH (Local Binary Patterns Histograms)

## 🎨 Customization

### Theme Colors
Edit CSS variables in `frontend/src/App.css`:
```css
:root {
  --primary-color: #00d4ff;    /* Cyan */
  --accent-color: #ff6b35;     /* Orange */
  --success-color: #00ff88;    /* Green */
  --dark-bg: #0f0f1e;          /* Dark background */
}
```

### Quiz Settings
- Time limit per question: Edit in Admin Dashboard
- Number of questions: Managed in database
- Passing score: Customize in Results component

## 🐛 Troubleshooting

### Face Recognition Not Working

**Test OpenCV Installation:**
```bash
cd facial_feature
python test_opencv.py
```

**Common Issues:**

1. **"Module 'cv2' has no attribute 'face'"**
   - Solution: Install opencv-contrib-python
   ```bash
   pip install opencv-contrib-python
   ```

2. **"Python not found"**
   - Solution: Add Python to system PATH or use full path
   - Windows: Use `py` instead of `python`

3. **Camera not accessible**
   - Solution: Allow camera permissions in browser
   - Close other apps using camera

4. **"No trained classifier found"**
   - Solution: Register at least one face first

### Backend Issues

1. **Port already in use**
   ```bash
   # Windows
   netstat -ano | findstr :5000
   taskkill /PID <PID> /F
   ```

2. **Module not found**
   ```bash
   npm install
   ```

### Frontend Issues

1. **Cannot connect to backend**
   - Ensure backend is running on port 5000
   - Check CORS settings

2. **Face registration fails**
   - Check backend logs
   - Verify Python and OpenCV are installed
   - Ensure camera permissions granted

## 📊 Technologies Used

### Frontend
- React 19
- React Router DOM
- Axios
- Bootstrap 5
- Font Awesome
- jsPDF (PDF generation)

### Backend
- Node.js
- Express.js
- JWT (Authentication)
- Multer (File uploads)
- XLSX (Excel operations)

### Face Recognition
- Python 3
- OpenCV (cv2)
- opencv-contrib-python (Face recognition)
- NumPy

## 🔐 Security

- **JWT Authentication** - Secure token-based auth
- **Password Storage** - Plain text (⚠️ Use bcrypt in production)
- **Face Data** - Stored locally, not in cloud
- **CORS** - Configured for localhost
- **File Upload** - Limited to 5MB images only

## 📝 API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration

### Quiz
- `GET /api/quiz/questions` - Get quiz questions
- `POST /api/quiz/submit` - Submit quiz answers
- `POST /api/quiz/add` - Add question (admin)
- `PUT /api/quiz/update/:id` - Update question (admin)
- `DELETE /api/quiz/delete/:id` - Delete question (admin)

### Face Recognition
- `POST /api/face/register` - Register face
- `POST /api/face/login` - Login with face
- `GET /api/face/status` - Check face registration status
- `DELETE /api/face/delete` - Delete face data

## 🎮 Gaming Theme Features

- **Dark Cyberpunk Design** - Neon cyan and orange accents
- **Glowing Effects** - Text shadows and borders
- **Smooth Animations** - Transitions and hover effects
- **Rank System** - Legendary, Master, Expert, Skilled, Rising, Rookie
- **Achievement Feel** - Gaming-style feedback and rewards

## 📱 Responsive Design

- **Desktop** - Full-featured experience
- **Tablet** - Optimized layout
- **Mobile** - Touch-friendly interface
- **All Devices** - Camera support for face recognition

## 🚀 Deployment

### Production Build

1. **Build frontend**
```bash
cd frontend
npm run build
```

2. **Set environment**
```bash
set NODE_ENV=production
```

3. **Start server**
```bash
npm start
```

### Environment Variables
Create `.env` file:
```
PORT=5000
JWT_SECRET=your-secret-key
NODE_ENV=production
```

## 📄 License

This project is open source and available under the MIT License.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📧 Support

For issues and questions:
1. Check the Troubleshooting section
2. Review backend/frontend logs
3. Test OpenCV installation with `test_opencv.py`

## 🎉 Acknowledgments

- OpenCV for face recognition
- React team for the framework
- Bootstrap for UI components
- Font Awesome for icons

---

**Built with ❤️ using React, Node.js, and Python**

🎮 **Enjoy your gaming-themed quiz experience!** ✨
