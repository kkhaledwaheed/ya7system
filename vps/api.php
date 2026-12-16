<?php
// Mr. Mohamed Hamed Academy API Endpoint Controller
// Configured to accept connections from any domain (CORS Allowed)

header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With, X-Admin-Secret, X-Bridge-Token");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

require_once 'db_connect.php';

// Auto-migration: check if 'subscriptionFee' column exists in 'students' table
try {
    $checkCol = $pdo->query("SHOW COLUMNS FROM students LIKE 'subscriptionFee'");
    if ($checkCol->rowCount() === 0) {
        $pdo->exec("ALTER TABLE students ADD COLUMN subscriptionFee INT DEFAULT 150");
    }
} catch (Exception $e) {
    // Ignore migration errors to avoid breaking API
}

// Auto-migration: create groups table and modify schema for groups & attendance date type
try {
    $pdo->exec("CREATE TABLE IF NOT EXISTS `groups` (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        time VARCHAR(50) NOT NULL,
        grade INT NOT NULL,
        year VARCHAR(10) NOT NULL,
        days VARCHAR(50) NOT NULL DEFAULT ''
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;");

    $pdo->exec("CREATE TABLE IF NOT EXISTS homeworks (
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
        FOREIGN KEY (groupId) REFERENCES `groups`(id) ON DELETE SET NULL ON UPDATE CASCADE,
        FOREIGN KEY (teacherUsername) REFERENCES users(username) ON DELETE SET NULL ON UPDATE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;");

    $pdo->exec("CREATE TABLE IF NOT EXISTS sanatars (
        id VARCHAR(50) PRIMARY KEY,
        centerName VARCHAR(150) NOT NULL,
        groupId INT NULL,
        amount INT NOT NULL DEFAULT 0,
        date DATE NOT NULL,
        teacherUsername VARCHAR(50) NULL,
        createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (groupId) REFERENCES `groups`(id) ON DELETE SET NULL ON UPDATE CASCADE,
        FOREIGN KEY (teacherUsername) REFERENCES users(username) ON DELETE SET NULL ON UPDATE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;");

    $pdo->exec("CREATE TABLE IF NOT EXISTS centers (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(150) NOT NULL,
        teacherUsername VARCHAR(50) NULL,
        createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (teacherUsername) REFERENCES users(username) ON DELETE SET NULL ON UPDATE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;");

    $pdo->exec("CREATE TABLE IF NOT EXISTS homework_submissions (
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
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;");

    $checkGroupDaysCol = $pdo->query("SHOW COLUMNS FROM `groups` LIKE 'days'");
    if ($checkGroupDaysCol->rowCount() === 0) {
        $pdo->exec("ALTER TABLE `groups` ADD COLUMN days VARCHAR(50) NOT NULL DEFAULT ''");
    }

    $checkLinkedCenterCol = $pdo->query("SHOW COLUMNS FROM centers LIKE 'linkedCenter'");
    if ($checkLinkedCenterCol->rowCount() === 0) {
        $pdo->exec("ALTER TABLE centers ADD COLUMN linkedCenter VARCHAR(150) NULL");
    }

    $checkSanatarTimeCol = $pdo->query("SHOW COLUMNS FROM sanatars LIKE 'time'");
    if ($checkSanatarTimeCol->rowCount() === 0) {
        $pdo->exec("ALTER TABLE sanatars ADD COLUMN time VARCHAR(50) NULL");
    }

    $checkSanatarNoteCol = $pdo->query("SHOW COLUMNS FROM sanatars LIKE 'note'");
    if ($checkSanatarNoteCol->rowCount() === 0) {
        $pdo->exec("ALTER TABLE sanatars ADD COLUMN note VARCHAR(255) NULL");
    }

    $checkUserTeacherCol = $pdo->query("SHOW COLUMNS FROM users LIKE 'teacherUsername'");
    if ($checkUserTeacherCol->rowCount() === 0) {
        $pdo->exec("ALTER TABLE users ADD COLUMN teacherUsername VARCHAR(50) NULL");
    }

    $checkUserProfileImageCol = $pdo->query("SHOW COLUMNS FROM users LIKE 'profileImage'");
    if ($checkUserProfileImageCol->rowCount() === 0) {
        $pdo->exec("ALTER TABLE users ADD COLUMN profileImage TEXT NULL");
    }

    $checkUserStatusCol = $pdo->query("SHOW COLUMNS FROM users LIKE 'status'");
    if ($checkUserStatusCol->rowCount() === 0) {
        $pdo->exec("ALTER TABLE users ADD COLUMN status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE'");
    }

    $checkUserValidityTypeCol = $pdo->query("SHOW COLUMNS FROM users LIKE 'validityType'");
    if ($checkUserValidityTypeCol->rowCount() === 0) {
        $pdo->exec("ALTER TABLE users ADD COLUMN validityType VARCHAR(20) NOT NULL DEFAULT 'LIFETIME'");
    }

    $checkUserValidityLabelCol = $pdo->query("SHOW COLUMNS FROM users LIKE 'validityDurationLabel'");
    if ($checkUserValidityLabelCol->rowCount() === 0) {
        $pdo->exec("ALTER TABLE users ADD COLUMN validityDurationLabel VARCHAR(100) NULL");
    }

    $checkUserValidityExpCol = $pdo->query("SHOW COLUMNS FROM users LIKE 'validityExpiresAt'");
    if ($checkUserValidityExpCol->rowCount() === 0) {
        $pdo->exec("ALTER TABLE users ADD COLUMN validityExpiresAt DATETIME NULL");
    }

    $checkUserLinkedCenterCol = $pdo->query("SHOW COLUMNS FROM users LIKE 'linkedCenter'");
    if ($checkUserLinkedCenterCol->rowCount() === 0) {
        $pdo->exec("ALTER TABLE users ADD COLUMN linkedCenter VARCHAR(150) NULL");
    }

    $checkUserCreatedAtCol = $pdo->query("SHOW COLUMNS FROM users LIKE 'createdAt'");
    if ($checkUserCreatedAtCol->rowCount() === 0) {
        $pdo->exec("ALTER TABLE users ADD COLUMN createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP");
    }

    $checkUserSuperAdminCol = $pdo->query("SHOW COLUMNS FROM users LIKE 'isSuperAdmin'");
    if ($checkUserSuperAdminCol->rowCount() === 0) {
        $pdo->exec("ALTER TABLE users ADD COLUMN isSuperAdmin TINYINT(1) NOT NULL DEFAULT 0");
    }

    $checkUsersTeacherFk = $pdo->query("SELECT CONSTRAINT_NAME FROM information_schema.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users' AND COLUMN_NAME = 'teacherUsername' LIMIT 1");
    $fkUser = $checkUsersTeacherFk->fetch();
    if (!$fkUser) {
        try { $pdo->exec("ALTER TABLE users ADD CONSTRAINT fk_users_teacherUsername FOREIGN KEY (teacherUsername) REFERENCES users(username) ON DELETE SET NULL ON UPDATE CASCADE"); } catch (Exception $e) {}
    }

    $checkGroupTeacherCol = $pdo->query("SHOW COLUMNS FROM `groups` LIKE 'teacherUsername'");
    if ($checkGroupTeacherCol->rowCount() === 0) {
        $pdo->exec("ALTER TABLE `groups` ADD COLUMN teacherUsername VARCHAR(50) NULL");
    }

    $checkGroupTeacherFk = $pdo->query("SELECT CONSTRAINT_NAME FROM information_schema.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'groups' AND COLUMN_NAME = 'teacherUsername' LIMIT 1");
    $fkGroupOwner = $checkGroupTeacherFk->fetch();
    if (!$fkGroupOwner) {
        try { $pdo->exec("ALTER TABLE `groups` ADD CONSTRAINT fk_groups_teacherUsername FOREIGN KEY (teacherUsername) REFERENCES users(username) ON DELETE SET NULL ON UPDATE CASCADE"); } catch (Exception $e) {}
    }

    $checkStudentTeacherCol = $pdo->query("SHOW COLUMNS FROM students LIKE 'teacherUsername'");
    if ($checkStudentTeacherCol->rowCount() === 0) {
        $pdo->exec("ALTER TABLE students ADD COLUMN teacherUsername VARCHAR(50) NULL");
    }

    $checkStudentTeacherFk = $pdo->query("SELECT CONSTRAINT_NAME FROM information_schema.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'students' AND COLUMN_NAME = 'teacherUsername' LIMIT 1");
    $fkStudentOwner = $checkStudentTeacherFk->fetch();
    if (!$fkStudentOwner) {
        try { $pdo->exec("ALTER TABLE students ADD CONSTRAINT fk_students_teacherUsername FOREIGN KEY (teacherUsername) REFERENCES users(username) ON DELETE SET NULL ON UPDATE CASCADE"); } catch (Exception $e) {}
    }

    $checkExamTeacherCol = $pdo->query("SHOW COLUMNS FROM exams LIKE 'teacherUsername'");
    if ($checkExamTeacherCol->rowCount() === 0) {
        $pdo->exec("ALTER TABLE exams ADD COLUMN teacherUsername VARCHAR(50) NULL");
    }

    $checkExamTeacherFk = $pdo->query("SELECT CONSTRAINT_NAME FROM information_schema.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'exams' AND COLUMN_NAME = 'teacherUsername' LIMIT 1");
    $fkExamOwner = $checkExamTeacherFk->fetch();
    if (!$fkExamOwner) {
        try { $pdo->exec("ALTER TABLE exams ADD CONSTRAINT fk_exams_teacherUsername FOREIGN KEY (teacherUsername) REFERENCES users(username) ON DELETE SET NULL ON UPDATE CASCADE"); } catch (Exception $e) {}
    }

    $checkCol = $pdo->query("SHOW COLUMNS FROM students LIKE 'groupId'");
    if ($checkCol->rowCount() === 0) {
        $pdo->exec("ALTER TABLE students ADD COLUMN groupId INT NULL, ADD FOREIGN KEY (groupId) REFERENCES `groups`(id) ON DELETE SET NULL ON UPDATE CASCADE");
    }

    $checkExamGroupCol = $pdo->query("SHOW COLUMNS FROM exams LIKE 'groupId'");
    if ($checkExamGroupCol->rowCount() === 0) {
        $pdo->exec("ALTER TABLE exams ADD COLUMN groupId INT NULL");
    }

    $checkFk = $pdo->query("SELECT CONSTRAINT_NAME FROM information_schema.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'exams' AND COLUMN_NAME = 'groupId' LIMIT 1");
    $fkRow = $checkFk->fetch();
    if (!$fkRow) {
        $pdo->exec("ALTER TABLE exams ADD CONSTRAINT fk_exams_groupId FOREIGN KEY (groupId) REFERENCES `groups`(id) ON DELETE SET NULL ON UPDATE CASCADE");
    }

    $checkType = $pdo->query("SHOW COLUMNS FROM attendance LIKE 'date'");
    $colInfo = $checkType->fetch();
    if ($colInfo && strpos(strtolower($colInfo['Type']), 'date') !== false && strpos(strtolower($colInfo['Type']), 'varchar') === false) {
        $pdo->exec("ALTER TABLE attendance MODIFY COLUMN date VARCHAR(100) NOT NULL");
    }
} catch (Exception $e) {
    // Ignore migration errors to avoid breaking API
}

// Auto-migration: check if 'term' column exists in 'financial_logs' table
try {
    $checkCol = $pdo->query("SHOW COLUMNS FROM financial_logs LIKE 'term'");
    if ($checkCol->rowCount() === 0) {
        $pdo->exec("ALTER TABLE financial_logs ADD COLUMN term ENUM('1', '2') NULL DEFAULT NULL");
        
        // Update existing subscription logs term based on month name
        $pdo->exec("UPDATE financial_logs SET term = '2' WHERE type = 'subscription' AND itemName IN ('يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس')");
        $pdo->exec("UPDATE financial_logs SET term = '1' WHERE type = 'subscription' AND term IS NULL");
        
        // Update existing material logs term by checking the materials table
        $pdo->exec("UPDATE financial_logs f SET f.term = COALESCE((SELECT m.term FROM materials m WHERE m.studentId = f.studentId AND m.name = f.itemName LIMIT 1), '1') WHERE f.type = 'material' AND f.term IS NULL");
    }
} catch (Exception $e) {
    // Ignore migration errors to avoid breaking API
}

// Auto-migration: backfill missing payment months for existing students
try {
    $studentsCount = (int)$pdo->query("SELECT COUNT(*) FROM students")->fetchColumn();
    $paymentsCount = (int)$pdo->query("SELECT COUNT(*) FROM payments")->fetchColumn();
    
    if ($paymentsCount < ($studentsCount * 24)) {
        $allMonths = ['سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر', 'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس'];
        $studentsList = $pdo->query("SELECT id, subscriptionFee FROM students")->fetchAll();
        
        $insertPayStmt = $pdo->prepare("INSERT IGNORE INTO payments (studentId, month, status, amount, term, confirmed) VALUES (?, ?, 'unpaid', ?, ?, 0)");
        foreach ($studentsList as $studentRow) {
            $studentId = $studentRow['id'];
            $fee = (int)($studentRow['subscriptionFee'] ?? 150);
            
            foreach ($allMonths as $m) {
                $insertPayStmt->execute([$studentId, $m, $fee, '1']);
                $insertPayStmt->execute([$studentId, $m, $fee, '2']);
            }
        }
    }
} catch (Exception $e) {
    // Ignore migration errors to avoid breaking API
}

function callWhatsAppService($endpoint, $method = 'GET', $data = null) {
    $url = 'http://127.0.0.1:3001' . $endpoint;
    $ch = curl_init($url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_TIMEOUT, 60);
    if ($method === 'POST') {
        curl_setopt($ch, CURLOPT_POST, true);
        if ($data !== null) {
            curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($data));
            curl_setopt($ch, CURLOPT_HTTPHEADER, ['Content-Type: application/json']);
        }
    }
    $response = curl_exec($ch);
    $error = curl_error($ch);
    curl_close($ch);
    if ($error) {
        return ['error' => 'تعذر الاتصال بخدمة واتساب على السيرفر: ' . $error, 'status' => 'disconnected'];
    }
    $decoded = json_decode($response, true);
    return $decoded !== null ? $decoded : ['raw' => $response];
}

function normalizeValidityDate($rawDate) {
    if ($rawDate === null) return null;
    $trimmed = trim((string)$rawDate);
    if ($trimmed === '') return null;
    try {
        if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $trimmed)) {
            $dt = new DateTime($trimmed . ' 23:59:59');
            return $dt->format('Y-m-d H:i:s');
        }
        $dt = new DateTime($trimmed);
        $dt->setTimezone(new DateTimeZone(date_default_timezone_get()));
        return $dt->format('Y-m-d H:i:s');
    } catch (Exception $e) {
        return null;
    }
}

function formatValidityIso($mysqlDatetime) {
    if (!$mysqlDatetime) return null;
    try {
        $dt = new DateTime($mysqlDatetime);
        return $dt->format(DATE_ATOM);
    } catch (Exception $e) {
        return $mysqlDatetime;
    }
}

function enrichUserSubscriptionMeta($user) {
    if (!is_array($user)) return $user;
    $validityType = strtoupper(trim((string)($user['validityType'] ?? 'LIFETIME')));
    if (!in_array($validityType, ['LIFETIME', 'TIME_LIMITED'], true)) {
        $validityType = 'LIFETIME';
    }
    $status = strtoupper(trim((string)($user['status'] ?? 'ACTIVE')));
    if (!in_array($status, ['ACTIVE', 'SUSPENDED'], true)) {
        $status = 'ACTIVE';
    }
    $expiresRaw = $user['validityExpiresAt'] ?? null;
    $expiresIso = $expiresRaw ? formatValidityIso($expiresRaw) : null;

    $isExpired = false;
    $remainingDays = null;
    if ($validityType === 'TIME_LIMITED' && $expiresRaw) {
        $expTs = strtotime($expiresRaw);
        $nowTs = time();
        if ($expTs !== false) {
            $diff = $expTs - $nowTs;
            if ($diff < 0) {
                $isExpired = true;
                $remainingDays = 0;
            } else {
                $remainingDays = (int)ceil($diff / 86400);
            }
        }
    }

    $user['status'] = $status;
    $user['validityType'] = $validityType;
    $user['validityDurationLabel'] = $user['validityDurationLabel'] ?? ($validityType === 'LIFETIME' ? 'مفتوح مدى الحياة' : null);
    $user['validityExpiresAt'] = $expiresIso;
    $user['isExpired'] = $isExpired;
    $user['remainingDays'] = $remainingDays;
    $user['linkedCenter'] = $user['linkedCenter'] ?? null;
    $user['isSuperAdmin'] = !empty($user['isSuperAdmin']) && ((int)$user['isSuperAdmin'] === 1 || $user['isSuperAdmin'] === true);
    return $user;
}

function evaluateUserLoginAccess($pdo, $user) {
    $meta = enrichUserSubscriptionMeta($user);
    if (($meta['status'] ?? 'ACTIVE') === 'SUSPENDED') {
        return [
            'allowed' => false,
            'expired' => false,
            'error' => 'تم إيقاف هذا الحساب مؤقتاً. يرجى التواصل مع الإدارة لتفعيله.'
        ];
    }

    if (($meta['validityType'] ?? 'LIFETIME') === 'TIME_LIMITED' && ($meta['isExpired'] ?? false)) {
        $expDateLabel = $meta['validityExpiresAt'] ? date('Y-m-d', strtotime($meta['validityExpiresAt'])) : '';
        return [
            'allowed' => false,
            'expired' => true,
            'validityExpiresAt' => $meta['validityExpiresAt'],
            'error' => 'انتهت مدة اشتراكك في النظام' . ($expDateLabel ? " بتاريخ {$expDateLabel}" : '') . '. يرجى التواصل مع الإدارة لتجديد الاشتراك.'
        ];
    }

    if (($meta['role'] ?? '') === 'assistant' && !empty($meta['teacherUsername'])) {
        $tStmt = $pdo->prepare("SELECT username, name, role, status, validityType, validityDurationLabel, validityExpiresAt FROM users WHERE username = ? LIMIT 1");
        $tStmt->execute([$meta['teacherUsername']]);
        $teacher = $tStmt->fetch();
        if ($teacher) {
            $tMeta = enrichUserSubscriptionMeta($teacher);
            if (($tMeta['status'] ?? 'ACTIVE') === 'SUSPENDED') {
                return [
                    'allowed' => false,
                    'expired' => false,
                    'error' => 'تم إيقاف حساب المدرس المرتبط بهذا الحساب مؤقتاً. يرجى التواصل مع الإدارة.'
                ];
            }
            if (($tMeta['validityType'] ?? 'LIFETIME') === 'TIME_LIMITED' && ($tMeta['isExpired'] ?? false)) {
                $expDateLabel = $tMeta['validityExpiresAt'] ? date('Y-m-d', strtotime($tMeta['validityExpiresAt'])) : '';
                return [
                    'allowed' => false,
                    'expired' => true,
                    'validityExpiresAt' => $tMeta['validityExpiresAt'],
                    'error' => 'انتهت مدة اشتراك المدرس المرتبط بحسابك' . ($expDateLabel ? " بتاريخ {$expDateLabel}" : '') . '. يرجى التواصل مع الإدارة لتجديد الاشتراك.'
                ];
            }
        }
    }

    return ['allowed' => true, 'expired' => false, 'user' => $meta];
}

function getMimiAdminSecret() {
    static $cached = null;
    if ($cached !== null) return $cached;

    $secretFile = __DIR__ . '/admin_secret.php';
    if (file_exists($secretFile)) {
        $data = include $secretFile;
        if (is_array($data) && !empty($data['secret'])) {
            $cached = (string)$data['secret'];
            return $cached;
        }
    }

    $envSecret = getenv('MIMI_ADMIN_SECRET');
    if ($envSecret && strlen($envSecret) >= 16) {
        $cached = $envSecret;
        return $cached;
    }

    $generated = bin2hex(random_bytes(32));
    @file_put_contents($secretFile, "<?php\nreturn ['secret' => '" . $generated . "'];\n");
    @chmod($secretFile, 0640);
    $cached = $generated;
    return $cached;
}

function getRequestHeaderValue($name) {
    $lowerName = strtolower($name);
    if (function_exists('getallheaders')) {
        foreach (getallheaders() as $k => $v) {
            if (strtolower($k) === $lowerName) return trim((string)$v);
        }
    }
    $serverKey = 'HTTP_' . strtoupper(str_replace('-', '_', $name));
    if (!empty($_SERVER[$serverKey])) {
        return trim((string)$_SERVER[$serverKey]);
    }
    if ($lowerName === 'authorization' && !empty($_SERVER['REDIRECT_HTTP_AUTHORIZATION'])) {
        return trim((string)$_SERVER['REDIRECT_HTTP_AUTHORIZATION']);
    }
    return '';
}

function base64UrlEncode($str) {
    return rtrim(strtr(base64_encode($str), '+/', '-_'), '=');
}

function base64UrlDecode($str) {
    $pad = strlen($str) % 4;
    if ($pad) $str .= str_repeat('=', 4 - $pad);
    return base64_decode(strtr($str, '-_', '+/'));
}

function issueAdminToken($username) {
    $payload = json_encode([
        'username' => $username,
        'isSuperAdmin' => true,
        'exp' => time() + (7 * 86400)
    ], JSON_UNESCAPED_UNICODE);
    $payloadB64 = base64UrlEncode($payload);
    $sig = hash_hmac('sha256', $payloadB64, getMimiAdminSecret());
    return $payloadB64 . '.' . $sig;
}

function verifyAdminToken($token) {
    if (!$token || strpos($token, '.') === false) return null;
    $parts = explode('.', $token, 2);
    if (count($parts) !== 2) return null;
    [$payloadB64, $sig] = $parts;
    $expected = hash_hmac('sha256', $payloadB64, getMimiAdminSecret());
    if (!hash_equals($expected, $sig)) return null;
    $decoded = json_decode(base64UrlDecode($payloadB64), true);
    if (!is_array($decoded) || empty($decoded['username']) || empty($decoded['isSuperAdmin'])) return null;
    if (empty($decoded['exp']) || (int)$decoded['exp'] < time()) return null;
    return $decoded;
}

function requireSystemAdmin($pdo) {
    $providedSecret = getRequestHeaderValue('X-Admin-Secret');
    $expectedSecret = getMimiAdminSecret();
    if ($providedSecret !== '' && hash_equals($expectedSecret, $providedSecret)) {
        return ['via' => 'secret', 'username' => 'ya7edu_bridge'];
    }

    $bridgeToken = getRequestHeaderValue('X-Bridge-Token');
    if ($bridgeToken !== '' && strlen($bridgeToken) >= 32) {
        try {
            $bStmt = $pdo->prepare("SELECT token FROM ya7edu_db.SystemBridgeToken WHERE token = ? AND expiresAt > NOW() LIMIT 1");
            $bStmt->execute([$bridgeToken]);
            if ($bStmt->fetchColumn()) {
                $delB = $pdo->prepare("DELETE FROM ya7edu_db.SystemBridgeToken WHERE token = ?");
                $delB->execute([$bridgeToken]);
                return ['via' => 'bridge_token', 'username' => 'ya7edu_bridge'];
            }
        } catch (Exception $e) {
            // Fall through to Bearer token check
        }
    }

    $authHeader = getRequestHeaderValue('Authorization');
    if (stripos($authHeader, 'Bearer ') === 0) {
        $token = trim(substr($authHeader, 7));
        $claims = verifyAdminToken($token);
        if ($claims) {
            $stmt = $pdo->prepare("SELECT username, isSuperAdmin, status FROM users WHERE username = ? LIMIT 1");
            $stmt->execute([$claims['username']]);
            $row = $stmt->fetch();
            if ($row && (int)$row['isSuperAdmin'] === 1 && strtoupper((string)($row['status'] ?? 'ACTIVE')) === 'ACTIVE') {
                return ['via' => 'token', 'username' => $row['username']];
            }
        }
    }

    http_response_code(401);
    echo json_encode(['error' => 'غير مصرح لك بتنفيذ هذا الإجراء الإداري. يرجى تسجيل الدخول بحساب الأدمن الرئيسي.']);
    exit;
}

function verifyAndUpgradePassword($pdo, $username, $plainPassword, $storedHash) {
    $stored = (string)$storedHash;
    if ($stored === '') return false;
    if (strpos($stored, '$2y$') === 0 || strpos($stored, '$2a$') === 0 || strpos($stored, '$2b$') === 0) {
        return password_verify($plainPassword, $stored);
    }
    if (hash_equals($stored, (string)$plainPassword)) {
        $newHash = password_hash($plainPassword, PASSWORD_BCRYPT);
        if ($newHash) {
            $upd = $pdo->prepare("UPDATE users SET passwordHash = ? WHERE username = ?");
            $upd->execute([$newHash, $username]);
        }
        return true;
    }
    return false;
}

$method = $_SERVER['REQUEST_METHOD'];

// Fast WhatsApp status check in GET
if ($method === 'GET' && isset($_GET['action']) && $_GET['action'] === 'whatsappStatus') {
    echo json_encode(callWhatsAppService('/status'));
    exit;
}

// Fast Session / Subscription check in GET
if ($method === 'GET' && isset($_GET['action']) && $_GET['action'] === 'checkSession') {
    $username = trim((string)($_GET['username'] ?? ''));
    if ($username === '') {
        http_response_code(400);
        echo json_encode(['valid' => false, 'error' => 'اسم المستخدم مطلوب']);
        exit;
    }
    $stmt = $pdo->prepare("SELECT username, name, role, isSuperAdmin, teacherUsername, profileImage, status, validityType, validityDurationLabel, validityExpiresAt, linkedCenter, createdAt FROM users WHERE username = ? LIMIT 1");
    $stmt->execute([$username]);
    $user = $stmt->fetch();
    if (!$user) {
        http_response_code(404);
        echo json_encode(['valid' => false, 'error' => 'الحساب غير موجود']);
        exit;
    }
    $access = evaluateUserLoginAccess($pdo, $user);
    if (!$access['allowed']) {
        http_response_code(403);
        echo json_encode([
            'valid' => false,
            'expired' => $access['expired'],
            'validityExpiresAt' => $access['validityExpiresAt'] ?? null,
            'error' => $access['error']
        ]);
        exit;
    }
    echo json_encode(['valid' => true, 'expired' => false, 'user' => $access['user']]);
    exit;
}

// ==========================================
// GET METHOD: Exposes full DB structure
// ==========================================
if ($method === 'GET') {
    try {
        $teacherUsernameScope = trim((string)($_GET['teacherUsername'] ?? ''));

        // 1. Fetch Users
        $stmt = $pdo->query("SELECT username, name, role, isSuperAdmin, teacherUsername, profileImage, status, validityType, validityDurationLabel, validityExpiresAt, linkedCenter, createdAt FROM users");
        $usersRaw = $stmt->fetchAll();
        $users = array_map('enrichUserSubscriptionMeta', $usersRaw);

        // 2. Fetch Years
        $stmt = $pdo->query("SELECT year FROM years");
        $yearsRaw = $stmt->fetchAll();
        $years = array_column($yearsRaw, 'year');
        rsort($years); // Sort years descending

        // Fetch Groups
        $stmt = $pdo->query("SELECT * FROM `groups`");
        $groupsRaw = $stmt->fetchAll();
        $groups = [];
        foreach ($groupsRaw as $g) {
            if ($teacherUsernameScope !== '' && !empty($g['teacherUsername']) && $g['teacherUsername'] !== $teacherUsernameScope) {
                continue;
            }
            if ($teacherUsernameScope !== '' && empty($g['teacherUsername']) && $g['teacherUsername'] !== $teacherUsernameScope) {
                continue;
            }
            $g['id'] = (int)$g['id'];
            $g['grade'] = (int)$g['grade'];
            $groups[] = $g;
        }

        // 3. Fetch Exams
        $stmt = $pdo->query("SELECT * FROM exams");
        $examsRaw = $stmt->fetchAll();
        $exams = [];
        foreach ($examsRaw as $ex) {
            if ($teacherUsernameScope !== '' && !empty($ex['teacherUsername']) && $ex['teacherUsername'] !== $teacherUsernameScope) {
                continue;
            }
            if ($teacherUsernameScope !== '' && empty($ex['teacherUsername']) && $ex['teacherUsername'] !== $teacherUsernameScope) {
                continue;
            }
            $ex['grade'] = (int)$ex['grade'];
            $ex['maxScore'] = (int)$ex['maxScore'];
            $ex['groupId'] = isset($ex['groupId']) && $ex['groupId'] !== null ? (int)$ex['groupId'] : null;
            $exams[] = $ex;
        }

        // 4. Fetch Financial Logs
        $stmt = $pdo->query("SELECT * FROM financial_logs ORDER BY recordedAt DESC");
        $logsRaw = $stmt->fetchAll();
        $financialLogs = [];
        foreach ($logsRaw as $log) {
            $log['amount'] = (int)$log['amount'];
            $financialLogs[] = $log;
        }

        // 5. Fetch Student Sub-records for nesting
        // Attendance
        $stmt = $pdo->query("SELECT * FROM attendance");
        $attendanceRaw = $stmt->fetchAll();
        $attendanceGrouped = [];
        foreach ($attendanceRaw as $att) {
            $sId = $att['studentId'];
            $term = $att['term'];
            unset($att['studentId'], $att['term']);
            $attendanceGrouped[$sId][$term][] = $att;
        }

        // Payments
        $stmt = $pdo->query("SELECT * FROM payments");
        $paymentsRaw = $stmt->fetchAll();
        $paymentsGrouped = [];
        foreach ($paymentsRaw as $pay) {
            $sId = $pay['studentId'];
            $term = $pay['term'];
            $pay['amount'] = (int)$pay['amount'];
            $pay['confirmed'] = (bool)$pay['confirmed'];
            unset($pay['studentId'], $pay['term']);
            $paymentsGrouped[$sId][$term][] = $pay;
        }

        // Materials
        $stmt = $pdo->query("SELECT * FROM materials");
        $materialsRaw = $stmt->fetchAll();
        $materialsGrouped = [];
        foreach ($materialsRaw as $mat) {
            $sId = $mat['studentId'];
            $term = $mat['term'];
            $mat['price'] = (int)$mat['price'];
            $mat['confirmed'] = (bool)$mat['confirmed'];
            unset($mat['studentId'], $mat['term']);
            $materialsGrouped[$sId][$term][] = $mat;
        }

        // Exam scores joined with exams to get the term
        $stmt = $pdo->query("SELECT es.studentId, es.examId, es.score, e.term FROM exam_scores es JOIN exams e ON es.examId = e.id");
        $scoresRaw = $stmt->fetchAll();
        $scoresGrouped = [];
        foreach ($scoresRaw as $sc) {
            $sId = $sc['studentId'];
            $term = $sc['term'];
            $sc['score'] = (int)$sc['score'];
            unset($sc['studentId'], $sc['term']);
            $scoresGrouped[$sId][$term][] = $sc;
        }

        // 6. Fetch Students
        $stmt = $pdo->query("SELECT * FROM students");
        $studentsRaw = $stmt->fetchAll();
        $students = [];
        foreach ($studentsRaw as $s) {
            if ($teacherUsernameScope !== '' && !empty($s['teacherUsername']) && $s['teacherUsername'] !== $teacherUsernameScope) {
                continue;
            }
            if ($teacherUsernameScope !== '' && empty($s['teacherUsername']) && $s['teacherUsername'] !== $teacherUsernameScope) {
                continue;
            }

            $sId = $s['id'];
            $s['grade'] = (int)$s['grade'];
            $s['isSuspended'] = (bool)$s['isSuspended'];
            $s['groupId'] = isset($s['groupId']) && $s['groupId'] !== null ? (int)$s['groupId'] : null;

            $s['terms'] = [
                '1' => [
                    'attendance' => isset($attendanceGrouped[$sId]['1']) ? $attendanceGrouped[$sId]['1'] : [],
                    'payments' => isset($paymentsGrouped[$sId]['1']) ? $paymentsGrouped[$sId]['1'] : [],
                    'materials' => isset($materialsGrouped[$sId]['1']) ? $materialsGrouped[$sId]['1'] : [],
                    'exams' => isset($scoresGrouped[$sId]['1']) ? $scoresGrouped[$sId]['1'] : []
                ],
                '2' => [
                    'attendance' => isset($attendanceGrouped[$sId]['2']) ? $attendanceGrouped[$sId]['2'] : [],
                    'payments' => isset($paymentsGrouped[$sId]['2']) ? $paymentsGrouped[$sId]['2'] : [],
                    'materials' => isset($materialsGrouped[$sId]['2']) ? $materialsGrouped[$sId]['2'] : [],
                    'exams' => isset($scoresGrouped[$sId]['2']) ? $scoresGrouped[$sId]['2'] : []
                ]
            ];
            $students[] = $s;
        }

        $homeworksStmt = $pdo->query("SELECT * FROM homeworks ORDER BY createdAt DESC");
        $homeworks = $homeworksStmt->fetchAll();

        $homeworks = [];
        $homeworkStmt = $pdo->query("SELECT * FROM homeworks ORDER BY createdAt DESC");
        $homeworksRaw = $homeworkStmt->fetchAll();
        foreach ($homeworksRaw as $hw) {
            if ($teacherUsernameScope !== '' && !empty($hw['teacherUsername']) && $hw['teacherUsername'] !== $teacherUsernameScope) {
                continue;
            }
            if ($teacherUsernameScope !== '' && empty($hw['teacherUsername']) && $hw['teacherUsername'] !== $teacherUsernameScope) {
                continue;
            }
            $hw['groupId'] = !empty($hw['groupId']) ? (int)$hw['groupId'] : null;
            $homeworks[] = $hw;
        }

        $subStmt = $pdo->query("SELECT * FROM homework_submissions ORDER BY createdAt DESC");
        $submissions = [];
        $submissionsRaw = $subStmt->fetchAll();
        foreach ($submissionsRaw as $sub) {
            if ($teacherUsernameScope !== '' && !empty($sub['teacherUsername']) && $sub['teacherUsername'] !== $teacherUsernameScope) {
                continue;
            }
            if ($teacherUsernameScope !== '' && empty($sub['teacherUsername']) && $sub['teacherUsername'] !== $teacherUsernameScope) {
                continue;
            }
            $sub['score'] = $sub['score'] !== null ? (int)$sub['score'] : null;
            $sub['questionCount'] = (int)$sub['questionCount'];
            $submissions[] = $sub;
        }

        $sanatarStmt = $pdo->query("SELECT * FROM sanatars ORDER BY createdAt DESC");
        $sanatarRecords = [];
        $sanatarRaw = $sanatarStmt->fetchAll();
        foreach ($sanatarRaw as $sr) {
            if ($teacherUsernameScope !== '' && !empty($sr['teacherUsername']) && $sr['teacherUsername'] !== $teacherUsernameScope) {
                continue;
            }
            if ($teacherUsernameScope !== '' && empty($sr['teacherUsername']) && $sr['teacherUsername'] !== $teacherUsernameScope) {
                continue;
            }
            $sr['groupId'] = !empty($sr['groupId']) ? (int)$sr['groupId'] : null;
            $sr['amount'] = (int)$sr['amount'];
            $sanatarRecords[] = $sr;
        }

        $centersStmt = $pdo->query("SELECT * FROM centers ORDER BY createdAt DESC");
        $centersRaw = $centersStmt->fetchAll();
        $centersList = [];
        foreach ($centersRaw as $c) {
            if ($teacherUsernameScope !== '' && !empty($c['teacherUsername']) && $c['teacherUsername'] !== $teacherUsernameScope) {
                continue;
            }
            $c['id'] = (int)$c['id'];
            $centersList[] = $c;
        }

        echo json_encode([
            'users' => $users,
            'years' => $years,
            'students' => $students,
            'exams' => $exams,
            'financialLogs' => $financialLogs,
            'groups' => $groups,
            'homeworks' => $homeworks,
            'homeworkSubmissions' => $submissions,
            'sanatarRecords' => $sanatarRecords,
            'centersList' => $centersList
        ]);

    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => $e->getMessage()]);
    }
    exit;
}

// ==========================================
// POST METHOD: Handles state mutations
// ==========================================
if ($method === 'POST') {
    // WhatsApp Actions via FormData
    if (isset($_POST['action']) && in_array($_POST['action'], ['whatsappStatus', 'whatsappConnect', 'whatsappDisconnect', 'whatsappSend', 'whatsappSendBulk'])) {
        $wAction = $_POST['action'];
        if ($wAction === 'whatsappStatus') {
            echo json_encode(callWhatsAppService('/status'));
        } elseif ($wAction === 'whatsappConnect') {
            echo json_encode(callWhatsAppService('/connect', 'POST'));
        } elseif ($wAction === 'whatsappDisconnect') {
            echo json_encode(callWhatsAppService('/disconnect', 'POST'));
        } elseif ($wAction === 'whatsappSend') {
            echo json_encode(callWhatsAppService('/send', 'POST', ['phone' => $_POST['phone'] ?? '', 'message' => $_POST['message'] ?? '']));
        } elseif ($wAction === 'whatsappSendBulk') {
            $rawMsgs = $_POST['messages'] ?? '[]';
            $msgs = is_string($rawMsgs) ? json_decode($rawMsgs, true) : $rawMsgs;
            echo json_encode(callWhatsAppService('/send-bulk', 'POST', ['messages' => $msgs]));
        }
        exit;
    }

    // Handle center-only creation (just the name, no group/amount/date).
    if (isset($_POST['action']) && $_POST['action'] === 'addCenter') {
        $centerName = trim((string)($_POST['centerName'] ?? ''));
        $teacherUsername = trim((string)($_POST['teacherUsername'] ?? ''));

        if (!$centerName) {
            http_response_code(400);
            echo json_encode(['error' => 'اسم السنتر مطلوب']);
            exit;
        }

        $stmt = $pdo->prepare("INSERT INTO centers (name, teacherUsername, createdAt) VALUES (?, ?, NOW())");
        $stmt->execute([$centerName, $teacherUsername ?: null]);
        $newId = $pdo->lastInsertId();

        echo json_encode(['success' => true, 'centerId' => (int)$newId]);
        exit;
    }

    // Handle center link action
    if (isset($_POST['action']) && $_POST['action'] === 'linkCenter') {
        $centerName = trim((string)($_POST['centerName'] ?? ''));
        $linkedCenter = trim((string)($_POST['linkedCenter'] ?? ''));

        if (!$centerName) {
            http_response_code(400);
            echo json_encode(['error' => 'اسم السنتر مطلوب']);
            exit;
        }

        $stmt = $pdo->prepare("UPDATE centers SET linkedCenter = ? WHERE name = ?");
        $stmt->execute([$linkedCenter ?: null, $centerName]);

        echo json_encode(['success' => true]);
        exit;
    }

    // Handle sanatar record creation (center + group + amount + date).
    if (isset($_POST['action']) && $_POST['action'] === 'addSanatar') {
        $centerName = trim((string)($_POST['centerName'] ?? ''));
        $groupId = trim((string)($_POST['groupId'] ?? ''));
        $amount = isset($_POST['amount']) ? (int)$_POST['amount'] : 0;
        $date = trim((string)($_POST['date'] ?? date('Y-m-d')));
        $time = trim((string)($_POST['time'] ?? ''));
        $note = trim((string)($_POST['note'] ?? ''));
        $teacherUsername = trim((string)($_POST['teacherUsername'] ?? ''));

        if (!$centerName || !$date) {
            http_response_code(400);
            echo json_encode(['error' => 'اسم السنتر والتاريخ مطلوبان']);
            exit;
        }

        $sanatarId = 'sanatar-' . round(microtime(true) * 1000) . '-' . substr(md5(uniqid(rand(), true)), 0, 8);
        $groupInt = $groupId !== '' ? (int)$groupId : null;

        $stmt = $pdo->prepare("INSERT INTO sanatars (id, centerName, groupId, amount, date, time, note, teacherUsername, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())");
        $stmt->execute([
            $sanatarId,
            $centerName,
            $groupInt,
            $amount,
            $date,
            $time ?: null,
            $note ?: null,
            $teacherUsername ?: null
        ]);

        echo json_encode(['success' => true, 'recordId' => $sanatarId]);
        exit;
    }

    // Handle homework file upload / multipart addHomework before standard JSON mutation parsing.
    if (isset($_POST['action']) && $_POST['action'] === 'addHomework') {
        $title = trim((string)($_POST['title'] ?? ''));
        $description = trim((string)($_POST['description'] ?? ''));
        $grade = isset($_POST['grade']) ? (int)$_POST['grade'] : 1;
        $year = trim((string)($_POST['year'] ?? ''));
        $term = trim((string)($_POST['term'] ?? '1'));
        $groupId = trim((string)($_POST['groupId'] ?? ''));
        $mode = in_array(trim((string)($_POST['mode'] ?? 'attachment')), ['attachment', 'question'], true) ? trim((string)$_POST['mode']) : 'attachment';
        $fileMode = in_array(trim((string)($_POST['fileMode'] ?? 'image')), ['image', 'pdf'], true) ? trim((string)$_POST['fileMode']) : 'image';
        $teacherUsername = trim((string)($_POST['teacherUsername'] ?? ''));
        $questions = trim((string)($_POST['questions'] ?? ''));

        if (!$title || !$year) {
            http_response_code(400);
            echo json_encode(['error' => 'عنوان الواجب والسنة مطلوبة']);
            exit;
        }

        $fileUrl = null;
        $fileModeValue = null;
        if (isset($_FILES['homeworkFile']) && $_FILES['homeworkFile']['error'] === UPLOAD_ERR_OK) {
            $uploadDir = __DIR__ . '/uploads/homeworks/';
            if (!is_dir($uploadDir)) {
                mkdir($uploadDir, 0777, true);
            }

            $ext = strtolower(pathinfo($_FILES['homeworkFile']['name'], PATHINFO_EXTENSION));
            if (!in_array($ext, ['jpg', 'jpeg', 'png', 'gif', 'webp', 'pdf'], true)) {
                $ext = 'png';
            }

            $safeName = 'homework-' . round(microtime(true) * 1000) . '-' . bin2hex(random_bytes(3)) . '.' . $ext;
            $targetPath = $uploadDir . $safeName;
            if (!move_uploaded_file($_FILES['homeworkFile']['tmp_name'], $targetPath)) {
                http_response_code(500);
                echo json_encode(['error' => 'فشل رفع ملف الواجب']);
                exit;
            }

            $fileUrl = 'https://phpcolour.com/social/social1/mimi/uploads/homeworks/' . $safeName;
            $fileModeValue = $ext === 'pdf' ? 'pdf' : 'image';
        }

        $homeworkId = 'hw-' . round(microtime(true) * 1000) . '-' . substr(md5(uniqid(rand(), true)), 0, 8);
        $groupInt = $groupId !== '' ? (int)$groupId : null;
        $questionsJson = null;
        if ($mode === 'question') {
            $questionsJson = $questions !== '' ? $questions : json_encode([]);
        }

        $stmt = $pdo->prepare("INSERT INTO homeworks (id, title, description, grade, year, term, groupId, mode, fileMode, fileUrl, questions, teacherUsername, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())");
        $stmt->execute([
            $homeworkId,
            $title,
            $description,
            $grade,
            $year,
            $term,
            $groupInt,
            $mode,
            $fileModeValue ?: $fileMode,
            $fileUrl,
            $questionsJson,
            $teacherUsername ?: null
        ]);

        echo json_encode(['success' => true, 'homeworkId' => $homeworkId]);
        exit;
    }

    // Handle multipart profile image upload before JSON parsing.
    if (isset($_FILES['profileImage']) && $_FILES['profileImage']['error'] === UPLOAD_ERR_OK && isset($_POST['action']) && $_POST['action'] === 'updateProfileImage') {
        $username = trim((string)($_POST['username'] ?? ''));
        if (!$username) {
            http_response_code(400);
            echo json_encode(['error' => 'اسم المستخدم مطلوب']);
            exit;
        }

        $uploadDir = __DIR__ . '/uploads/profiles/';
        if (!is_dir($uploadDir)) {
            mkdir($uploadDir, 0777, true);
        }

        $ext = strtolower(pathinfo($_FILES['profileImage']['name'], PATHINFO_EXTENSION));
        if (!in_array($ext, ['jpg', 'jpeg', 'png', 'gif', 'webp'], true)) {
            $ext = 'png';
        }

        $safeUsername = preg_replace('/[^a-zA-Z0-9_.-]/', '_', $username);
        $targetName = $safeUsername . '-' . time() . '.' . $ext;
        $targetPath = $uploadDir . $targetName;

        if (!move_uploaded_file($_FILES['profileImage']['tmp_name'], $targetPath)) {
            http_response_code(500);
            echo json_encode(['error' => 'فشل حفظ الصورة']);
            exit;
        }

        $publicUrl = 'https://phpcolour.com/social/social1/mimi/uploads/profiles/' . $targetName;
        $stmt = $pdo->prepare("UPDATE users SET profileImage = ? WHERE username = ?");
        $stmt->execute([$publicUrl, $username]);

        echo json_encode(['success' => true, 'profileImage' => $publicUrl]);
        exit;
    }

    // Handle homework solution submission from a multipart form coming from the parent portal.
    if (isset($_POST['action']) && $_POST['action'] === 'submitHomework') {
        $homeworkId = trim((string)($_POST['homeworkId'] ?? ''));
        $studentId = trim((string)($_POST['studentId'] ?? ''));
        $studentName = trim((string)($_POST['studentName'] ?? ''));
        $answerText = trim((string)($_POST['answerText'] ?? ''));
        $teacherUsername = trim((string)($_POST['teacherUsername'] ?? ''));
        $questionCount = isset($_POST['questionCount']) ? (int)$_POST['questionCount'] : 0;
        $answers = isset($_POST['answers']) ? trim((string)$_POST['answers']) : '';
        $status = 'pending';
        $score = null;

        if (!$homeworkId || !$studentId) {
            http_response_code(400);
            echo json_encode(['error' => 'معرف الواجب والطالب مطلوبان']);
            exit;
        }

        $homeworkStmt = $pdo->prepare("SELECT id FROM homeworks WHERE id = ? LIMIT 1");
        $homeworkStmt->execute([$homeworkId]);
        if (!$homeworkStmt->fetch()) {
            http_response_code(400);
            echo json_encode(['error' => 'الواجب غير موجود']);
            exit;
        }

        $studentStmt = $pdo->prepare("SELECT id FROM students WHERE id = ? LIMIT 1");
        $studentStmt->execute([$studentId]);
        if (!$studentStmt->fetch()) {
            http_response_code(400);
            echo json_encode(['error' => 'الطالب غير موجود']);
            exit;
        }

        $fileUrl = trim((string)($_POST['fileUrl'] ?? ''));
        if (isset($_FILES['homeworkFile']) && is_array($_FILES['homeworkFile']) && $_FILES['homeworkFile']['error'] === UPLOAD_ERR_OK && is_uploaded_file($_FILES['homeworkFile']['tmp_name'])) {
            $uploadDir = __DIR__ . '/uploads/homework-submissions/';
            if (!is_dir($uploadDir)) {
                mkdir($uploadDir, 0777, true);
                chmod($uploadDir, 0777);
            }

            $ext = strtolower(pathinfo($_FILES['homeworkFile']['name'], PATHINFO_EXTENSION));
            if (!in_array($ext, ['jpg', 'jpeg', 'png', 'gif', 'webp', 'pdf'], true)) {
                $ext = 'jpg';
            }

            $safeName = 'submission-' . round(microtime(true) * 1000) . '-' . bin2hex(random_bytes(3)) . '.' . $ext;
            $targetPath = $uploadDir . $safeName;
            if (!move_uploaded_file($_FILES['homeworkFile']['tmp_name'], $targetPath)) {
                http_response_code(500);
                echo json_encode(['error' => 'فشل رفع صورة أو ملف حل الواجب']);
                exit;
            }

            chmod($targetPath, 0644);
            $fileUrl = 'https://phpcolour.com/social/social1/mimi/uploads/homework-submissions/' . $safeName;
        } elseif (isset($_FILES['homeworkFile']) && is_array($_FILES['homeworkFile']) && $_FILES['homeworkFile']['error'] !== UPLOAD_ERR_OK && $_FILES['homeworkFile']['error'] !== UPLOAD_ERR_NO_FILE) {
            http_response_code(500);
            echo json_encode(['error' => 'فشل رفع صورة أو ملف حل الواجب']);
            exit;
        }

        $answersJson = null;
        if ($answers !== '') {
            $decodedAnswers = json_decode($answers, true);
            if (is_array($decodedAnswers)) {
                $answersJson = json_encode($decodedAnswers, JSON_UNESCAPED_UNICODE);
            } else {
                $answersJson = null;
            }
        }

        $submissionId = 'submission-' . round(microtime(true) * 1000) . '-' . substr(md5(uniqid(rand(), true)), 0, 8);
        $questionCount = (int)$questionCount;

        $stmt = $pdo->prepare("INSERT INTO homework_submissions (id, homeworkId, studentId, studentName, answerText, fileUrl, answers, score, status, questionCount, teacherUsername, createdAt, updatedAt)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
            ON DUPLICATE KEY UPDATE studentName = VALUES(studentName), answerText = VALUES(answerText), fileUrl = VALUES(fileUrl), answers = VALUES(answers), score = VALUES(score), status = VALUES(status), questionCount = VALUES(questionCount), teacherUsername = VALUES(teacherUsername), updatedAt = NOW()");

        $stmt->execute([
            $submissionId,
            $homeworkId,
            $studentId,
            $studentName,
            $answerText,
            $fileUrl,
            $answersJson,
            $score,
            $status,
            $questionCount,
            $teacherUsername ?: null
        ]);

        echo json_encode(['success' => true, 'submissionId' => $submissionId]);
        exit;
    }

    // Read JSON raw payload body
    $rawInput = file_get_contents('php://input');
    $body = json_decode($rawInput, true);

    if (!$body || !isset($body['action'])) {
        http_response_code(400);
        echo json_encode(['error' => 'Invalid action or request body']);
        exit;
    }

    $action = $body['action'];

    try {
        if ($action === 'whatsappStatus') {
            echo json_encode(callWhatsAppService('/status'));
            exit;
        }
        if ($action === 'whatsappConnect') {
            echo json_encode(callWhatsAppService('/connect', 'POST'));
            exit;
        }
        if ($action === 'whatsappDisconnect') {
            echo json_encode(callWhatsAppService('/disconnect', 'POST'));
            exit;
        }
        if ($action === 'whatsappSend') {
            $phone = $body['phone'] ?? '';
            $message = $body['message'] ?? '';
            echo json_encode(callWhatsAppService('/send', 'POST', ['phone' => $phone, 'message' => $message]));
            exit;
        }
        if ($action === 'whatsappSendBulk') {
            $messages = $body['messages'] ?? [];
            echo json_encode(callWhatsAppService('/send-bulk', 'POST', ['messages' => $messages]));
            exit;
        }

        if ($action === 'submitHomework') {
            $homeworkId = trim((string)($body['homeworkId'] ?? ''));
            $studentId = trim((string)($body['studentId'] ?? ''));
            $studentName = trim((string)($body['studentName'] ?? ''));
            $answerText = trim((string)($body['answerText'] ?? ''));
            $fileUrl = trim((string)($body['fileUrl'] ?? ''));
            $answers = isset($body['answers']) ? json_encode($body['answers']) : null;
            $teacherUsername = trim((string)($body['teacherUsername'] ?? ''));
            $status = in_array(trim((string)($body['status'] ?? 'pending')), ['pending','correct','wrong','reviewed'], true) ? trim((string)$body['status']) : 'pending';
            $score = isset($body['score']) && $body['score'] !== '' ? (int)$body['score'] : null;
            $questionCount = isset($body['questionCount']) ? (int)$body['questionCount'] : 0;

            if (!$homeworkId || !$studentId) {
                http_response_code(400);
                echo json_encode(['error' => 'معرف الواجب والطالب مطلوبان']);
                exit;
            }

            $submissionId = 'submission-' . round(microtime(true) * 1000) . '-' . substr(md5(uniqid(rand(), true)), 0, 8);
            $stmt = $pdo->prepare("INSERT INTO homework_submissions (id, homeworkId, studentId, studentName, answerText, fileUrl, answers, score, status, questionCount, teacherUsername, createdAt, updatedAt)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
                ON DUPLICATE KEY UPDATE studentName = VALUES(studentName), answerText = VALUES(answerText), fileUrl = VALUES(fileUrl), answers = VALUES(answers), score = VALUES(score), status = VALUES(status), questionCount = VALUES(questionCount), teacherUsername = VALUES(teacherUsername), updatedAt = NOW()");
            $stmt->execute([
                $submissionId,
                $homeworkId,
                $studentId,
                $studentName,
                $answerText,
                $fileUrl,
                $answers,
                $score,
                $status,
                $questionCount,
                $teacherUsername ?: null
            ]);

            echo json_encode(['success' => true, 'submissionId' => $submissionId]);
            exit;
        }

        if ($action === 'gradeHomeworkSubmission') {
            $submissionId = trim((string)($body['submissionId'] ?? ''));
            $score = isset($body['score']) && $body['score'] !== '' ? (int)$body['score'] : null;
            $status = in_array(trim((string)($body['status'] ?? 'reviewed')), ['pending','correct','wrong','reviewed'], true) ? trim((string)$body['status']) : 'reviewed';
            $teacherUsername = trim((string)($body['teacherUsername'] ?? ''));

            if (!$submissionId) {
                http_response_code(400);
                echo json_encode(['error' => 'معرف التسليم مطلوب']);
                exit;
            }

            $stmt = $pdo->prepare("UPDATE homework_submissions SET score = ?, status = ?, teacherUsername = ?, updatedAt = NOW() WHERE id = ?");
            $stmt->execute([$score, $status, $teacherUsername ?: null, $submissionId]);

            echo json_encode(['success' => true]);
            exit;
        }
        // 1. ACTION: LOGIN
        if ($action === 'login') {
            $username = trim((string)($body['username'] ?? ''));
            $password = (string)($body['password'] ?? '');

            $stmt = $pdo->prepare("SELECT username, passwordHash, name, role, isSuperAdmin, teacherUsername, profileImage, status, validityType, validityDurationLabel, validityExpiresAt, linkedCenter, createdAt FROM users WHERE username = ? LIMIT 1");
            $stmt->execute([$username]);
            $user = $stmt->fetch();

            if (!$user || !verifyAndUpgradePassword($pdo, $username, $password, $user['passwordHash'] ?? '')) {
                http_response_code(401);
                echo json_encode(['error' => 'اسم المستخدم أو كلمة المرور غير صحيحة']);
                exit;
            }
            unset($user['passwordHash']);

            $access = evaluateUserLoginAccess($pdo, $user);
            if (!$access['allowed']) {
                http_response_code(403);
                echo json_encode([
                    'error' => $access['error'],
                    'expired' => $access['expired'],
                    'validityExpiresAt' => $access['validityExpiresAt'] ?? null
                ]);
                exit;
            }

            $responseUser = $access['user'];
            if (!empty($responseUser['isSuperAdmin'])) {
                $responseUser['adminToken'] = issueAdminToken($responseUser['username']);
            }
            echo json_encode($responseUser);
            exit;
        }

        // 2. ACTION: CREATE USER (teacher/admin/assistant)
        if ($action === 'createUser') {
            requireSystemAdmin($pdo);
            $name = trim((string)($body['name'] ?? ''));
            $username = trim((string)($body['username'] ?? ''));
            $password = trim((string)($body['password'] ?? ''));
            $role = isset($body['role']) ? strtolower(trim((string)$body['role'])) : 'assistant';
            $teacherUsername = isset($body['teacherUsername']) && trim((string)$body['teacherUsername']) !== '' ? trim((string)$body['teacherUsername']) : null;
            $profileImage = isset($body['profileImage']) && trim((string)$body['profileImage']) !== '' ? trim((string)$body['profileImage']) : null;
            $status = isset($body['status']) ? strtoupper(trim((string)$body['status'])) : 'ACTIVE';
            if (!in_array($status, ['ACTIVE', 'SUSPENDED'], true)) {
                $status = 'ACTIVE';
            }
            $validityType = isset($body['validityType']) ? strtoupper(trim((string)$body['validityType'])) : 'LIFETIME';
            if (!in_array($validityType, ['LIFETIME', 'TIME_LIMITED'], true)) {
                $validityType = 'LIFETIME';
            }
            $validityDurationLabel = isset($body['validityDurationLabel']) && trim((string)$body['validityDurationLabel']) !== ''
                ? trim((string)$body['validityDurationLabel'])
                : ($validityType === 'LIFETIME' ? 'مفتوح مدى الحياة' : 'محدد المدة');
            $validityExpiresAt = $validityType === 'TIME_LIMITED'
                ? normalizeValidityDate($body['validityExpiresAt'] ?? null)
                : null;

            if ($validityType === 'TIME_LIMITED' && !$validityExpiresAt) {
                http_response_code(400);
                echo json_encode(['error' => 'تاريخ انتهاء الاشتراك مطلوب للحسابات محددة المدة']);
                exit;
            }

            if (!$name || !$username || !$password) {
                http_response_code(400);
                echo json_encode(['error' => 'الاسم واسم المستخدم وكلمة المرور مطلوبة']);
                exit;
            }

            if (strlen($username) > 50) {
                http_response_code(400);
                echo json_encode(['error' => 'اسم المستخدم في السيستم يجب ألا يتجاوز 50 حرفاً']);
                exit;
            }

            if (!in_array($role, ['admin', 'assistant'], true)) {
                http_response_code(400);
                echo json_encode(['error' => 'نوع الحساب غير صحيح']);
                exit;
            }

            if ($role === 'assistant' && !$teacherUsername) {
                http_response_code(400);
                echo json_encode(['error' => 'يجب اختيار مدرس للحساب المساعد']);
                exit;
            }

            if ($role === 'admin') {
                $teacherUsername = null;
            }

            $check = $pdo->prepare("SELECT 1 FROM users WHERE username = ?");
            $check->execute([$username]);
            if ($check->fetchColumn()) {
                http_response_code(409);
                echo json_encode(['error' => 'اسم المستخدم موجود مسبقًا في السيستم']);
                exit;
            }

            $teacherExists = null;
            if ($teacherUsername) {
                $teacherExists = $pdo->prepare("SELECT 1 FROM users WHERE username = ? AND role = 'admin'");
                $teacherExists->execute([$teacherUsername]);
                if (!$teacherExists->fetchColumn()) {
                    http_response_code(400);
                    echo json_encode(['error' => 'المدرس المختار غير موجود']);
                    exit;
                }
            }

            $passwordBcrypt = password_hash($password, PASSWORD_BCRYPT);
            $stmt = $pdo->prepare("INSERT INTO users (username, passwordHash, name, role, isSuperAdmin, teacherUsername, profileImage, status, validityType, validityDurationLabel, validityExpiresAt) VALUES (?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?)");
            $stmt->execute([$username, $passwordBcrypt, $name, $role, $teacherUsername, $profileImage, $status, $validityType, $validityDurationLabel, $validityExpiresAt]);

            $createdUser = enrichUserSubscriptionMeta([
                'username' => $username,
                'name' => $name,
                'role' => $role,
                'isSuperAdmin' => 0,
                'teacherUsername' => $teacherUsername,
                'profileImage' => $profileImage,
                'status' => $status,
                'validityType' => $validityType,
                'validityDurationLabel' => $validityDurationLabel,
                'validityExpiresAt' => $validityExpiresAt,
                'linkedCenter' => null,
            ]);

            echo json_encode(['success' => true, 'user' => $createdUser]);
            exit;
        }

        // 2b. ACTION: UPDATE USER SUBSCRIPTION / STATUS / CREDENTIALS
        if ($action === 'updateUserSubscription') {
            requireSystemAdmin($pdo);
            $username = trim((string)($body['username'] ?? ''));
            if ($username === '') {
                http_response_code(400);
                echo json_encode(['error' => 'اسم المستخدم مطلوب']);
                exit;
            }

            $existingStmt = $pdo->prepare("SELECT * FROM users WHERE username = ? LIMIT 1");
            $existingStmt->execute([$username]);
            $existing = $existingStmt->fetch();
            if (!$existing) {
                http_response_code(404);
                echo json_encode(['error' => 'المستخدم غير موجود في السيستم']);
                exit;
            }

            $fields = [];
            $params = [];

            if (isset($body['name']) && trim((string)$body['name']) !== '') {
                $fields[] = "name = ?";
                $params[] = trim((string)$body['name']);
            }
            if (isset($body['password']) && trim((string)$body['password']) !== '') {
                $fields[] = "passwordHash = ?";
                $params[] = password_hash(trim((string)$body['password']), PASSWORD_BCRYPT);
            }
            if (isset($body['teacherUsername'])) {
                $tUser = trim((string)($body['teacherUsername'] ?? ''));
                if ($tUser !== '') {
                    $chkT = $pdo->prepare("SELECT 1 FROM users WHERE username = ? AND role = 'admin'");
                    $chkT->execute([$tUser]);
                    if (!$chkT->fetchColumn()) {
                        http_response_code(400);
                        echo json_encode(['error' => 'المدرس المختار غير موجود']);
                        exit;
                    }
                    $fields[] = "teacherUsername = ?";
                    $params[] = $tUser;
                } else {
                    $fields[] = "teacherUsername = NULL";
                }
            }
            if (isset($body['profileImage'])) {
                $img = trim((string)$body['profileImage']);
                $fields[] = "profileImage = ?";
                $params[] = $img !== '' ? $img : null;
            }
            if (isset($body['status'])) {
                $st = strtoupper(trim((string)$body['status']));
                if (in_array($st, ['ACTIVE', 'SUSPENDED'], true)) {
                    $fields[] = "status = ?";
                    $params[] = $st;
                }
            }
            if (isset($body['validityType'])) {
                $vt = strtoupper(trim((string)$body['validityType']));
                if (in_array($vt, ['LIFETIME', 'TIME_LIMITED'], true)) {
                    $fields[] = "validityType = ?";
                    $params[] = $vt;
                    if ($vt === 'LIFETIME') {
                        $fields[] = "validityExpiresAt = NULL";
                        if (!isset($body['validityDurationLabel'])) {
                            $fields[] = "validityDurationLabel = ?";
                            $params[] = 'مفتوح مدى الحياة';
                        }
                    }
                }
            }
            if (isset($body['validityDurationLabel'])) {
                $lbl = trim((string)$body['validityDurationLabel']);
                $fields[] = "validityDurationLabel = ?";
                $params[] = $lbl !== '' ? $lbl : null;
            }
            if (array_key_exists('validityExpiresAt', $body) && (!isset($body['validityType']) || strtoupper(trim((string)$body['validityType'])) !== 'LIFETIME')) {
                $norm = normalizeValidityDate($body['validityExpiresAt']);
                $fields[] = "validityExpiresAt = ?";
                $params[] = $norm;
            }
            if (array_key_exists('linkedCenter', $body)) {
                $lc = trim((string)($body['linkedCenter'] ?? ''));
                $fields[] = "linkedCenter = ?";
                $params[] = $lc !== '' ? $lc : null;
            }

            if (!empty($fields)) {
                $params[] = $username;
                $sql = "UPDATE users SET " . implode(", ", $fields) . " WHERE username = ?";
                $upd = $pdo->prepare($sql);
                $upd->execute($params);
            }

            $refetch = $pdo->prepare("SELECT username, name, role, isSuperAdmin, teacherUsername, profileImage, status, validityType, validityDurationLabel, validityExpiresAt, linkedCenter, createdAt FROM users WHERE username = ? LIMIT 1");
            $refetch->execute([$username]);
            $updated = $refetch->fetch();

            echo json_encode(['success' => true, 'user' => enrichUserSubscriptionMeta($updated)]);
            exit;
        }

        // 2b-delete. ACTION: DELETE USER (teacher or assistant, never superadmin)
        if ($action === 'deleteUser') {
            requireSystemAdmin($pdo);
            $username = trim((string)($body['username'] ?? ''));
            if ($username === '') {
                http_response_code(400);
                echo json_encode(['error' => 'اسم المستخدم مطلوب']);
                exit;
            }
            $chk = $pdo->prepare("SELECT username, isSuperAdmin FROM users WHERE username = ? LIMIT 1");
            $chk->execute([$username]);
            $targetUser = $chk->fetch();
            if (!$targetUser) {
                http_response_code(404);
                echo json_encode(['error' => 'الحساب غير موجود']);
                exit;
            }
            if ((int)$targetUser['isSuperAdmin'] === 1) {
                http_response_code(403);
                echo json_encode(['error' => 'لا يمكن حذف حساب الأدمن الرئيسي']);
                exit;
            }
            $del = $pdo->prepare("DELETE FROM users WHERE username = ?");
            $del->execute([$username]);
            echo json_encode(['success' => true, 'username' => $username]);
            exit;
        }

        // 2c. ACTION: LINK USER TO CENTER (JSON handler for admin page)
        if ($action === 'linkCenter') {
            requireSystemAdmin($pdo);
            $username = trim((string)($body['username'] ?? ''));
            $center = trim((string)($body['center'] ?? ($body['linkedCenter'] ?? '')));
            if ($username === '') {
                http_response_code(400);
                echo json_encode(['error' => 'اسم المستخدم مطلوب']);
                exit;
            }
            $stmt = $pdo->prepare("UPDATE users SET linkedCenter = ? WHERE username = ?");
            $stmt->execute([$center !== '' ? $center : null, $username]);
            echo json_encode(['success' => true, 'username' => $username, 'linkedCenter' => $center !== '' ? $center : null]);
            exit;
        }

        // 2. ACTION: UPDATE USER PROFILE IMAGE
        if ($action === 'updateProfileImage') {
            $username = trim((string)($body['username'] ?? ''));
            $profileImage = isset($body['profileImage']) ? trim((string)$body['profileImage']) : '';

            if (!$username) {
                http_response_code(400);
                echo json_encode(['error' => 'اسم المستخدم مطلوب']);
                exit;
            }

            $stmt = $pdo->prepare("UPDATE users SET profileImage = ? WHERE username = ?");
            $stmt->execute([$profileImage !== '' ? $profileImage : null, $username]);

            echo json_encode(['success' => true, 'profileImage' => $profileImage]);
            exit;
        }

        // 2. ACTION: ADD YEAR
        if ($action === 'addYear') {
            $year = $body['year'] ?? '';
            if (!$year) {
                http_response_code(400);
                echo json_encode(['error' => 'السنة مطلوبة']);
                exit;
            }

            // Check if year already exists
            $stmt = $pdo->prepare("SELECT COUNT(*) FROM years WHERE year = ?");
            $stmt->execute([$year]);
            if ($stmt->fetchColumn() > 0) {
                http_response_code(400);
                echo json_encode(['error' => 'السنة الدراسية موجودة بالفعل']);
                exit;
            }

            $stmt = $pdo->prepare("INSERT INTO years (year) VALUES (?)");
            $stmt->execute([$year]);

            // Return current list of years descending
            $stmt = $pdo->query("SELECT year FROM years");
            $yearsRaw = $stmt->fetchAll();
            $years = array_column($yearsRaw, 'year');
            rsort($years);

            echo json_encode(['success' => true, 'years' => $years]);
            exit;
        }

        // 3. ACTION: ADD STUDENT
        if ($action === 'addStudent') {
            $student = $body['student'] ?? null;
            if (!$student || !isset($student['name']) || !isset($student['grade']) || !isset($student['year'])) {
                http_response_code(400);
                echo json_encode(['error' => 'بيانات الطالب غير مكتملة']);
                exit;
            }

            $gradeNum = (int)$student['grade'];
            $baseId = $gradeNum * 1000;

            // Generate auto student ID in range [baseId, baseId + 1000)
            $stmt = $pdo->prepare("SELECT id FROM students WHERE grade = ?");
            $stmt->execute([$gradeNum]);
            $ids = array_map('intval', $stmt->fetchAll(PDO::FETCH_COLUMN));

            $maxId = count($ids) > 0 ? max($ids) : ($baseId - 1);
            $generatedId = (string)($maxId + 1);

            // Double check uniqueness globally
            $stmt = $pdo->prepare("SELECT COUNT(*) FROM students WHERE id = ?");
            $stmt->execute([$generatedId]);
            if ($stmt->fetchColumn() > 0) {
                http_response_code(400);
                echo json_encode(['error' => 'حدث تضارب في أرقام الكود التلقائية، يرجى المحاولة لاحقاً']);
                exit;
            }

            $subscriptionFee = isset($student['subscriptionFee']) ? (int)$student['subscriptionFee'] : 150;

            $groupId = isset($student['groupId']) && $student['groupId'] !== '' ? (int)$student['groupId'] : null;

            // Insert Student
            $teacherUsername = isset($student['teacherUsername']) && $student['teacherUsername'] !== '' ? $student['teacherUsername'] : null;
            $stmt = $pdo->prepare("INSERT INTO students (id, name, phone, guardianPhone, grade, year, isSuspended, subscriptionFee, groupId, teacherUsername) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?)");
            $stmt->execute([
                $generatedId,
                $student['name'],
                $student['phone'] ?? '',
                $student['guardianPhone'] ?? '',
                $gradeNum,
                $student['year'],
                $subscriptionFee,
                $groupId,
                $teacherUsername
            ]);

            // Add default unpaid payments for all months for both Term 1 and Term 2
            $allMonths = ['سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر', 'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس'];
            
            $payStmt = $pdo->prepare("INSERT INTO payments (studentId, month, status, amount, term, confirmed) VALUES (?, ?, 'unpaid', ?, '1', 0)");
            foreach ($allMonths as $m) {
                $payStmt->execute([$generatedId, $m, $subscriptionFee]);
            }

            $payStmt2 = $pdo->prepare("INSERT INTO payments (studentId, month, status, amount, term, confirmed) VALUES (?, ?, 'unpaid', ?, '2', 0)");
            foreach ($allMonths as $m) {
                $payStmt2->execute([$generatedId, $m, $subscriptionFee]);
            }

            // Construct new student profile output object
            $termsData = [
                '1' => [
                    'attendance' => [],
                    'payments' => array_map(function($m) use ($subscriptionFee) { return ['month' => $m, 'status' => 'unpaid', 'amount' => $subscriptionFee, 'confirmed' => false]; }, $allMonths),
                    'materials' => [],
                    'exams' => []
                ],
                '2' => [
                    'attendance' => [],
                    'payments' => array_map(function($m) use ($subscriptionFee) { return ['month' => $m, 'status' => 'unpaid', 'amount' => $subscriptionFee, 'confirmed' => false]; }, $allMonths),
                    'materials' => [],
                    'exams' => []
                ]
            ];

            echo json_encode([
                'success' => true,
                'student' => [
                    'id' => $generatedId,
                    'name' => $student['name'],
                    'phone' => $student['phone'] ?? '',
                    'guardianPhone' => $student['guardianPhone'] ?? '',
                    'grade' => $gradeNum,
                    'year' => $student['year'],
                    'isSuspended' => false,
                    'subscriptionFee' => $subscriptionFee,
                    'groupId' => $groupId,
                    'terms' => $termsData
                ]
            ]);
            exit;
        }

        // 4. ACTION: UPDATE STUDENT
        if ($action === 'updateStudent') {
            $id = $body['id'] ?? '';
            $year = $body['year'] ?? '';
            $name = $body['name'] ?? null;
            $phone = $body['phone'] ?? null;
            $guardianPhone = $body['guardianPhone'] ?? null;
            $grade = $body['grade'] ?? null;

            $stmt = $pdo->prepare("SELECT COUNT(*) FROM students WHERE id = ? AND year = ?");
            $stmt->execute([$id, $year]);
            if ($stmt->fetchColumn() === 0) {
                http_response_code(404);
                echo json_encode(['error' => 'الطالب غير موجود']);
                exit;
            }

            // Build dynamic update set
            $updates = [];
            $params = [];
            if ($name !== null) { $updates[] = "name = ?"; $params[] = $name; }
            if ($phone !== null) { $updates[] = "phone = ?"; $params[] = $phone; }
            if ($guardianPhone !== null) { $updates[] = "guardianPhone = ?"; $params[] = $guardianPhone; }
            if ($grade !== null) { $updates[] = "grade = ?"; $params[] = (int)$grade; }
            if (array_key_exists('groupId', $body)) {
                $updates[] = "groupId = ?";
                $params[] = $body['groupId'] === '' || $body['groupId'] === null ? null : (int)$body['groupId'];
            }

            if (count($updates) > 0) {
                $params[] = $id;
                $params[] = $year;
                $sql = "UPDATE students SET " . implode(", ", $updates) . " WHERE id = ? AND year = ?";
                $stmt = $pdo->prepare($sql);
                $stmt->execute($params);
            }

            echo json_encode(['success' => true]);
            exit;
        }

        // 5. ACTION: TOGGLE SUSPENSION
        if ($action === 'toggleSuspension') {
            $studentId = $body['studentId'] ?? '';
            $year = $body['year'] ?? '';

            $stmt = $pdo->prepare("SELECT COUNT(*) FROM students WHERE id = ? AND year = ?");
            $stmt->execute([$studentId, $year]);
            if ($stmt->fetchColumn() === 0) {
                http_response_code(404);
                echo json_encode(['error' => 'الطالب غير موجود']);
                exit;
            }

            $stmt = $pdo->prepare("UPDATE students SET isSuspended = NOT isSuspended WHERE id = ? AND year = ?");
            $stmt->execute([$studentId, $year]);

            echo json_encode(['success' => true]);
            exit;
        }

        // 6. ACTION: MARK ATTENDANCE
        if ($action === 'markAttendance') {
            $studentId = $body['studentId'] ?? '';
            $date = $body['date'] ?? '';
            $status = $body['status'] ?? '';
            $notes = $body['notes'] ?? '';
            $term = $body['term'] ?? '1';

            $stmt = $pdo->prepare("INSERT INTO attendance (studentId, date, status, notes, term) VALUES (?, ?, ?, ?, ?) 
                                   ON DUPLICATE KEY UPDATE status = VALUES(status), notes = VALUES(notes)");
            $stmt->execute([$studentId, $date, $status, $notes, $term]);

            echo json_encode(['success' => true]);
            exit;
        }

        // 7. ACTION: MARK PAYMENT
        if ($action === 'markPayment') {
            $studentId = $body['studentId'] ?? '';
            $year = $body['year'] ?? '';
            $term = $body['term'] ?? '1';
            $month = $body['month'] ?? '';
            $status = $body['status'] ?? 'unpaid';
            $amount = $body['amount'] ?? 150;
            $recordedBy = $body['recordedBy'] ?? '';
            $role = $body['role'] ?? 'assistant';

            $confirmed = ($role === 'admin') ? 1 : 0;
            $paymentDate = ($status === 'paid') ? date('Y-m-d H:i:s') : null;

            // Fetch old payment status to detect status shift
            $stmt = $pdo->prepare("SELECT status FROM payments WHERE studentId = ? AND month = ? AND term = ?");
            $stmt->execute([$studentId, $month, $term]);
            $oldStatus = $stmt->fetchColumn();

            if ($oldStatus !== false) {
                $stmt = $pdo->prepare("UPDATE payments SET status = ?, amount = ?, paymentDate = ?, recordedBy = ?, confirmed = ? WHERE studentId = ? AND month = ? AND term = ?");
                $stmt->execute([$status, $amount, $paymentDate, $recordedBy, $confirmed, $studentId, $month, $term]);
            } else {
                $stmt = $pdo->prepare("INSERT INTO payments (studentId, month, status, amount, paymentDate, recordedBy, confirmed, term) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
                $stmt->execute([$studentId, $month, $status, $amount, $paymentDate, $recordedBy, $confirmed, $term]);
            }

            // Create Financial Transaction Log on "unpaid -> paid" transition
            if ($status === 'paid' && $oldStatus !== 'paid') {
                // Fetch student name
                $stmt = $pdo->prepare("SELECT name FROM students WHERE id = ? AND year = ?");
                $stmt->execute([$studentId, $year]);
                $studentName = $stmt->fetchColumn();

                $logId = 'tx-' . round(microtime(true) * 1000) . '-' . substr(md5(uniqid(rand(), true)), 0, 9);
                $logStatus = $confirmed ? 'received' : 'pending';
                $receivedDate = $confirmed ? date('Y-m-d H:i:s') : null;

                $stmt = $pdo->prepare("INSERT INTO financial_logs (id, studentId, studentName, type, itemName, amount, recordedBy, recordedAt, status, receivedAt, term) VALUES (?, ?, ?, 'subscription', ?, ?, ?, ?, ?, ?, ?)");
                $stmt->execute([
                    $logId, $studentId, $studentName, $month, $amount, $recordedBy, date('Y-m-d H:i:s'), $logStatus, $receivedDate, $term
                ]);
            }

            // Remove from Financial logs on "paid -> unpaid" transition
            if ($status !== 'paid' && $oldStatus === 'paid') {
                $stmt = $pdo->prepare("DELETE FROM financial_logs WHERE studentId = ? AND type = 'subscription' AND itemName = ? AND term = ?");
                $stmt->execute([$studentId, $month, $term]);
            }

            echo json_encode(['success' => true]);
            exit;
        }

        // 8. ACTION: MARK MATERIAL (Booklet/Material Payment)
        if ($action === 'markMaterial') {
            $studentId = $body['studentId'] ?? '';
            $year = $body['year'] ?? '';
            $term = $body['term'] ?? '1';
            $materialId = $body['materialId'] ?? '';
            $materialName = $body['materialName'] ?? '';
            $status = $body['status'] ?? 'unpaid';
            $price = $body['price'] ?? 50;
            $recordedBy = $body['recordedBy'] ?? '';
            $role = $body['role'] ?? 'assistant';

            $confirmed = ($role === 'admin') ? 1 : 0;
            $paymentDate = ($status === 'paid') ? date('Y-m-d H:i:s') : null;

            // Fetch old material status to detect status shift
            $stmt = $pdo->prepare("SELECT status FROM materials WHERE id = ?");
            $stmt->execute([$materialId]);
            $oldStatus = $stmt->fetchColumn();

            if ($oldStatus !== false) {
                $stmt = $pdo->prepare("UPDATE materials SET status = ?, price = ?, paymentDate = ?, recordedBy = ?, confirmed = ? WHERE id = ?");
                $stmt->execute([$status, $price, $paymentDate, $recordedBy, $confirmed, $materialId]);
            } else {
                $stmt = $pdo->prepare("INSERT INTO materials (id, studentId, name, status, price, paymentDate, recordedBy, confirmed, term) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)");
                $stmt->execute([$materialId, $studentId, $materialName, $status, $price, $paymentDate, $recordedBy, $confirmed, $term]);
            }

            // Create Financial Transaction Log on "unpaid -> paid" transition
            if ($status === 'paid' && $oldStatus !== 'paid') {
                // Fetch student name
                $stmt = $pdo->prepare("SELECT name FROM students WHERE id = ? AND year = ?");
                $stmt->execute([$studentId, $year]);
                $studentName = $stmt->fetchColumn();

                $logId = 'tx-' . round(microtime(true) * 1000) . '-' . substr(md5(uniqid(rand(), true)), 0, 9);
                $logStatus = $confirmed ? 'received' : 'pending';
                $receivedDate = $confirmed ? date('Y-m-d H:i:s') : null;

                $stmt = $pdo->prepare("INSERT INTO financial_logs (id, studentId, studentName, type, itemName, amount, recordedBy, recordedAt, status, receivedAt, term) VALUES (?, ?, ?, 'material', ?, ?, ?, ?, ?, ?, ?)");
                $stmt->execute([
                    $logId, $studentId, $studentName, $materialName, $price, $recordedBy, date('Y-m-d H:i:s'), $logStatus, $receivedDate, $term
                ]);
            }

            // Remove from Financial logs on "paid -> unpaid" transition
            if ($status !== 'paid' && $oldStatus === 'paid') {
                $stmt = $pdo->prepare("DELETE FROM financial_logs WHERE studentId = ? AND type = 'material' AND itemName = ? AND term = ?");
                $stmt->execute([$studentId, $materialName, $term]);
            }

            echo json_encode(['success' => true]);
            exit;
        }

        // 9. ACTION: ADD EXAM
        if ($action === 'addExam') {
            // Check if exam is nested or flat
            $exam = $body['exam'] ?? null;
            if (!$exam) {
                // If it is flat, use the $body itself
                $exam = $body;
            }

            // Auto-generate id if not set
            if (!isset($exam['id']) || $exam['id'] === '') {
                $exam['id'] = 'exam-' . round(microtime(true) * 1000) . '-' . substr(md5(uniqid(rand(), true)), 0, 6);
            }

            if (!isset($exam['name']) || !isset($exam['grade']) || !isset($exam['maxScore']) || !isset($exam['date']) || !isset($exam['year']) || !isset($exam['term'])) {
                http_response_code(400);
                echo json_encode(['error' => 'بيانات الامتحان غير مكتملة']);
                exit;
            }

            $groupId = isset($exam['groupId']) && $exam['groupId'] !== '' && $exam['groupId'] !== null ? (int)$exam['groupId'] : null;
            $teacherUsername = isset($exam['teacherUsername']) && $exam['teacherUsername'] !== '' ? $exam['teacherUsername'] : null;
            $stmt = $pdo->prepare("INSERT INTO exams (id, name, grade, groupId, maxScore, date, year, term, teacherUsername) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)");
            $stmt->execute([
                $exam['id'],
                $exam['name'],
                (int)$exam['grade'],
                $groupId,
                (int)$exam['maxScore'],
                $exam['date'],
                $exam['year'],
                $exam['term'],
                $teacherUsername
            ]);

            echo json_encode(['success' => true]);
            exit;
        }

        // 10. ACTION: ENTER EXAM SCORES
        if ($action === 'enterExamScores') {
            $examId = $body['examId'] ?? '';
            $scores = $body['scores'] ?? []; // Map of { studentId: score }

            $stmt = $pdo->prepare("INSERT INTO exam_scores (studentId, examId, score) VALUES (?, ?, ?) 
                                   ON DUPLICATE KEY UPDATE score = VALUES(score)");
            foreach ($scores as $sId => $scoreVal) {
                $stmt->execute([$sId, $examId, (int)$scoreVal]);
            }

            echo json_encode(['success' => true]);
            exit;
        }

        // 11. ACTION: ROLLOVER YEAR (Promotion)
        if ($action === 'rolloverYear') {
            $fromYear = $body['fromYear'] ?? '';
            $toYear = $body['toYear'] ?? '';

            if (!$fromYear || !$toYear) {
                http_response_code(400);
                echo json_encode(['error' => 'السنوات المطلوبة غير محددة']);
                exit;
            }

            // Ensure toYear exists in years table
            $stmt = $pdo->prepare("INSERT IGNORE INTO years (year) VALUES (?)");
            $stmt->execute([$toYear]);

            // Fetch students from fromYear
            $stmt = $pdo->prepare("SELECT * FROM students WHERE year = ?");
            $stmt->execute([$fromYear]);
            $studentsToRollover = $stmt->fetchAll();

            foreach ($studentsToRollover as $student) {
                $oldGrade = (int)$student['grade'];
                if ($oldGrade === 3) {
                    continue; // Grade 3 students graduate and do not rollover
                }
                $newGrade = $oldGrade + 1;
                $baseId = $newGrade * 1000;

                // Generate new ID for student in the new grade range
                $stmtId = $pdo->prepare("SELECT id FROM students WHERE grade = ?");
                $stmtId->execute([$newGrade]);
                $ids = array_map('intval', $stmtId->fetchAll(PDO::FETCH_COLUMN));

                $maxId = count($ids) > 0 ? max($ids) : ($baseId - 1);
                $newId = (string)($maxId + 1);

                $subscriptionFee = isset($student['subscriptionFee']) ? (int)$student['subscriptionFee'] : 150;

                // Insert into students table for toYear
                $stmtInsert = $pdo->prepare("INSERT INTO students (id, name, phone, guardianPhone, grade, year, isSuspended, subscriptionFee) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
                $stmtInsert->execute([
                    $newId,
                    $student['name'],
                    $student['phone'],
                    $student['guardianPhone'],
                    $newGrade,
                    $toYear,
                    $student['isSuspended'],
                    $subscriptionFee
                ]);

                // Create default unpaid payments for rolled over students
                $allMonths = ['سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر', 'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس'];
                
                $payStmt = $pdo->prepare("INSERT INTO payments (studentId, month, status, amount, term, confirmed) VALUES (?, ?, 'unpaid', ?, '1', 0)");
                foreach ($allMonths as $m) {
                    $payStmt->execute([$newId, $m, $subscriptionFee]);
                }

                $payStmt2 = $pdo->prepare("INSERT INTO payments (studentId, month, status, amount, term, confirmed) VALUES (?, ?, 'unpaid', ?, '2', 0)");
                foreach ($allMonths as $m) {
                    $payStmt2->execute([$newId, $m, $subscriptionFee]);
                }
            }

            echo json_encode(['success' => true]);
            exit;
        }

        // 12. ACTION: CONFIRM FINANCIALS (Admin acceptance validation)
        if ($action === 'confirmFinancials') {
            $role = $body['role'] ?? '';

            if ($role !== 'admin') {
                http_response_code(403);
                echo json_encode(['error' => 'غير مصرح للقيام بهذا الإجراء']);
                exit;
            }

            $transactionIds = [];
            if (isset($body['transactionIds']) && is_array($body['transactionIds'])) {
                $transactionIds = $body['transactionIds'];
            } else if (isset($body['logId']) && $body['logId'] !== '') {
                $transactionIds = [$body['logId']];
            }

            if (empty($transactionIds)) {
                http_response_code(400);
                echo json_encode(['error' => 'المعاملة غير محددة']);
                exit;
            }

            foreach ($transactionIds as $logId) {
                // Fetch transaction details
                $stmt = $pdo->prepare("SELECT * FROM financial_logs WHERE id = ?");
                $stmt->execute([$logId]);
                $log = $stmt->fetch();

                if (!$log) {
                    continue; // Skip if not found
                }

                // Update log validation status
                $stmt = $pdo->prepare("UPDATE financial_logs SET status = 'received', receivedAt = ? WHERE id = ?");
                $stmt->execute([date('Y-m-d H:i:s'), $logId]);

                // Propagate confirmation back to payments or materials
                if ($log['type'] === 'subscription') {
                    $term = $log['term'];
                    $stmt = $pdo->prepare("UPDATE payments SET confirmed = 1 WHERE studentId = ? AND month = ? AND term = ?");
                    $stmt->execute([$log['studentId'], $log['itemName'], $term]);
                } else if ($log['type'] === 'material') {
                    $stmt = $pdo->prepare("UPDATE materials SET confirmed = 1 WHERE studentId = ? AND name = ?");
                    $stmt->execute([$log['studentId'], $log['itemName']]);
                }
            }

            echo json_encode(['success' => true]);
            exit;
        }

        // 13. ACTION: PARENT QUERY (Student Lookup Portal)
        if ($action === 'parentQuery') {
            $studentId = $body['studentId'] ?? '';
            $teacherUsername = isset($body['teacherUsername']) && trim((string)$body['teacherUsername']) !== '' ? trim((string)$body['teacherUsername']) : null;

            if (!$studentId) {
                http_response_code(400);
                echo json_encode(['error' => 'كود الطالب مطلوب']);
                exit;
            }

            // Fetch student
            $stmt = $pdo->prepare("SELECT * FROM students WHERE id = ?");
            $stmt->execute([$studentId]);
            $student = $stmt->fetch();

            if (!$student) {
                http_response_code(404);
                echo json_encode(['error' => 'كود الطالب غير صحيح أو غير مسجل في أكاديمية مستر محمد حامد']);
                exit;
            }

            if ($teacherUsername && (!empty($student['teacherUsername']) && $student['teacherUsername'] !== $teacherUsername)) {
                http_response_code(403);
                echo json_encode(['error' => 'هذا الطالب لا ينتمي إلى هذا المعلم']);
                exit;
            }

            $teacherInfo = null;
            if (!empty($student['teacherUsername'])) {
                $teacherStmt = $pdo->prepare("SELECT username, name, role, teacherUsername, profileImage FROM users WHERE username = ?");
                $teacherStmt->execute([$student['teacherUsername']]);
                $teacherInfo = $teacherStmt->fetch();
            }

            $sId = $student['id'];
            $student['grade'] = (int)$student['grade'];
            $student['isSuspended'] = (bool)$student['isSuspended'];

            // Fetch student attendance
            $stmt = $pdo->prepare("SELECT * FROM attendance WHERE studentId = ?");
            $stmt->execute([$sId]);
            $attList = $stmt->fetchAll();
            $attendanceGrouped = ['1' => [], '2' => []];
            foreach ($attList as $att) {
                $term = $att['term'];
                unset($att['studentId'], $att['term']);
                $attendanceGrouped[$term][] = $att;
            }

            // Fetch student payments
            $stmt = $pdo->prepare("SELECT * FROM payments WHERE studentId = ?");
            $stmt->execute([$sId]);
            $payList = $stmt->fetchAll();
            $paymentsGrouped = ['1' => [], '2' => []];
            foreach ($payList as $pay) {
                $term = $pay['term'];
                $pay['amount'] = (int)$pay['amount'];
                $pay['confirmed'] = (bool)$pay['confirmed'];
                unset($pay['studentId'], $pay['term']);
                $paymentsGrouped[$term][] = $pay;
            }

            // Fetch student materials
            $stmt = $pdo->prepare("SELECT * FROM materials WHERE studentId = ?");
            $stmt->execute([$sId]);
            $matList = $stmt->fetchAll();
            $materialsGrouped = ['1' => [], '2' => []];
            foreach ($matList as $mat) {
                $term = $mat['term'];
                $mat['price'] = (int)$mat['price'];
                $mat['confirmed'] = (bool)$mat['confirmed'];
                unset($mat['studentId'], $mat['term']);
                $materialsGrouped[$term][] = $mat;
            }

            // Fetch student scores joined with exams
            $stmt = $pdo->prepare("SELECT es.examId, es.score, e.term FROM exam_scores es JOIN exams e ON es.examId = e.id WHERE es.studentId = ?");
            $stmt->execute([$sId]);
            $scoresList = $stmt->fetchAll();
            $scoresGrouped = ['1' => [], '2' => []];
            foreach ($scoresList as $sc) {
                $term = $sc['term'];
                $sc['score'] = (int)$sc['score'];
                unset($sc['term']);
                $scoresGrouped[$term][] = $sc;
            }

            // Fetch homework submissions for this student
            $stmt = $pdo->prepare("SELECT * FROM homework_submissions WHERE studentId = ? ORDER BY createdAt DESC");
            $stmt->execute([$sId]);
            $submissions = $stmt->fetchAll();
            foreach ($submissions as &$sub) {
                $sub['score'] = $sub['score'] !== null ? (int)$sub['score'] : null;
                $sub['questionCount'] = (int)$sub['questionCount'];
            }
            unset($sub);

            // Fetch teacher homework list and scope into student's teacher
            $hwList = [];
            $teacherScope = $student['teacherUsername'] ?? '';
            if ($teacherScope !== '') {
                $hwStmt = $pdo->prepare("SELECT * FROM homeworks WHERE teacherUsername = ? ORDER BY createdAt DESC");
                $hwStmt->execute([$teacherScope]);
                $hwList = $hwStmt->fetchAll();
            } else {
                $hwStmt = $pdo->query("SELECT * FROM homeworks ORDER BY createdAt DESC");
                $hwList = $hwStmt->fetchAll();
            }

            foreach ($hwList as &$hw) {
                $hw['groupId'] = !empty($hw['groupId']) ? (int)$hw['groupId'] : null;
            }
            unset($hw);

            // Construct terms structure
            $student['terms'] = [
                '1' => [
                    'attendance' => $attendanceGrouped['1'],
                    'payments' => $paymentsGrouped['1'],
                    'materials' => $materialsGrouped['1'],
                    'exams' => $scoresGrouped['1']
                ],
                '2' => [
                    'attendance' => $attendanceGrouped['2'],
                    'payments' => $paymentsGrouped['2'],
                    'materials' => $materialsGrouped['2'],
                    'exams' => $scoresGrouped['2']
                ]
            ];

            // Fetch exams for this student's grade and year
            $stmt = $pdo->prepare("SELECT * FROM exams WHERE grade = ? AND year = ?");
            $stmt->execute([$student['grade'], $student['year']]);
            $examsRaw = $stmt->fetchAll();
            $exams = [];
            foreach ($examsRaw as $ex) {
                $ex['grade'] = (int)$ex['grade'];
                $ex['maxScore'] = (int)$ex['maxScore'];
                $exams[] = $ex;
            }

            // Fetch Groups
            $stmt = $pdo->query("SELECT * FROM `groups`");
            $groupsRaw = $stmt->fetchAll();
            $groups = [];
            foreach ($groupsRaw as $g) {
                $g['id'] = (int)$g['id'];
                $g['grade'] = (int)$g['grade'];
                $groups[] = $g;
            }

            echo json_encode([
                'success' => true,
                'student' => $student,
                'exams' => $exams,
                'groups' => $groups,
                'teacher' => $teacherInfo,
                'homeworks' => $hwList,
                'homeworkSubmissions' => $submissions
            ]);
            exit;
        }

        // 14. ACTION: ADD GROUP
        if ($action === 'addGroup') {
            $name = $body['name'] ?? '';
            $time = $body['time'] ?? '';
            $grade = (int)($body['grade'] ?? 1);
            $year = $body['year'] ?? '';
            $days = isset($body['days']) ? trim((string)$body['days']) : '';
            $teacherUsername = isset($body['teacherUsername']) && $body['teacherUsername'] !== '' ? $body['teacherUsername'] : null;

            if (!$name || !$time || !$year || !$days) {
                http_response_code(400);
                echo json_encode(['error' => 'بيانات المجموعة غير مكتملة']);
                exit;
            }

            $stmt = $pdo->prepare("INSERT INTO `groups` (name, time, grade, year, days, teacherUsername) VALUES (?, ?, ?, ?, ?, ?)");
            $stmt->execute([$name, $time, $grade, $year, $days, $teacherUsername]);

            echo json_encode(['success' => true]);
            exit;
        }

        // 15. ACTION: DELETE GROUP
        if ($action === 'deleteGroup') {
            $id = (int)($body['id'] ?? 0);
            if (!$id) {
                http_response_code(400);
                echo json_encode(['error' => 'معرف المجموعة مطلوب']);
                exit;
            }

            $stmt = $pdo->prepare("DELETE FROM `groups` WHERE id = ?");
            $stmt->execute([$id]);

            echo json_encode(['success' => true]);
            exit;
        }

        // 16. ACTION: UPDATE STUDENT GROUP
        if ($action === 'updateStudentGroup') {
            $studentId = $body['studentId'] ?? '';
            $groupId = isset($body['groupId']) && $body['groupId'] !== '' ? (int)$body['groupId'] : null;

            $stmt = $pdo->prepare("UPDATE students SET groupId = ? WHERE id = ?");
            $stmt->execute([$groupId, $studentId]);

            echo json_encode(['success' => true]);
            exit;
        }

        // Action not recognized
        http_response_code(400);
        echo json_encode(['error' => 'Action not recognized']);

    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => $e->getMessage()]);
    }
}
