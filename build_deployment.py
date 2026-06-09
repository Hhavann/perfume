import os
import shutil
import subprocess
import sys

def build_deployment():
    print("=== Essencia Production Builder & Bundler ===")
    
    # Paths
    root_dir = os.path.dirname(os.path.abspath(__file__))
    frontend_dir = os.path.join(root_dir, "frontend")
    backend_dir = os.path.join(root_dir, "php-backend")
    dist_dir = os.path.join(frontend_dir, "dist")
    deployment_dir = os.path.join(root_dir, "deployment")
    
    # 1. Clean previous deployment
    if os.path.exists(deployment_dir):
        print("Cleaning old deployment folder...")
        shutil.rmtree(deployment_dir)
    os.makedirs(deployment_dir)
    
    # 2. Build frontend
    print("Compiling frontend assets (npm run build)...")
    try:
        # Use shell=True for windows command execution
        result = subprocess.run("npm run build", shell=True, cwd=frontend_dir, check=True)
        if result.returncode != 0:
            raise Exception("Build command failed")
    except Exception as e:
        print(f"Error compiling React frontend: {e}")
        print("Please ensure node/npm is installed and accessible.")
        sys.exit(1)
        
    if not os.path.exists(dist_dir):
        print(f"Error: React build directory {dist_dir} not found after build.")
        sys.exit(1)
        
    # 3. Copy frontend build to deployment root
    print("Copying compiled frontend to deployment root...")
    for item in os.listdir(dist_dir):
        s = os.path.join(dist_dir, item)
        d = os.path.join(deployment_dir, item)
        if os.path.isdir(s):
            shutil.copytree(s, d)
        else:
            shutil.copy2(s, d)
            
    # 4. Copy backend scripts to api/ subdirectory
    print("Copying PHP backend to deployment api/ folder...")
    api_dir = os.path.join(deployment_dir, "api")
    os.makedirs(api_dir)
    for item in os.listdir(backend_dir):
        if item.endswith(".sql") or item.startswith(".") or item == "README.md":
            continue # Skip SQL schemas, gitkeeps, and markdowns in production
        s = os.path.join(backend_dir, item)
        d = os.path.join(api_dir, item)
        if os.path.isdir(s):
            shutil.copytree(s, d)
        else:
            shutil.copy2(s, d)
            
    # 5. Create .htaccess for Apache routing
    print("Generating Apache .htaccess file for routing rewrite rules...")
    htaccess_path = os.path.join(deployment_dir, ".htaccess")
    htaccess_content = """<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /
  
  # Avoid rewriting existing files, directories, or the backend /api/ folder
  RewriteCond %{REQUEST_FILENAME} -f [OR]
  RewriteCond %{REQUEST_FILENAME} -d [OR]
  RewriteCond %{REQUEST_URI} ^/api/
  RewriteRule ^ - [L]
  
  # Route all other requests to index.html for React Router
  RewriteRule ^ index.html [L]
</IfModule>
"""
    with open(htaccess_path, "w", encoding="utf-8") as f:
        f.write(htaccess_content)
        
    print("\n==============================================")
    print("[OK] BUILD & BUNDLING COMPLETED SUCCESSFUL!")
    print(f"Deployment folder ready: {deployment_dir}")
    print("==============================================")
    print("Deployment instructions:")
    print("1. Upload all contents of the 'deployment' folder directly to your web server (e.g. public_html).")
    print("2. Ensure your web host supports PHP and Apache rewrite rules (.htaccess).")
    print("3. Edit api/config.php on your server with your production MySQL database credentials.")
    print("==============================================")

if __name__ == "__main__":
    build_deployment()
