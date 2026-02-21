

Network Monitoring System (NMS)
A full-stack **Network Monitoring System** built with modern web technologies for monitoring network nodes, tracking uptime, and managing system configurations with role-based access control.

## Project Structure
.
├── client/    → Next.js Frontend
├── backend/   → Node.js + Express Backend
└── README.md  → Project Overview

## Architecture Overview

* **Frontend**: Next.js 14 + TypeScript + Tailwind + shadcn/ui
* **Backend**: Node.js + Express + Prisma + MySQL
* **Authentication**: JWT-based with role-based authorization
* **Database**: MySQL (via Prisma ORM)

## Key Features

*  Secure JWT Authentication
*  Role-Based Access (Admin / User)
* Real-Time Monitoring Dashboard
* Node Management (CRUD)
* Activity Logs & System Monitoring
* Configurable Monitoring Settings
* Secure API with validation & middleware

## Detailed Documentation

For complete setup instructions and technical documentation:

* **Frontend Documentation**
  See: client/README.md

* **Backend Documentation**
  See: backend/README.md

Each contains:

* Installation steps
* Environment configuration
* API details
* Database setup
* Development workflow

## Quick Start (High-Level)

git clone [https://github.com/fabianmakhdoomi/project-NMT.git](https://github.com/fabianmakhdoomi/project-NMT.git)
cd project-NMT

Then follow setup instructions inside:

client/
backend/


## How It Works

1. Backend runs on port `4000`
2. Frontend runs on port `3000`
3. Frontend communicates with backend via REST APIs
4. Authentication handled using JWT tokens
5. Prisma manages database interactions

## Tech Stack

**Frontend**

* Next.js
* TypeScript
* Tailwind CSS
* shadcn/ui
* Recharts

**Backend**

* Node.js
* Express
* Prisma ORM
* MySQL
* Zod Validation
  
##  Repository Purpose

This repository contains the complete source code for the Network Monitoring System, including:

* Full frontend application
* RESTful backend API
* Database schema & migrations
* Authentication system
* Monitoring & logging modules

## Future Enhancements

* SNMP integration
* Real-time WebSocket monitoring
* Email/SMS alerting system
* Docker containerization
* CI/CD pipeline

## License

This project is licensed under the MIT License.

