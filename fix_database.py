#!/usr/bin/env python3
"""
Fix database schema by adding missing is_verified column
"""
import sqlite3

def fix_users_table():
    """Add is_verified column to users table if it doesn't exist"""
    conn = sqlite3.connect('users.db')
    cursor = conn.cursor()
    
    # Check current table structure
    cursor.execute('PRAGMA table_info(users)')
    columns = cursor.fetchall()
    print("Current users table structure:")
    for col in columns:
        print(f"  {col}")
    
    # Check if is_verified column exists
    column_names = [col[1] for col in columns]
    
    if 'is_verified' not in column_names:
        print("\n❌ Missing 'is_verified' column - adding it now...")
        try:
            cursor.execute('ALTER TABLE users ADD COLUMN is_verified INTEGER DEFAULT 0')
            conn.commit()
            print("✅ Successfully added 'is_verified' column")
        except Exception as e:
            print(f"❌ Error adding column: {e}")
    else:
        print("\n✅ 'is_verified' column already exists")
    
    # Check updated table structure
    cursor.execute('PRAGMA table_info(users)')
    columns = cursor.fetchall()
    print("\nUpdated users table structure:")
    for col in columns:
        print(f"  {col}")
    
    # Check if there are any existing users
    cursor.execute('SELECT COUNT(*) FROM users')
    user_count = cursor.fetchone()[0]
    print(f"\nTotal users in database: {user_count}")
    
    if user_count > 0:
        cursor.execute('SELECT id, email, is_verified FROM users')
        users = cursor.fetchall()
        print("\nExisting users:")
        for user in users:
            print(f"  ID: {user[0]}, Email: {user[1]}, Verified: {user[2]}")
    
    conn.close()

def fix_email_verifications_table():
    """Ensure email_verifications table exists with correct structure"""
    conn = sqlite3.connect('users.db')
    cursor = conn.cursor()
    
    # Check if email_verifications table exists
    cursor.execute('''
        SELECT name FROM sqlite_master 
        WHERE type='table' AND name='email_verifications'
    ''')
    
    if not cursor.fetchone():
        print("\n❌ Missing 'email_verifications' table - creating it now...")
        cursor.execute('''
            CREATE TABLE email_verifications (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                email TEXT NOT NULL,
                otp_code TEXT NOT NULL,
                expires_at DATETIME NOT NULL,
                is_used INTEGER DEFAULT 0,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        ''')
        conn.commit()
        print("✅ Successfully created 'email_verifications' table")
    else:
        print("\n✅ 'email_verifications' table already exists")
    
    # Check table structure
    cursor.execute('PRAGMA table_info(email_verifications)')
    columns = cursor.fetchall()
    print("\nemail_verifications table structure:")
    for col in columns:
        print(f"  {col}")
    
    conn.close()

if __name__ == "__main__":
    print("🔧 Fixing database schema...\n")
    fix_users_table()
    fix_email_verifications_table()
    print("\n✅ Database schema fix completed!")
