# 📅 AI Shift Scheduler

An intelligent, AI-powered restaurant scheduling and roster optimization dashboard. This application allows managers to define personnel, hourly wage constraints, and daily availability, and leverages the **Gemini 3.5 Flash** model via a secure Node.js/Express backend to generate optimized weekly schedules that strictly respect labor budgets and shift exclusions.

---

## 🚀 Key Features

*   **Global Budget Constraints**: Easily define and manage the maximum weekly budget in Euros (€), with quick-adjust buttons to scale limits up or down by €250.
*   **Interactive Staff Matrix**:
    *   Manage up to 5 primary employees.
    *   Customize employee names and hourly wages.
    *   Toggle individual weekday exclusions (Monday to Sunday) via an intuitive, visual letter-badge picker.
    *   Reset/clear employee rows with a single click.
*   **Console Logging Console**: Output the structured JSON configuration payload to the developer tools console for debugging and review.
*   **Gemini-Powered Optimization**:
    *   Automatic scheduling of daily shifts: **Opening**, **Mid**, and **Closing**.
    *   Strict enforcement of employee unavailable days.
    *   Intelligent shift distribution to maximize coverage while staying under or equal to the maximum weekly budget.
*   **7-Day Shift Grid Visualization**:
    *   Interactive calendar columns for each day of the week showing assigned shifts, personnel, hours, and individual shift cost calculations.
    *   Visual "Locked Out" pattern indicator for employees marked unavailable on specific days.
*   **Constraint Audit & Compliance Dashboard**:
    *   Real-time overview of total scheduled hours and total labor cost.
    *   Dynamic visual compliance indicators: **WITHIN CEILING BUDGET** (emerald) vs **EXCEEDED BUDGET LIMIT** (rose).
    *   Tabular breakdown of hours allocated and total cost generated per employee.
*   **Data Export**: Quick-action copy button to copy the generated schedule JSON format directly to the clipboard.

---

## 🛠️ Architecture & Tech Stack

*   **Frontend**: React (TypeScript), Vite, TailwindCSS (for sleek, dark-themed dashboard styling), and Lucide React (for premium icons).
*   **Backend**: Node.js, Express, tsx (TypeScript execute runtime), and esbuild.
*   **AI Integration**: Google GenAI REST API (`gemini-3.5-flash`) with structured JSON schemas for reliable, structured output parsing.

---

## ⚙️ Installation & Setup

### Prerequisites

Make sure you have [Node.js](https://nodejs.org/) installed (v18+ recommended).

### 1. Clone & Install Dependencies

Clone this repository and install the project dependencies:

```bash
git clone https://github.com/levin279/AI-Shift-scheduler.git
cd "AI shift scheduler"
npm install
```

### 2. Configure Environment Variables

Create a `.env.local` file in the root directory (or copy `.env.example`) and add your Gemini API key:

```env
GEMINI_API_KEY=your_actual_gemini_api_key_here
PORT=3001
```

### 3. Run the Application

Start both the client-side development server and the backend proxy server:

#### Start Frontend (Vite):
```bash
npm run dev
```
The frontend will run at `http://localhost:3000`.

#### Start Backend (Express):
```bash
npm run server
```
The server will run on port `3001` (or the port defined in your `.env.local`).

---

## 📦 Production Build & Deployment

To bundle the application for production deployment, run:

```bash
npm run build
```

This runs Vite's build for the static frontend assets and bundles `server.ts` into a single `server.js` file using `esbuild`.

To start the production server:
```bash
npm run start
```
The server runs in production mode, serving the static frontend directly from the `dist/` directory.

---

## 📄 License

This project is licensed under the MIT License.
