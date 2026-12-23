# RightGuide
### Community-Driven Career Navigation Platform

**A collaborative software engineering project designed to help students and technology learners discover, evaluate, and share quality learning resources.**

[![PHP](https://img.shields.io/badge/PHP-8.1%2B-777BB4?logo=php&logoColor=white)](https://www.php.net/)
[![MySQL](https://img.shields.io/badge/MySQL-8.0%2B-4479A1?logo=mysql&logoColor=white)](https://www.mysql.com/)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES6-F7DF1E?logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![Architecture](https://img.shields.io/badge/Architecture-MVC-blue)]()

---

## 1. Project Overview

RightGuide is a web-based, community-driven career navigation platform developed as a university Software Engineering team project.

The platform addresses the challenge students and technology learners face when identifying reliable learning resources and navigating their technology learning journeys.

RightGuide provides a centralized environment where users can discover learning materials, recommend resources, participate in community voting, explore technology topics, and access additional platform services.

The system combines community participation with administrative oversight to support resource quality, platform management, and sustainable content promotion.

## 2. Project Objectives

The project aims to:

- Provide a centralized platform for discovering technology learning resources.
- Encourage community participation through resource recommendations and voting.
- Organize learning materials according to technology topics and resource categories.
- Support user accounts and role-based platform access.
- Provide administrative mechanisms for managing platform activities.
- Introduce a resource promotion and payment verification workflow.
- Improve access to learning opportunities for students and technology enthusiasts.

## 3. Core Features

### 3.1 Resource Discovery
- Browse learning resources by technology and category.
- Explore websites, YouTube channels, and other learning materials.
- View resource information, access types, and certification availability.
- Search and filter available resources.

### 3.2 Community Participation
- Submit learning resource recommendations.
- Support resource evaluation through voting.
- Allow guest and registered-user participation where supported.
- Submit suggestions for additional learning topics.

### 3.3 User and Role Management
- User registration and authentication.
- User profile management.
- Role-based access control.
- Staff account management and administrative operations.

### 3.4 Promotion Management
- Promotion package management.
- Promotion request submission.
- Payment evidence uploads.
- Payment verification workflows.
- Promotion placement management.

### 3.5 Administration and Support
- Resource and platform management.
- Announcements and notifications.
- Support tickets and messaging.
- Administrative monitoring and management functionality.

## 4. System Architecture

RightGuide follows the **Model-View-Controller (MVC)** architectural pattern.

The architecture separates application responsibilities into three primary layers:

| Layer | Responsibility |
|---|---|
| Model | Database operations, data retrieval, and business data management. |
| View | User interface presentation using HTML, CSS, and JavaScript. |
| Controller | Request handling, application logic, validation, and coordination between models and views. |

The backend uses PHP and PDO for database communication, while MySQL manages persistent application data.

The frontend uses native HTML5, CSS3, and JavaScript without requiring a frontend framework.

## 5. Technology Stack

| Area | Technologies |
|---|---|
| Frontend | HTML5, CSS3, JavaScript (ES6) |
| Backend | PHP 8.x |
| Architecture | MVC |
| Database | MySQL 8.0.16+ |
| Database Access | PHP PDO |
| Email Integration | PHPMailer, Gmail SMTP |
| Dependency Management | Composer |
| Development Server | PHP Built-in Development Server |
| Version Control | Git and GitHub |
| Development Environment | Visual Studio Code |

## 6. Repository Structure

```text
Community-Driven-Career-Navigation-Platform/
│
├── backend/
│   ├── config/
│   ├── Controllers/
│   ├── Core/
│   ├── Middleware/
│   ├── Models/
│   ├── routes/
│   └── Services/
│
├── database/
│   ├── schema.sql
│   └── rightGuideDB_structure_check.sql
│
├── docs/
│
├── frontend/
│   ├── assets/
│   ├── components/
│   ├── css/
│   ├── js/
│   ├── pages/
│   └── index.html
│
├── public/
│   ├── index.php
│   └── uploads/
│
├── router.php
├── start-project.bat
├── composer.json
├── composer.lock
├── .gitignore
├── LICENCE
└── README.md
```

## 7. Installation and Setup Guide

Follow these instructions to configure and run RightGuide in a local development environment.

### 7.1 Prerequisites

Install the following software:

1. PHP 8.1 or newer.
2. MySQL 8.0.16 or newer.
3. Composer.
4. Git (if cloning the repository).
5. A modern web browser.

Ensure PHP has the PDO MySQL extension enabled.

### 7.2 Obtain the Source Code

Clone the repository:

```bash
git clone https://github.com/minasemengesha/Community-Driven-Career-Navigation-Platform.git
```

Navigate to the project directory:

```bash
cd Community-Driven-Career-Navigation-Platform
```

Alternatively, download and extract the repository archive.

### 7.3 Install Backend Dependencies

From the project root, execute:

```bash
composer install
```

Composer installs the dependencies specified in `composer.lock`, including PHPMailer.

### 7.4 Configure the Database

Start your MySQL server.

Create the database and its tables by importing the provided schema from the project root:

```cmd
mysql -u root -p < database/schema.sql
```

Alternatively, import `database/schema.sql` through phpMyAdmin.

The schema creates the `rightGuideDB` database and the required tables.

**Important:** This is a fresh-install procedure. Do not import the schema over an existing populated database. The schema creates database structure but does not automatically create an administrator account or populate all demonstration resources.

### 7.5 Configure Database Credentials

Database configuration is managed through:

`backend/config/database.php`

The application reads these environment variables:

| Variable | Default Value |
|---|---|
| DB_HOST | 127.0.0.1 |
| DB_PORT | 3306 |
| DB_NAME | rightGuideDB |
| DB_USER | root |
| DB_PASS | Empty |

Update the environment variables when your local MySQL credentials differ from the defaults.

### 7.6 Configure Email Services

RightGuide uses Gmail SMTP through PHPMailer for email-related functionality.

Configuration file:

`backend/config/mail.php`

Required environment variables:

- `MAIL_USERNAME` — Gmail account used for sending email.
- `MAIL_PASSWORD` — Gmail App Password.

SMTP settings:

| Setting | Value |
|---|---|
| SMTP Host | smtp.gmail.com |
| SMTP Port | 587 |
| Authentication | Required |
| Encryption | STARTTLS |

For Windows CMD, configure the variables in the terminal before launching the application:

```cmd
set "MAIL_USERNAME=your-email@gmail.com"
set "MAIL_PASSWORD=your-gmail-app-password"
```

Use a Gmail App Password rather than your normal Gmail password.

Never commit real credentials to the repository.

### 7.7 Launch the Application

The project includes a Windows startup script:

```cmd
start-project.bat
```

The script requests the MySQL password and starts the local PHP development server.

Alternatively, run the server manually:

```cmd
php -S localhost:8000 -t . router.php
```

If PHP is not configured in your system PATH, use its full executable path:

```cmd
"C:\DevTools\php\php.exe" -S localhost:8000 -t . router.php
```

### 7.8 Access the Application

After the server starts, open:

**Application Homepage**

http://localhost:8000/

**Resources API**

http://localhost:8000/api/resources

The application should now be accessible through your browser.

## 8. Database and Configuration Notes

- The database schema is maintained in `database/schema.sql`.
- `database/rightGuideDB_structure_check.sql` is a structure-only database backup, not a complete data backup.
- Database credentials are configurable through environment variables.
- User-uploaded files are stored separately from application source code.
- Runtime logs and uploaded user content should not be committed to the repository.

## 9. Development Methodology

The project follows a hybrid Agile software development approach, utilizing Kanban for task organization and phased milestones for structured implementation.

Git and GitHub support collaborative source-code management, version control, and integration of team contributions.

The development process emphasizes modular implementation, maintainability, testing, and continuous improvement.

## 10. Project Team and Leadership

**Project Type:** University Software Engineering Team Project

**Team Size:** 6 Members

**Project Leadership:** Minase Mengesha — Project Leader

The project was developed collaboratively through team coordination, shared implementation responsibilities, and version-controlled development.

As Project Leader, Minase Mengesha coordinated project activities and took responsibility for guiding the development process and preparing the application for deployment and submission.

The project represents the collective work and contributions of the development team.

## 11. Security and Deployment Considerations

- Protect database and email credentials.
- Do not expose environment secrets in public repositories.
- Keep user-uploaded files separate from source-code version control.
- Use appropriate access controls for administrative functionality.
- Configure production server security before public deployment.
- The PHP built-in development server is intended for development and testing, not production hosting.

## 12. Repository and Project Information

**Project Name:** RightGuide

**Full Name:** Community-Driven Career Navigation Platform

**Project Category:** Software Engineering / Web Application

**Repository:** [GitHub Repository](https://github.com/minasemengesha/Community-Driven-Career-Navigation-Platform)

**Project Leader:** Minase Mengesha

**Team:** 6 Members

**License:** Refer to the `LICENCE` file included in the repository.

---

*RightGuide — Connecting learners with the resources and opportunities to grow in technology.*