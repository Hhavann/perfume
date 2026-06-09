Essencia PHP/MySQL setup

1. Create/import the database:
   mysql -u root -p < api/schema.sql

2. Update database credentials in api/config.php if your MySQL user is not root with a blank password.

3. Serve the project from a PHP-capable web server so /api/*.php is reachable by the React app.
   With PHP installed, one simple local command from the project folder is:
   php -S localhost:8000

4. For Vite development with a separate PHP server, set the API base before running Vite:
   VITE_API_BASE=http://localhost:8000/api

Seeded admin login:
email: admin@essencia.in
password: admin123

