-- Active: 1797085378778@@127.0.0.1@3306@rightguidedb

USE rightGuideDB;
-- =====================================================
-- 1. INSERT LEARNING TOPICS
-- =====================================================

INSERT IGNORE INTO learningTopics (topicName, description)
VALUES
('JavaScript', 'Learning resources for JavaScript programming.'),
('Python', 'Learning resources for Python programming.'),
('Java', 'Learning resources for Java programming.'),
('HTML & CSS', 'Learning resources for HTML and CSS web development.'),
('PHP', 'Learning resources for PHP backend development.'),
('SQL', 'Learning resources for SQL and database management.');

-- =====================================================
-- 2. INSERT RESOURCE CATEGORIES
-- =====================================================

INSERT IGNORE INTO resourceCategories (categoryName, description)
VALUES
('Official Documentation', 'Official documentation and learning guides.'),
('Interactive Learning', 'Interactive lessons and practical exercises.'),
('YouTube Channel', 'Educational YouTube channels.'),
('Online Course', 'Structured online courses and specializations.'),
('Tutorial Website', 'Web-based tutorials and learning materials.');

-- =====================================================
-- 3. TEMPORARY TABLE FOR THE 18 HOMEPAGE RESOURCES
-- =====================================================

CREATE TEMPORARY TABLE homepage_resource_seed (
    topicName VARCHAR(120) NOT NULL,
    categoryName VARCHAR(100) NOT NULL,
    title VARCHAR(255) NOT NULL,
    resourceUrl VARCHAR(2048) NOT NULL,
    description TEXT NOT NULL,
    content TEXT NOT NULL,
    resourceType ENUM('youtube_channel', 'website', 'other') NOT NULL,
    accessType ENUM('free', 'paid') NOT NULL,
    accessDescription VARCHAR(150) NOT NULL,
    certificateStatus ENUM('available', 'unavailable') NOT NULL
);

INSERT INTO homepage_resource_seed
(topicName, categoryName, title, resourceUrl, description, content,
 resourceType, accessType, accessDescription, certificateStatus)
VALUES

-- JAVASCRIPT

('JavaScript', 'Official Documentation',
 'MDN JavaScript Guide',
 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide',
 'A detailed guide to JavaScript values, control flow, functions, objects, classes, and modules.',
 'Use it as a dependable reference while building browser or server-side projects.',
 'website', 'free', 'Free', 'unavailable'),

('JavaScript', 'Interactive Learning',
 'freeCodeCamp: JavaScript Algorithms and Data Structures',
 'https://www.freecodecamp.org/learn/javascript-algorithms-and-data-structures-v8/',
 'Interactive lessons and projects covering JavaScript fundamentals, data structures, and algorithms.',
 'Self-paced practice culminates in certification projects.',
 'website', 'free', 'Free', 'available'),

('JavaScript', 'YouTube Channel',
 'The Net Ninja — JavaScript',
 'https://www.youtube.com/@NetNinja',
 'A tutorial channel with focused JavaScript series for learners building their web development basics.',
 'Video lessons cover core syntax, DOM interactions, and practical frontend projects.',
 'youtube_channel', 'free', 'Free to watch', 'unavailable'),

-- PYTHON

('Python', 'Official Documentation',
 'The Python Tutorial',
 'https://docs.python.org/3/tutorial/',
 'The official Python tutorial introduces the language through examples and concise explanations.',
 'Covers core syntax, data structures, modules, errors, classes, and the standard library.',
 'website', 'free', 'Free', 'unavailable'),

('Python', 'Interactive Learning',
 'freeCodeCamp: Scientific Computing with Python',
 'https://www.freecodecamp.org/learn/scientific-computing-with-python/',
 'Hands-on Python lessons for programming fundamentals, scripting, and scientific computing.',
 'Includes practice projects and a completion certification path.',
 'website', 'free', 'Free', 'available'),

('Python', 'YouTube Channel',
 'Corey Schafer',
 'https://www.youtube.com/@coreyms',
 'Carefully paced Python tutorials that explain core language features and common tools.',
 'Video series include Python fundamentals, object-oriented programming, and practical libraries.',
 'youtube_channel', 'free', 'Free to watch', 'unavailable'),

-- JAVA

('Java', 'Official Documentation',
 'dev.java: Learn Java',
 'https://dev.java/learn/',
 'The official Java learning hub provides guided introductions to the language and its platform.',
 'Explore language basics, object-oriented programming, and modern Java features.',
 'website', 'free', 'Free', 'unavailable'),

('Java', 'Online Course',
 'Coursera: Java Programming and Software Engineering Fundamentals',
 'https://www.coursera.org/specializations/java-programming',
 'A structured Java specialization from Duke University, designed around programming exercises.',
 'Audit availability and certificate options depend on the provider''s current enrollment terms.',
 'website', 'free', 'Free audit; paid certificate', 'available'),

('Java', 'YouTube Channel',
 'Amigoscode',
 'https://www.youtube.com/@amigoscode',
 'Java and Spring tutorials aimed at learners who want to build practical backend applications.',
 'Follow project walkthroughs covering Java, APIs, databases, and server-side development.',
 'youtube_channel', 'free', 'Free to watch', 'unavailable'),

-- HTML & CSS

('HTML & CSS', 'Official Documentation',
 'MDN: Learn web development',
 'https://developer.mozilla.org/en-US/docs/Learn_web_development',
 'A guided path for learning HTML structure, CSS styling, and essential browser skills.',
 'Includes practical articles, examples, and exercises for building accessible web pages.',
 'website', 'free', 'Free', 'unavailable'),

('HTML & CSS', 'Interactive Learning',
 'freeCodeCamp: Responsive Web Design',
 'https://www.freecodecamp.org/learn/2022/responsive-web-design/',
 'Project-based lessons in semantic HTML, CSS, responsive layouts, and accessibility basics.',
 'Complete the required projects to earn the free certification.',
 'website', 'free', 'Free', 'available'),

('HTML & CSS', 'YouTube Channel',
 'Kevin Powell',
 'https://www.youtube.com/@KevinPowell',
 'A CSS-focused channel that helps learners understand responsive layouts and modern styling techniques.',
 'Short lessons and project builds cover practical CSS patterns and accessible interfaces.',
 'youtube_channel', 'free', 'Free to watch', 'unavailable'),

-- PHP

('PHP', 'Official Documentation',
 'PHP Manual',
 'https://www.php.net/manual/en/',
 'The official PHP manual documents the language, built-in functions, and runtime features.',
 'Useful as a reference for syntax, types, security considerations, and standard libraries.',
 'website', 'free', 'Free', 'unavailable'),

('PHP', 'Tutorial Website',
 'W3Schools: PHP Tutorial',
 'https://www.w3schools.com/php/',
 'A beginner-oriented PHP tutorial with short explanations and browser-based examples.',
 'Covers variables, forms, arrays, database basics, and practical server-side patterns.',
 'website', 'free', 'Free lessons; paid exam option', 'available'),

('PHP', 'YouTube Channel',
 'Codecourse',
 'https://www.youtube.com/@codecourse',
 'A developer channel with PHP lessons focused on building web applications and backend features.',
 'Browse tutorials on PHP fundamentals, application patterns, and common web development tools.',
 'youtube_channel', 'free', 'Free videos; some paid courses', 'unavailable'),

-- SQL

('SQL', 'Interactive Learning',
 'SQLBolt',
 'https://sqlbolt.com/',
 'Short interactive lessons introduce SQL through queries you can run as you learn.',
 'Practice selecting, filtering, joining, and modifying relational data.',
 'website', 'free', 'Free', 'unavailable'),

('SQL', 'Interactive Learning',
 'freeCodeCamp: Relational Database',
 'https://www.freecodecamp.org/learn/relational-database/',
 'A practical curriculum focused on PostgreSQL, the command line, and relational data concepts.',
 'Build database projects and complete the certification requirements at your own pace.',
 'website', 'free', 'Free', 'available'),

('SQL', 'YouTube Channel',
 'Alex The Analyst',
 'https://www.youtube.com/@AlexTheAnalyst',
 'A data analytics channel that introduces SQL as a practical tool for working with datasets.',
 'Lessons include SQL queries, portfolio projects, and other data analyst skills.',
 'youtube_channel', 'free', 'Free to watch', 'unavailable');

-- =====================================================
-- 4. INSERT RESOURCES INTO THE REAL TABLE
-- Only insert resources whose URL does not already exist.
-- All initial resources are published for homepage display.
-- =====================================================

INSERT INTO resources (
    categoryId,
    topicId,
    title,
    description,
    content,
    resourceUrl,
    resourceType,
    accessType,
    accessDescription,
    certificateStatus,
    resourceStatus,
    isFeatured
)
SELECT
    c.categoryId,
    t.topicId,
    s.title,
    s.description,
    s.content,
    s.resourceUrl,
    s.resourceType,
    s.accessType,
    s.accessDescription,
    s.certificateStatus,
    'published',
    FALSE
FROM homepage_resource_seed AS s
JOIN learningTopics AS t
    ON t.topicName = s.topicName
JOIN resourceCategories AS c
    ON c.categoryName = s.categoryName
WHERE NOT EXISTS (
    SELECT 1
    FROM resources AS existing
    WHERE existing.resourceUrl = s.resourceUrl
);

-- =====================================================
-- 5. REMOVE TEMPORARY TABLE
-- =====================================================

DROP TEMPORARY TABLE homepage_resource_seed;

-- =====================================================
-- 6. VERIFY THE INSERTED DATA
-- =====================================================

SELECT
    r.resourceId,
    r.title,
    t.topicName,
    c.categoryName,
    r.resourceType,
    r.accessDescription,
    r.resourceStatus
FROM resources AS r
JOIN learningTopics AS t
    ON r.topicId = t.topicId
JOIN resourceCategories AS c
    ON r.categoryId = c.categoryId
ORDER BY t.topicId, r.resourceId;


USE rightGuideDB;

SELECT COUNT(*) AS totalResources
FROM resources
WHERE resourceUrl IN (
    'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide',
    'https://www.freecodecamp.org/learn/javascript-algorithms-and-data-structures-v8/',
    'https://www.youtube.com/@NetNinja',
    'https://docs.python.org/3/tutorial/',
    'https://www.freecodecamp.org/learn/scientific-computing-with-python/',
    'https://www.youtube.com/@coreyms',
    'https://dev.java/learn/',
    'https://www.coursera.org/specializations/java-programming',
    'https://www.youtube.com/@amigoscode',
    'https://developer.mozilla.org/en-US/docs/Learn_web_development',
    'https://www.freecodecamp.org/learn/2022/responsive-web-design/',
    'https://www.youtube.com/@KevinPowell',
    'https://www.php.net/manual/en/',
    'https://www.w3schools.com/php/',
    'https://www.youtube.com/@codecourse',
    'https://sqlbolt.com/',
    'https://www.freecodecamp.org/learn/relational-database/',
    'https://www.youtube.com/@AlexTheAnalyst'
);