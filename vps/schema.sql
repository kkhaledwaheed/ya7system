-- MySQL Database Schema for Mr. Mohamed Hamed Educational Academy
-- Create database if not exists
CREATE DATABASE IF NOT EXISTS mimi_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE mimi_db;

-- 1. Users Table
CREATE TABLE IF NOT EXISTS users (
    username VARCHAR(50) PRIMARY KEY,
    passwordHash VARCHAR(255) NOT NULL,
    name VARCHAR(100) NOT NULL,
    role ENUM('admin', 'assistant') NOT NULL,
    isSuperAdmin TINYINT(1) NOT NULL DEFAULT 0,
    teacherUsername VARCHAR(50) NULL,
    profileImage TEXT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    validityType VARCHAR(20) NOT NULL DEFAULT 'LIFETIME',
    validityDurationLabel VARCHAR(100) NULL,
    validityExpiresAt DATETIME NULL,
    linkedCenter VARCHAR(150) NULL,
    createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (teacherUsername) REFERENCES users(username) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Academic Years Table
CREATE TABLE IF NOT EXISTS years (
    year VARCHAR(10) PRIMARY KEY
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Groups Table
CREATE TABLE IF NOT EXISTS `groups` (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    time VARCHAR(50) NOT NULL,
    grade INT NOT NULL,
    year VARCHAR(10) NOT NULL,
    days VARCHAR(50) NOT NULL DEFAULT '',
    teacherUsername VARCHAR(50) NULL,
    FOREIGN KEY (year) REFERENCES years(year) ON UPDATE CASCADE,
    FOREIGN KEY (teacherUsername) REFERENCES users(username) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Students Table
CREATE TABLE IF NOT EXISTS students (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    phone VARCHAR(20),
    guardianPhone VARCHAR(20),
    grade INT NOT NULL, -- 1, 2, or 3
    year VARCHAR(10) NOT NULL,
    isSuspended TINYINT(1) DEFAULT 0,
    subscriptionFee INT DEFAULT 150,
    groupId INT NULL,
    teacherUsername VARCHAR(50) NULL,
    FOREIGN KEY (year) REFERENCES years(year) ON UPDATE CASCADE,
    FOREIGN KEY (groupId) REFERENCES `groups`(id) ON DELETE SET NULL ON UPDATE CASCADE,
    FOREIGN KEY (teacherUsername) REFERENCES users(username) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Attendance Table
CREATE TABLE IF NOT EXISTS attendance (
    id INT AUTO_INCREMENT PRIMARY KEY,
    studentId VARCHAR(50) NOT NULL,
    date VARCHAR(100) NOT NULL,
    status ENUM('present', 'absent', 'excused') NOT NULL,
    notes TEXT,
    term ENUM('1', '2') NOT NULL,
    UNIQUE KEY unique_student_date (studentId, date),
    FOREIGN KEY (studentId) REFERENCES students(id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Payments Table (Monthly Subscriptions)
CREATE TABLE IF NOT EXISTS payments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    studentId VARCHAR(50) NOT NULL,
    month VARCHAR(50) NOT NULL,
    status ENUM('paid', 'unpaid') NOT NULL,
    amount INT NOT NULL,
    paymentDate DATETIME NULL,
    recordedBy VARCHAR(50) NULL,
    confirmed TINYINT(1) DEFAULT 0,
    term ENUM('1', '2') NOT NULL,
    UNIQUE KEY unique_student_month_term (studentId, month, term),
    FOREIGN KEY (studentId) REFERENCES students(id) ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY (recordedBy) REFERENCES users(username) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Materials Table (Curriculum Booklets/Books)
CREATE TABLE IF NOT EXISTS materials (
    id VARCHAR(50) PRIMARY KEY, -- Custom ID generated from client (e.g. mat-123456)
    studentId VARCHAR(50) NOT NULL,
    name VARCHAR(150) NOT NULL,
    status ENUM('paid', 'unpaid') NOT NULL,
    price INT NOT NULL,
    paymentDate DATETIME NULL,
    recordedBy VARCHAR(50) NULL,
    confirmed TINYINT(1) DEFAULT 0,
    term ENUM('1', '2') NOT NULL,
    FOREIGN KEY (studentId) REFERENCES students(id) ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY (recordedBy) REFERENCES users(username) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Exams Table (Exam Definitions)
CREATE TABLE IF NOT EXISTS exams (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    grade INT NOT NULL,
    groupId INT NULL,
    maxScore INT NOT NULL,
    date DATE NOT NULL,
    year VARCHAR(10) NOT NULL,
    term ENUM('1', '2') NOT NULL,
    teacherUsername VARCHAR(50) NULL,
    FOREIGN KEY (year) REFERENCES years(year) ON UPDATE CASCADE,
    FOREIGN KEY (groupId) REFERENCES `groups`(id) ON DELETE SET NULL ON UPDATE CASCADE,
    FOREIGN KEY (teacherUsername) REFERENCES users(username) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Homework Table (Teacher sharing attachments or question sets)
CREATE TABLE IF NOT EXISTS homeworks (
    id VARCHAR(50) PRIMARY KEY,
    title VARCHAR(150) NOT NULL,
    description TEXT NULL,
    grade INT NOT NULL,
    year VARCHAR(10) NOT NULL,
    term ENUM('1', '2') NOT NULL DEFAULT '1',
    groupId INT NULL,
    mode ENUM('attachment', 'question') NOT NULL DEFAULT 'attachment',
    fileMode ENUM('image', 'pdf') NULL,
    fileUrl TEXT NULL,
    questions JSON NULL,
    teacherUsername VARCHAR(50) NULL,
    createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (year) REFERENCES years(year) ON UPDATE CASCADE,
    FOREIGN KEY (groupId) REFERENCES `groups`(id) ON DELETE SET NULL ON UPDATE CASCADE,
    FOREIGN KEY (teacherUsername) REFERENCES users(username) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. Sanatar Table (Teacher-scoped center and payment records)
CREATE TABLE IF NOT EXISTS sanatars (
    id VARCHAR(50) PRIMARY KEY,
    centerName VARCHAR(150) NOT NULL,
    groupId INT NULL,
    amount INT NOT NULL DEFAULT 0,
    date DATE NOT NULL,
    teacherUsername VARCHAR(50) NULL,
    createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (groupId) REFERENCES `groups`(id) ON DELETE SET NULL ON UPDATE CASCADE,
    FOREIGN KEY (teacherUsername) REFERENCES users(username) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. Homework Submissions Table (Student activity and review for each teacher homework)
CREATE TABLE IF NOT EXISTS homework_submissions (
    id VARCHAR(50) PRIMARY KEY,
    homeworkId VARCHAR(50) NOT NULL,
    studentId VARCHAR(50) NOT NULL,
    studentName VARCHAR(100) NOT NULL,
    answerText TEXT NULL,
    fileUrl TEXT NULL,
    answers JSON NULL,
    score INT NULL,
    status ENUM('pending','correct','wrong','reviewed') NOT NULL DEFAULT 'pending',
    questionCount INT NOT NULL DEFAULT 0,
    teacherUsername VARCHAR(50) NULL,
    createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_homework_student (homeworkId, studentId),
    FOREIGN KEY (homeworkId) REFERENCES homeworks(id) ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY (studentId) REFERENCES students(id) ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY (teacherUsername) REFERENCES users(username) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. Exam Scores Table (Student Marks)
CREATE TABLE IF NOT EXISTS exam_scores (
    id INT AUTO_INCREMENT PRIMARY KEY,
    studentId VARCHAR(50) NOT NULL,
    examId VARCHAR(50) NOT NULL,
    score INT NOT NULL,
    UNIQUE KEY unique_student_exam (studentId, examId),
    FOREIGN KEY (studentId) REFERENCES students(id) ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY (examId) REFERENCES exams(id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. Financial Logs Table (Transactions awaiting validation)
CREATE TABLE IF NOT EXISTS financial_logs (
    id VARCHAR(50) PRIMARY KEY,
    studentId VARCHAR(50) NULL,
    studentName VARCHAR(100) NOT NULL,
    type ENUM('subscription', 'material') NOT NULL,
    itemName VARCHAR(100) NOT NULL,
    amount INT NOT NULL,
    recordedBy VARCHAR(50) NOT NULL,
    recordedAt DATETIME NOT NULL,
    status ENUM('pending', 'received') NOT NULL,
    receivedAt DATETIME NULL,
    FOREIGN KEY (studentId) REFERENCES students(id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Safe, idempotent schema migration block for existing DBs that may miss the
-- group days or group relationship columns introduced during VPS API work.
DROP PROCEDURE IF EXISTS ensure_schema;
DELIMITER $$
CREATE PROCEDURE ensure_schema()
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'groups'
          AND COLUMN_NAME = 'days'
    ) THEN
        ALTER TABLE `groups` ADD COLUMN days VARCHAR(50) NOT NULL DEFAULT '';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'students'
          AND COLUMN_NAME = 'groupId'
    ) THEN
        ALTER TABLE students ADD COLUMN groupId INT NULL;
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'exams'
          AND COLUMN_NAME = 'groupId'
    ) THEN
        ALTER TABLE exams ADD COLUMN groupId INT NULL;
    END IF;

    -- Remove stale group references from old records before adding a foreign key.
    UPDATE students s
    LEFT JOIN `groups` g ON g.id = s.groupId
    SET s.groupId = NULL
    WHERE s.groupId IS NOT NULL AND g.id IS NULL;

    UPDATE exams e
    LEFT JOIN `groups` g ON g.id = e.groupId
    SET e.groupId = NULL
    WHERE e.groupId IS NOT NULL AND g.id IS NULL;

    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.KEY_COLUMN_USAGE
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'students'
          AND COLUMN_NAME = 'groupId'
          AND REFERENCED_TABLE_NAME = 'groups'
    ) THEN
        ALTER TABLE students
            ADD CONSTRAINT fk_students_groupId
            FOREIGN KEY (groupId) REFERENCES `groups`(id)
            ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.KEY_COLUMN_USAGE
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'exams'
          AND COLUMN_NAME = 'groupId'
          AND REFERENCED_TABLE_NAME = 'groups'
    ) THEN
        ALTER TABLE exams
            ADD CONSTRAINT fk_exams_groupId
            FOREIGN KEY (groupId) REFERENCES `groups`(id)
            ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END$$
DELIMITER ;

CALL ensure_schema();
DROP PROCEDURE IF EXISTS ensure_schema;

-- ==========================================
-- Initial Data Seeding
-- ==========================================

-- Seed Initial Users (Plain text hashes for simplicity, as in mock setup)
INSERT INTO users (username, passwordHash, name, role) VALUES 
('mohamed_hamed', 'mohamed123', 'مستر محمد حامد', 'admin'),
('محمد حامد', 'mohamed123', 'مستر محمد حامد', 'admin'),
('mimi', 'mimi123', 'مستر محمد حامد', 'admin'),
('assistant', 'assistant123', 'أ. أحمد (المساعد)', 'assistant')
ON DUPLICATE KEY UPDATE name=VALUES(name);

-- Seed Initial Years
INSERT INTO years (year) VALUES 
('2026'), 
('2027')
ON DUPLICATE KEY UPDATE year=VALUES(year);
