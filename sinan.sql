CREATE DATABASE salary_management;

USE salary_management;

CREATE TABLE users (
  id INT PRIMARY KEY AUTO_INCREMENT,
  username VARCHAR(100),
  password VARCHAR(255),
  role ENUM('admin', 'employee')
);

CREATE TABLE employees (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(100),
  email VARCHAR(100),
  phone VARCHAR(15),
  department VARCHAR(50),
  joining_date DATE,
  user_id INT,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE salaries (
  id INT PRIMARY KEY AUTO_INCREMENT,
  employee_id INT,
  basic DECIMAL(10,2),
  hra DECIMAL(10,2),
  bonus DECIMAL(10,2),
  deduction DECIMAL(10,2),
  month VARCHAR(10),
  year INT,
  total DECIMAL(10,2),
  FOREIGN KEY (employee_id) REFERENCES employees(id)
);
INSERT INTO users (username, password) VALUES ('admin', '123456');
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=salary_management
JWT_SECRET=your_secret_key_here
   CREATE DATABASE salary_management;
   USE salary_management;
      INSERT INTO users (username, email, password) 
   VALUES ('testuser', 'test@example.com', '$2a$10$YourHashedPasswordHere');
   CREATE DATABASE IF NOT EXISTS salary_management;
USE salary_management;

CREATE TABLE IF NOT EXISTS users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS employees (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(255) NOT NULL,
    position VARCHAR(255) NOT NULL,
    department VARCHAR(255) NOT NULL,
    join_date DATE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS salaries (
    id INT PRIMARY KEY AUTO_INCREMENT,
    employee_id INT NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    effective_date DATE NOT NULL,
    type ENUM('base', 'bonus', 'allowance') NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
);
curl -X POST http://localhost:3000/api/auth/register \
-H "Content-Type: application/json" \
-d '{"username":"testuser","email":"test@example.com","password":"password123"}'