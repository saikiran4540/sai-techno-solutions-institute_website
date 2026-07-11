import os
import json
import sqlite3
import hashlib
import uuid
from http.server import BaseHTTPRequestHandler, HTTPServer
from datetime import datetime

SESSIONS = {}

DEFAULT_COURSES = [
    { 'title': 'Python Full Stack', 'description': 'Master Python backend with Django, REST APIs, and modern frontend design using React.', 'duration': '24 Weeks', 'price': '$399', 'rating': '4.9 (1.2K)', 'badge': 'Best Seller' },
    { 'title': 'Java Full Stack', 'description': 'Master backend scalability with Java Spring Boot, Hibernate, microservices architectures, and Frontend Web technologies.', 'duration': '24 Weeks', 'price': '$399', 'rating': '4.8 (980)', 'badge': 'Industry Choice' },
    { 'title': 'Data Science', 'description': 'Master Python, Pandas, Machine Learning models, Deep Learning, SQL, and predictive data analysis tools.', 'duration': '26 Weeks', 'price': '$449', 'rating': '4.9 (1.4K)', 'badge': 'Trending' },
    { 'title': 'DevOps', 'description': 'Master cloud automation, CI/CD pipelines (Jenkins), containerization (Docker, Kubernetes), Git, and Terraform infrastructure as code.', 'duration': '16 Weeks', 'price': '$299', 'rating': '4.8 (850)', 'badge': 'High Salary' },
    { 'title': 'AWS Cloud', 'description': 'Master AWS EC2, S3, RDS, Lambda serverless, cloud migration, security IAM, and deployment best practices.', 'duration': '14 Weeks', 'price': '$249', 'rating': '4.7 (720)', 'badge': 'Hot Certification' },
    { 'title': 'Power BI', 'description': 'Master DAX, Power Query ETL, data modeling, storytelling, and building interactive executives dashboards.', 'duration': '12 Weeks', 'price': '$199', 'rating': '4.8 (640)', 'badge': 'Data Analytics' },
    { 'title': 'SQL', 'description': 'Master complex queries, indexing, joins, subqueries, store procedures, triggers, and performance tuning.', 'duration': '10 Weeks', 'price': '$149', 'rating': '4.9 (1.1K)', 'badge': 'Foundational' },
    { 'title': 'Python Programming', 'description': 'Master Python fundamentals, OOPs, data structures, algorithms, and script automation.', 'duration': '8 Weeks', 'price': '$99', 'rating': '4.8 (890)', 'badge': 'Beginner Friendly' }
]

def init_db():
    """Initializes the SQLite database schema for storing users, courses, enrollments, and messages."""
    conn = sqlite3.connect('users.db')
    cursor = conn.cursor()
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            fullname TEXT NOT NULL,
            email TEXT NOT NULL UNIQUE,
            phone TEXT NOT NULL,
            username TEXT NOT NULL UNIQUE,
            password_hash TEXT NOT NULL,
            salt TEXT NOT NULL,
            role TEXT NOT NULL DEFAULT 'student',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS courses (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            description TEXT NOT NULL,
            duration TEXT NOT NULL,
            price TEXT NOT NULL,
            rating TEXT NOT NULL,
            badge TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS enrollments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            course_id INTEGER NOT NULL,
            enrolled_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY(user_id) REFERENCES users(id),
            FOREIGN KEY(course_id) REFERENCES courses(id)
        )
    ''')
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT NOT NULL,
            phone TEXT NOT NULL,
            course TEXT NOT NULL,
            message TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    conn.commit()
    seed_default_courses(cursor)
    conn.commit()
    conn.close()
    print("[DB] SQLite database initialized successfully.")


def seed_default_courses(cursor):
    cursor.execute('SELECT COUNT(*) FROM courses')
    if cursor.fetchone()[0] == 0:
        for course in DEFAULT_COURSES:
            cursor.execute(
                'INSERT INTO courses (title, description, duration, price, rating, badge) VALUES (?, ?, ?, ?, ?, ?)',
                (course['title'], course['description'], course['duration'], course['price'], course['rating'], course['badge'])
            )


def parse_cookies(cookie_header):
    cookies = {}
    if not cookie_header:
        return cookies
    for part in cookie_header.split(';'):
        if '=' in part:
            name, value = part.strip().split('=', 1)
            cookies[name] = value
    return cookies


def get_session_user(headers):
    cookie_header = headers.get('Cookie')
    cookies = parse_cookies(cookie_header)
    session_id = cookies.get('session_id')
    return SESSIONS.get(session_id)

class FullStackServer(BaseHTTPRequestHandler):
    """Custom HTTP Request Handler serving static frontend files and authentication API endpoints."""
    
    def log_message(self, format, *args):
        # Custom logging format to prevent cluttering stdout
        print(f"[Server] {self.address_string()} - - [{self.log_date_time_string()}] {format % args}")

    def do_GET(self):
        path = self.path.split('?')[0]
        if path.startswith('/api/'):
            self.handle_api_get(path)
            return

        # Serve static files (HTML, CSS, JS, Images)
        if path == '/':
            path = '/index.html'
        file_path = path.lstrip('/')
        
        # Secure the path to prevent directory traversal
        base_dir = os.path.abspath(os.getcwd())
        target_path = os.path.abspath(os.path.join(base_dir, file_path))
        
        if not target_path.startswith(base_dir):
            self.send_response(403)
            self.end_headers()
            self.wfile.write(b"Forbidden")
            return
            
        if os.path.exists(target_path) and os.path.isfile(target_path):
            content_type = "text/plain"
            if file_path.endswith(".html"):
                content_type = "text/html"
            elif file_path.endswith(".css"):
                content_type = "text/css"
            elif file_path.endswith(".js"):
                content_type = "application/javascript"
            elif file_path.endswith(".jpg") or file_path.endswith(".jpeg"):
                content_type = "image/jpeg"
            elif file_path.endswith(".png"):
                content_type = "image/png"
            elif file_path.endswith(".svg"):
                content_type = "image/svg+xml"
                
            self.send_response(200)
            self.send_header("Content-Type", content_type)
            self.send_header("Content-Length", str(os.path.getsize(target_path)))
            self.end_headers()
            with open(target_path, "rb") as f:
                self.wfile.write(f.read())
        else:
            self.send_response(404)
            self.send_header("Content-Type", "text/plain")
            self.end_headers()
            self.wfile.write(b"File not found")

    def handle_api_get(self, path):
        if path == '/api/me':
            self.handle_me()
        elif path == '/api/users':
            self.handle_get_users()
        elif path == '/api/courses':
            self.handle_get_courses()
        elif path == '/api/messages':
            self.handle_get_messages()
        elif path == '/api/enrollments':
            self.handle_get_enrollments()
        else:
            self.send_json_response(404, {"success": False, "error": "Endpoint not found"})

    def handle_me(self):
        user = get_session_user(self.headers)
        if not user:
            self.send_json_response(401, {"success": False, "error": "Not authenticated"})
            return

        conn = sqlite3.connect('users.db')
        cursor = conn.cursor()
        cursor.execute(
            'SELECT c.title, c.description, c.duration, c.price, c.rating, c.badge '
            'FROM enrollments e JOIN courses c ON e.course_id = c.id WHERE e.user_id = ?',
            (user['id'],)
        )
        enrolled_courses = [
            { 'title': row[0], 'description': row[1], 'duration': row[2], 'price': row[3], 'rating': row[4], 'badge': row[5] }
            for row in cursor.fetchall()
        ]
        conn.close()
        user_data = user.copy()
        user_data['enrolledCourses'] = enrolled_courses
        self.send_json_response(200, {"success": True, "user": user_data})

    def handle_get_users(self):
        user = get_session_user(self.headers)
        if not user or user.get('role') != 'admin':
            self.send_json_response(401, {"success": False, "error": "Unauthorized"})
            return
        conn = sqlite3.connect('users.db')
        cursor = conn.cursor()
        cursor.execute('SELECT fullname, email, username, role FROM users')
        users = [ { 'fullname': row[0], 'email': row[1], 'username': row[2], 'role': row[3] } for row in cursor.fetchall() ]
        conn.close()
        self.send_json_response(200, {"success": True, "users": users})

    def handle_get_courses(self):
        conn = sqlite3.connect('users.db')
        cursor = conn.cursor()
        cursor.execute('SELECT title, description, duration, price, rating, badge FROM courses')
        courses = [ { 'title': row[0], 'description': row[1], 'duration': row[2], 'price': row[3], 'rating': row[4], 'badge': row[5] } for row in cursor.fetchall() ]
        conn.close()
        self.send_json_response(200, {"success": True, "courses": courses})

    def handle_get_messages(self):
        user = get_session_user(self.headers)
        if not user or user.get('role') != 'admin':
            self.send_json_response(401, {"success": False, "error": "Unauthorized"})
            return
        conn = sqlite3.connect('users.db')
        cursor = conn.cursor()
        cursor.execute('SELECT name, email, phone, course, message FROM messages ORDER BY created_at DESC')
        messages = [ { 'name': row[0], 'email': row[1], 'phone': row[2], 'course': row[3], 'message': row[4] } for row in cursor.fetchall() ]
        conn.close()
        self.send_json_response(200, {"success": True, "messages": messages})

    def handle_get_enrollments(self):
        user = get_session_user(self.headers)
        if not user or user.get('role') != 'admin':
            self.send_json_response(401, {"success": False, "error": "Unauthorized"})
            return
        conn = sqlite3.connect('users.db')
        cursor = conn.cursor()
        cursor.execute(
            'SELECT u.username, c.title, e.enrolled_at '
            'FROM enrollments e '
            'JOIN users u ON e.user_id = u.id '
            'JOIN courses c ON e.course_id = c.id '
            'ORDER BY e.enrolled_at DESC'
        )
        enrollments = [ { 'username': row[0], 'course': row[1], 'enrolledAt': row[2] } for row in cursor.fetchall() ]
        conn.close()
        self.send_json_response(200, {"success": True, "enrollments": enrollments})

    def do_POST(self):
        # API Routes routing
        if self.path == '/api/register':
            self.handle_register()
        elif self.path == '/api/login':
            self.handle_login()
        elif self.path == '/api/contact':
            self.handle_contact()
        elif self.path == '/api/courses':
            self.handle_create_course()
        elif self.path == '/api/enroll':
            self.handle_enroll()
        else:
            self.send_json_response(404, {"success": False, "error": "Endpoint not found"})

    def handle_register(self):
        """Processes user registration requests, performs security checks, hashes password, and saves user details."""
        content_length = int(self.headers.get('Content-Length', 0))
        post_data = self.rfile.read(content_length)
        
        try:
            data = json.loads(post_data.decode('utf-8'))
            fullname = data.get('fullname')
            email = data.get('email')
            phone = data.get('phone')
            username = data.get('username')
            password = data.get('password')
            
            if not all([fullname, email, phone, username, password]):
                self.send_json_response(400, {"success": False, "error": "All fields are required."})
                return
                
            conn = sqlite3.connect('users.db')
            cursor = conn.cursor()
            
            # Check if username or email already exists
            cursor.execute("SELECT id FROM users WHERE username = ? OR email = ?", (username, email))
            if cursor.fetchone():
                self.send_json_response(400, {"success": False, "error": "Username or email already exists."})
                conn.close()
                return
                
            # Hashing passwords securely using PBKDF2 with a salt
            salt = os.urandom(16).hex()
            password_hash = hashlib.pbkdf2_hmac(
                'sha256', 
                password.encode('utf-8'), 
                bytes.fromhex(salt), 
                100000
            ).hex()
            
            # Determine admin role if email is admin@saitech.com
            role = 'admin' if email.lower() == 'admin@saitech.com' else 'student'

            # Save new user to Users table
            cursor.execute(
                "INSERT INTO users (fullname, email, phone, username, password_hash, salt, role) VALUES (?, ?, ?, ?, ?, ?, ?)",
                (fullname, email, phone, username, password_hash, salt, role)
            )
            conn.commit()
            conn.close()
            
            self.send_json_response(200, {"success": True})
            
        except Exception as e:
            self.send_json_response(500, {"success": False, "error": f"Database insertion failed: {str(e)}"})

    def handle_login(self):
        """Processes login requests, fetches salted credentials, hashes input, and validates password matches."""
        content_length = int(self.headers.get('Content-Length', 0))
        post_data = self.rfile.read(content_length)
        
        try:
            data = json.loads(post_data.decode('utf-8'))
            username_or_email = data.get('usernameOrEmail')
            password = data.get('password')
            
            if not username_or_email or not password:
                self.send_json_response(400, {"success": False, "error": "All fields are required."})
                return
                
            conn = sqlite3.connect('users.db')
            cursor = conn.cursor()
            
            # Find matching user by email or username
            cursor.execute(
                "SELECT id, fullname, username, password_hash, salt, role FROM users WHERE username = ? OR email = ?",
                (username_or_email, username_or_email)
            )
            row = cursor.fetchone()
            conn.close()
            
            if not row:
                self.send_json_response(401, {"success": False, "error": "Invalid username/email or password."})
                return
                
            user_id, fullname, username, stored_hash, salt, role = row
            
            # Compute hash of the login password using stored salt
            computed_hash = hashlib.pbkdf2_hmac(
                'sha256', 
                password.encode('utf-8'), 
                bytes.fromhex(salt), 
                100000
            ).hex()
            
            # Authenticate
            if computed_hash == stored_hash:
                session_id = str(uuid.uuid4())
                SESSIONS[session_id] = {
                    'id': user_id,
                    'fullname': fullname,
                    'username': username,
                    'role': role,
                }
                self.send_response(200)
                self.send_header('Content-Type', 'application/json')
                self.send_header('Set-Cookie', f'session_id={session_id}; Path=/; HttpOnly')
                response_bytes = json.dumps({
                    "success": True, 
                    "user": {
                        "username": username,
                        "fullname": fullname,
                        "role": role
                    }
                }).encode('utf-8')
                self.send_header('Content-Length', str(len(response_bytes)))
                self.end_headers()
                self.wfile.write(response_bytes)
            else:
                self.send_json_response(401, {"success": False, "error": "Invalid username/email or password."})
                
        except Exception as e:
            self.send_json_response(500, {"success": False, "error": f"Authentication failed: {str(e)}"})

    def handle_contact(self):
        content_length = int(self.headers.get('Content-Length', 0))
        post_data = self.rfile.read(content_length)
        
        try:
            data = json.loads(post_data.decode('utf-8'))
            name = data.get('name')
            email = data.get('email')
            phone = data.get('phone')
            course = data.get('course')
            message = data.get('message')

            if not all([name, email, phone, course, message]):
                self.send_json_response(400, {"success": False, "error": "All fields are required."})
                return

            conn = sqlite3.connect('users.db')
            cursor = conn.cursor()
            cursor.execute(
                "INSERT INTO messages (name, email, phone, course, message) VALUES (?, ?, ?, ?, ?)",
                (name, email, phone, course, message)
            )
            conn.commit()
            conn.close()

            self.send_json_response(200, {"success": True})
        except Exception as e:
            self.send_json_response(500, {"success": False, "error": f"Message save failed: {str(e)}"})

    def handle_create_course(self):
        user = get_session_user(self.headers)
        if not user or user.get('role') != 'admin':
            self.send_json_response(401, {"success": False, "error": "Unauthorized"})
            return

        content_length = int(self.headers.get('Content-Length', 0))
        post_data = self.rfile.read(content_length)
        try:
            data = json.loads(post_data.decode('utf-8'))
            title = data.get('title')
            description = data.get('description')
            duration = data.get('duration')
            price = data.get('price')
            rating = data.get('rating') or '4.8'
            badge = data.get('badge') or 'New'

            if not all([title, description, duration, price]):
                self.send_json_response(400, {"success": False, "error": "All course fields are required."})
                return

            conn = sqlite3.connect('users.db')
            cursor = conn.cursor()
            cursor.execute(
                "INSERT INTO courses (title, description, duration, price, rating, badge) VALUES (?, ?, ?, ?, ?, ?)",
                (title, description, duration, price, rating, badge)
            )
            conn.commit()
            conn.close()

            self.send_json_response(200, {"success": True})
        except Exception as e:
            self.send_json_response(500, {"success": False, "error": f"Course creation failed: {str(e)}"})

    def handle_enroll(self):
        user = get_session_user(self.headers)
        if not user:
            self.send_json_response(401, {"success": False, "error": "Authentication required."})
            return

        content_length = int(self.headers.get('Content-Length', 0))
        post_data = self.rfile.read(content_length)
        try:
            data = json.loads(post_data.decode('utf-8'))
            course_title = data.get('courseTitle')
            if not course_title:
                self.send_json_response(400, {"success": False, "error": "Course title is required."})
                return

            conn = sqlite3.connect('users.db')
            cursor = conn.cursor()
            cursor.execute('SELECT id FROM courses WHERE title = ?', (course_title,))
            course_row = cursor.fetchone()
            if not course_row:
                conn.close()
                self.send_json_response(404, {"success": False, "error": "Course not found."})
                return

            course_id = course_row[0]
            cursor.execute('SELECT id FROM enrollments WHERE user_id = ? AND course_id = ?', (user['id'], course_id))
            if cursor.fetchone():
                conn.close()
                self.send_json_response(200, {"success": True, "message": "Already enrolled."})
                return

            cursor.execute(
                'INSERT INTO enrollments (user_id, course_id) VALUES (?, ?)',
                (user['id'], course_id)
            )
            conn.commit()
            conn.close()

            self.send_json_response(200, {"success": True})
        except Exception as e:
            self.send_json_response(500, {"success": False, "error": f"Enrollment failed: {str(e)}"})

    def send_json_response(self, status, data):
        """Helper to send JSON response with correct headers."""
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        response_bytes = json.dumps(data).encode('utf-8')
        self.send_header('Content-Length', str(len(response_bytes)))
        self.end_headers()
        self.wfile.write(response_bytes)

def run(port=3000):
    init_db()
    server_address = ('', port)
    httpd = HTTPServer(server_address, FullStackServer)
    print(f"[Server] Full-stack backend running on port {port}...")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\n[Server] Shutting down.")
        httpd.server_close()

if __name__ == '__main__':
    run()
