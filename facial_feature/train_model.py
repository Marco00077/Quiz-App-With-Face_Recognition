#!/usr/bin/env python
# Train face recognition model from existing images

import cv2
import os
import numpy as np
import sys

def train_model(data_dir):
    """Train face recognition model from images in data_dir"""
    print(f"Training model from: {data_dir}")
    
    # Initialize
    face_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_default.xml')
    recognizer = cv2.face.LBPHFaceRecognizer_create()
    
    faces = []
    labels = []
    user_label = {}
    current_label = 0
    
    # Process each user directory
    for username in os.listdir(data_dir):
        user_path = os.path.join(data_dir, username)
        if not os.path.isdir(user_path):
            continue
            
        print(f"Processing user: {username}")
        user_label[username] = current_label
        image_count = 0
        
        # Process each image
        for filename in os.listdir(user_path):
            if not filename.endswith('.jpg'):
                continue
                
            image_path = os.path.join(user_path, filename)
            
            # Read image
            img = cv2.imread(image_path)
            if img is None:
                print(f"Warning: Could not read {image_path}")
                continue
            
            # Convert to grayscale
            gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
            
            # Detect faces
            detected_faces = face_cascade.detectMultiScale(gray, 1.3, 5)
            
            # Use the largest face
            if len(detected_faces) > 0:
                # Sort by area and take largest
                detected_faces = sorted(detected_faces, key=lambda x: x[2] * x[3], reverse=True)
                x, y, w, h = detected_faces[0]
                
                # Extract and resize face
                face_img = gray[y:y+h, x:x+w]
                face_img = cv2.resize(face_img, (200, 200))
                
                faces.append(face_img)
                labels.append(current_label)
                image_count += 1
        
        print(f"  Processed {image_count} images for {username}")
        current_label += 1
    
    if not faces:
        print("ERROR: No faces found in images")
        return False
    
    print(f"\nTraining model with {len(faces)} face images from {len(user_label)} users...")
    
    try:
        # Train the recognizer
        recognizer.train(faces, np.array(labels))
        
        # Save model
        backend_dir = os.path.join(os.path.dirname(data_dir))
        model_path = os.path.join(backend_dir, 'classifier.yml')
        recognizer.save(model_path)
        print(f"Model saved to: {model_path}")
        
        # Save user labels
        labels_path = os.path.join(backend_dir, 'user_labels.txt')
        with open(labels_path, 'w') as f:
            for username, label in user_label.items():
                f.write(f"{username},{label}\n")
        print(f"Labels saved to: {labels_path}")
        
        print("\nTraining completed successfully!")
        return True
        
    except Exception as e:
        print(f"ERROR during training: {str(e)}")
        import traceback
        traceback.print_exc()
        return False

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python train_model.py <data_directory>")
        sys.exit(1)
    
    data_dir = sys.argv[1]
    
    if not os.path.exists(data_dir):
        print(f"ERROR: Directory not found: {data_dir}")
        sys.exit(1)
    
    success = train_model(data_dir)
    sys.exit(0 if success else 1)
