const fs = require('fs');
const path = require('path');

const initializeDataDirectory = () => {
  const dataDir = path.join(__dirname, '../data');
  const adminFile = path.join(dataDir, 'admin.json');
  const usersFile = path.join(dataDir, 'users.json');

  // Create data directory if it doesn't exist
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir);
  }

  // Create admin.json if it doesn't exist
  if (!fs.existsSync(adminFile)) {
    const adminData = {
      admins: [
        {
          id: 1,
          username: 'admin',
          password: 'admin123',
          role: 'admin'
        }
      ]
    };
    fs.writeFileSync(adminFile, JSON.stringify(adminData, null, 2));
  }

  // Create users.json if it doesn't exist
  if (!fs.existsSync(usersFile)) {
    const userData = {
      users: []
    };
    fs.writeFileSync(usersFile, JSON.stringify(userData, null, 2));
  }
};

module.exports = {
  initializeDataDirectory
}; 