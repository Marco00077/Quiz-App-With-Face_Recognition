const fs = require('fs');
const path = require('path');

const adminFile = path.join(__dirname, '../data/admin.json');
const usersFile = path.join(__dirname, '../data/users.json');

// Helper function to read JSON files
const readJsonFile = (filePath) => {
  try {
    const data = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    return null;
  }
};

// Helper function to write JSON files
const writeJsonFile = (filePath, data) => {
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
    return true;
  } catch (error) {
    return false;
  }
};

const findUser = (username) => {
  // Check admin.json first
  const adminData = readJsonFile(adminFile);
  if (adminData) {
    const admin = adminData.admins.find(a => a.username === username);
    if (admin) return admin;
  }

  // Check users.json
  const userData = readJsonFile(usersFile);
  if (userData) {
    const user = userData.users.find(u => u.username === username);
    if (user) return user;
  }

  return null;
};

const addUser = (username, password) => {
  const userData = readJsonFile(usersFile) || { users: [] };
  
  const newUser = {
    id: userData.users.length + 1,
    username,
    password,
    role: 'user'
  };

  userData.users.push(newUser);
  
  if (writeJsonFile(usersFile, userData)) {
    return newUser;
  }
  return null;
};

const getAllUsers = () => {
  const adminData = readJsonFile(adminFile) || { admins: [] };
  const userData = readJsonFile(usersFile) || { users: [] };
  return [...adminData.admins, ...userData.users];
};

module.exports = {
  findUser,
  addUser,
  getAllUsers
}; 