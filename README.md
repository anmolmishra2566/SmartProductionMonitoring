# Smart Production Monitoring System (SPMS)

A full-stack manufacturing management platform designed to monitor production operations, track machine performance, manage quality inspections, and improve operational visibility through centralized analytics.

📸 Application Screenshots

1. Login & Authentication
![Login Page](screenshots/login.png)

2. Production Dashboard
![Production Dashboard](screenshots/dashboard.png)

![Dashboard Analytics](screenshots/dashboard-analytics.png)

3. Machine Monitoring
![Machine Monitoring](screenshots/machines.png)

4. Production Planning
![Production Plans](screenshots/production-plans.png)

5. Quality Inspection
![Quality Inspection](screenshots/quality.png)

6. Downtime Analysis
![Downtime Management](screenshots/downtime.png)

7. Inventory Management
![Inventory Management](screenshots/inventory.png)

8. OEE Analytics
![OEE Analytics](screenshots/oee.png)

🚀 Key Features

- Centralized Dashboard:Provides an overview of machines, products, production plans, quality inspections, downtime, and inventory.
- Machine Monitoring: Tracks machine status and supports operational status management.
- Production Planning: Organizes and monitors production plans and batches.
- Quality Management: Records inspections and tracks passed, rejected, and inspected quantities.
- Downtime Tracking:Records machine downtime incidents, categories, and duration.
- Inventory Management:Monitors raw material quantities and identifies low-stock materials.
- Real-Time Notifications: Uses Socket.IO to deliver operational alerts.
- OEE Analytics:Calculates machine-wise and overall factory performance using Availability, Performance, and Quality.
- Role-Based Access Control: Provides different access permissions for Admin, Manager, Supervisor, Operator, and Quality Inspector roles.
- Data Visualization: Uses interactive charts and dashboards to present operational insights.

📊 OEE Calculation Methodology

Overall Equipment Effectiveness (OEE) measures manufacturing efficiency through three components:

1. Availability

Availability = (Planned Production Time − Downtime) / Planned Production Time × 100

2. Performance

Performance = (Ideal Cycle Time × Total Produced) / Actual Operating Time × 100

3. Quality

Quality = (Total Produced − Rejected Quantity) / Total Produced × 100

Overall OEE

OEE = (Availability × Performance × Quality) / 10,000

The system presents these metrics through machine-wise comparisons and an overall factory summary. The current demonstration uses an assumed 8-hour (480-minute) planned shift per machine.

🛠️ Technology Stack

Frontend  --  React.js, Vite, CSS 
Backend  --  Node.js, Express.js 
Database  --  MongoDB, Mongoose 
Authentication  --  JWT, bcrypt 
Real-Time Communication and alert/notifications  --  Socket.IO 
Data Visualization  --  Recharts 
API Testing  --  Thunder Client 
Deployment  --  Vercel, Render 

🔐 Security & Access Control

- JWT-based authentication.
- Password hashing using bcrypt.
- Role-based authorization for protected routes.
- Protected API endpoints.
- Environment variables for sensitive configuration.

⚙️ Installation & Setup

1. Clone the repository

git clone https://github.com/anmolmishra2566/SmartProductionMonitoring
cd SmartProductionMonitoring

2. Backend setup

cd backend
npm install

Create a `.env` file inside the backend folder:

PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret

Start the backend:

npm run dev

3. Frontend setup

Open another terminal:

cd frontend
npm install

Create a `.env` file inside the frontend folder:

VITE_API_URL=http://localhost:5000/api

Start the frontend:

npm run dev

Open the local URL displayed by Vite in your browser.

🌐 Deployment

- Frontend: Vercel
- Backend: Render
- Database: MongoDB Atlas

🎯 Project Objective

To provide a centralized digital platform for monitoring manufacturing activities, identifying operational inefficiencies, tracking production quality, and supporting data-driven decision-making.

---

**Developed as a Full-Stack MERN Project**

