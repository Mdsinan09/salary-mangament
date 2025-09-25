const express = require('express');
const mysql = require('mysql2');
const bodyParser = require('body-parser');
const cors = require('cors');
const path = require('path');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const mysql2 = require('mysql2');

const app = express();
const port = 3000;
const secretKey = 'your_secret_key';

app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
// View salary route (fetch by employee_id, month, and year)
app.get('/api/view-salary', verifyToken, (req, res) => {
  const { employee_id, month, year } = req.query;

  // First verify if employee exists
  const checkEmployee = 'SELECT id FROM employees WHERE id = ?';
  db.query(checkEmployee, [employee_id], (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ message: '❌ Error checking employee' });
    }
    
    if (results.length === 0) {
      return res.status(404).json({ message: '❌ Employee not found' });
    }

    const effectiveDate = new Date(year, getMonthNumber(month), 1);
    const nextMonth = new Date(effectiveDate);
    nextMonth.setMonth(nextMonth.getMonth() + 1);

    const sql = `
      SELECT 
        e.name as employee_name,
        SUM(CASE WHEN type = 'base' THEN amount ELSE 0 END) as basic_salary,
        SUM(CASE WHEN type = 'bonus' THEN amount ELSE 0 END) as bonuses,
        ABS(SUM(CASE WHEN type = 'allowance' THEN amount ELSE 0 END)) as deductions,
        SUM(amount) as net_salary,
        ? as month,
        ? as year,
        NOW() as created_at
      FROM salaries s
      JOIN employees e ON s.employee_id = e.id
      WHERE s.employee_id = ? 
      AND s.effective_date >= ? 
      AND s.effective_date < ?
      GROUP BY e.name
    `;

    db.query(
      sql, 
      [month, year, employee_id, effectiveDate, nextMonth],
      (err, results) => {
        if (err) {
          console.error(err);
          return res.status(500).json({ message: '❌ Error fetching salary data' });
        }
        res.json(results);
      }
    );
  });
});


// Serve static files from the public directory
app.use(express.static(path.join(__dirname, '..', 'public')));

// HTML page routes
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});
app.get('/add-employee', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'add_employee.html'));
});
app.get('/login', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'login.html'));
});
app.get('/signup', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'signup.html'));
});
app.get('/calculate-salary', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'calculate_salary.html'));
});

// MySQL connection
const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '',
  database: 'salary_management'
});

db.connect(err => {
  if (err) throw err;
  console.log('✅ Connected to MySQL');
});

// Signup route
app.post('/api/signup', async (req, res) => {
  const { username, password, email, role } = req.body;
  const hashedPassword = await bcrypt.hash(password, 10);

  const sql = 'INSERT INTO users (username, password, email, role) VALUES (?, ?, ?, ?)';
  db.query(sql, [username, hashedPassword, email, role], err => {
    if (err) {
      console.error(err);
      return res.status(500).json({ message: '❌ Signup failed' });
    }
    res.json({ message: '✅ Signup successful' });
  });
});

// Login route
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;

  db.query('SELECT * FROM users WHERE username = ?', [username], async (err, results) => {
    if (err || results.length === 0) {
      return res.status(401).json({ message: '❌ Invalid username or password' });
    }

    const user = results[0];
    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(401).json({ message: '❌ Invalid username or password' });
    }

    const token = jwt.sign({ id: user.id, username: user.username }, secretKey, { expiresIn: '1h' });
    res.json({ message: '✅ Login successful', token });
  });
});

// Token middleware
function verifyToken(req, res, next) {
  const token = req.headers['authorization'];
  if (!token) return res.status(403).send('❌ No token provided');

  jwt.verify(token, secretKey, (err, decoded) => {
    if (err) return res.status(403).send('❌ Invalid token');
    req.userId = decoded.id;
    next();
  });
}

// Add employee
app.post('/api/employees', verifyToken, (req, res) => {
  const { name, email, phone, department, joining_date } = req.body;
  const sql = 'INSERT INTO employees (name, email, phone, department, joining_date, user_id) VALUES (?, ?, ?, ?, ?, ?)';
  db.query(sql, [name, email, phone, department, joining_date, req.userId], err => {
    if (err) {
      console.error(err);
      return res.status(500).send('❌ Failed to add employee');
    }
    res.send('✅ Employee added successfully');
  });
});

// Route to calculate salary for an employee
app.post('/api/calculate-salary', verifyToken, async (req, res) => {
  try {
    const { employee_id, basic, hra, bonus, deduction, month, year } = req.body;
    
    // Calculate total salary
    const total = Number(basic) + Number(hra) + Number(bonus) - Number(deduction);

    // Insert salary record
    const [result] = await db.promise().execute(
      `INSERT INTO salaries (employee_id, basic, hra, bonus, deduction, month, year, total) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [employee_id, basic, hra, bonus, deduction, month, year, total]
    );

    res.json({ 
      message: 'Salary calculated successfully',
      salary_id: result.insertId,
      total: total
    });
  } catch (error) {
    console.error('Error calculating salary:', error);
    res.status(500).json({ error: error.message });
  }
});

// View salary details for an employee
app.get('/api/view-salary-details/:employeeId', verifyToken, async (req, res) => {
  try {
    const { employeeId } = req.params;
    const { month, year } = req.query;

    const [rows] = await db.promise().execute(
      `SELECT e.name as employee_name, s.* 
       FROM salaries s 
       JOIN employees e ON s.employee_id = e.id 
       WHERE s.employee_id = ? AND s.month = ? AND s.year = ?`,
      [employeeId, month, year]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Salary record not found' });
    }

    const salaryData = rows[0];
    res.json({
      employee_name: salaryData.employee_name,
      total_salary: salaryData.total,
      month: salaryData.month,
      year: salaryData.year,
      created_at: salaryData.created_at
    });
  } catch (error) {
    console.error('Error fetching salary details:', error);
    res.status(500).json({ error: error.message });
  }
});

// Helper function to convert month name to number
function getMonthNumber(monthName) {
  const months = {
    'January': 0, 'February': 1, 'March': 2, 'April': 3,
    'May': 4, 'June': 5, 'July': 6, 'August': 7,
    'September': 8, 'October': 9, 'November': 10, 'December': 11
  };
  return months[monthName] || 0;
}

  // View salary records for an employee (secured)
app.get('/api/salaries/:employeeId', verifyToken, (req, res) => {
    const employeeId = req.params.employeeId;
  
    const sql = `SELECT * FROM salaries WHERE employee_id = ? ORDER BY year DESC, month DESC`;
  
    db.query(sql, [employeeId], (err, results) => {
      if (err) {
        console.error(err);
        return res.status(500).send('❌ Error fetching salary records');
      }
  
      res.status(200).json(results);
    });
  });
  // Route to get all employees
app.get('/api/employees', (req, res) => {
    const sql = 'SELECT id, name FROM employees';  // Get employee ID and Name
  
    db.query(sql, (err, result) => {
      if (err) {
        console.error(err);
        return res.status(500).send('❌ Error fetching employees');
      }
      res.json(result);
    });
  });
  
  

app.listen(port, () => {
  console.log(`🚀 Server running at http://localhost:${port}`);
});

