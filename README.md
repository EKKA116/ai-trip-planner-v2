# ✈️ WanderAI — AI Travel Planner

A beginner-friendly Next.js app that generates complete AI-powered travel plans using Google Gemini.

---

## 🚀 Getting Started

### Step 1: Install Dependencies

```bash
npm install
```

### Step 2: Get Your Gemini API Key

1. Go to [Google AI Studio](https://aistudio.google.com/app/apikey)
2. Click **Create API Key**
3. Copy the key

### Step 3: Set Up Environment Variables

Create a `.env.local` file in the root of the project:

```bash
cp .env.local.example .env.local
```

Now open `.env.local` and replace `your_gemini_api_key_here` with your actual key:

```
GEMINI_API_KEY=AIzaSy...your_key_here
```

> ⚠️ NEVER commit `.env.local` to git. It's already in `.gitignore`.

### Step 4: Run the App

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 📁 Project Structure

```
travel-planner/
├── pages/
│   ├── index.js          # Main UI page (the form + results)
│   ├── _app.js           # App wrapper (imports global styles)
│   └── api/
│       └── plan.js       # Backend API route (calls Gemini)
├── styles/
│   └── globals.css       # Global CSS styles
├── .env.local.example    # Template for your API key
├── .env.local            # YOUR actual API key (create this!)
├── .gitignore            # Prevents secrets from being committed
└── package.json          # Project dependencies
```

---

## 🔑 How It Works

1. **User fills the form** on `pages/index.js`
2. **Form is submitted** → sends a POST request to `/api/plan`
3. **Backend route** (`pages/api/plan.js`) receives the data
4. **Gemini API is called** with a detailed travel prompt
5. **AI response is returned** to the frontend
6. **Results are displayed** in organized sections

---

## 🛠️ Built With

- [Next.js](https://nextjs.org/) — React framework
- [Google Gemini API](https://ai.google.dev/) — AI model
- Plain CSS (no external UI library needed)

---

## 💡 Tips for Beginners

- The `pages/api/` folder is special in Next.js — files here become backend API endpoints
- Environment variables in `.env.local` are only available on the server (never sent to the browser)
- The `useState` hook in React is used to store and update data in the component

---

## 📦 Build for Production

```bash
npm run build
npm start
```
