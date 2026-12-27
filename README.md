# SSC Master Ai (35)

App Name: SSC Master AI (E-Test Paper)

👉 Type: Education + AI App

👉 Target: SSC Students (All Boards Bangladesh)

🧩 1. Full App Structure (সব Screen)

🔹 1. Splash Screen

👉 App open হলে দেখাবে:

Logo (Book + AI icon)

Text: SSC Master AI

Loading animation

🔹 2. Login Screen

👉 Features:

Google Sign-in

Guest Mode

👉 ব্যবহার:

Firebase Authentication

🔹 3. Home Screen (Main Dashboard)

👉 Options:

Select Board (Dhaka, Comilla, Rajshahi…)

Select Subject (Math, English…)

Select Year (2015–2024)

👉 Buttons:

🔵 Find Questions

🟠 Practice Test

👉 নিচে:

Recent Questions

🔍 4. Search / Question List Screen

👉 Features:

Search bar

Filter:

Board

Subject

Year

👉 Output:

প্রশ্নের list

📄 5. Question Detail Screen

👉 দেখাবে:

Question

Answer

Step-by-step explanation

👉 AI Button:

“Explain with AI”

👉 ব্যবহার:

OpenAI API

🤖 6. Ask AI Screen (Chat System)

👉 Features:

ChatGPT style UI

User প্রশ্ন করবে

AI answer দিবে

👉 Example:

“Math solve করো”

“Grammar explain করো”

📝 7. Practice Test Screen

👉 Features:

MCQ + CQ test

Timer

Submit button

👉 শেষে:

Result

Score

Correct / Wrong

📊 8. Result & Analysis Screen

👉 দেখাবে:

Score (e.g. 8/10)

Weak topic

Suggestion

👉 AI বলবে: 👉 “তুমি Algebra improve করো”

👤 9. Profile Screen

👉 Features:

Name + Photo

Progress

Saved Questions

Logout

🗄️ 2. Database System

👉 ব্যবহার করো:

Firebase Firestore

📂 Database Structure

boards/

   dhaka/

      2022/

         math/

            q1:

              question: ""

              answer: ""

              explanation: ""

🤖 3. AI System (Core Feature)

👉 Use:

OpenAI API

🔹 AI কাজ করবে:

Question solve

Explanation

Weak topic detect

🔹 Prompt Example:

Solve this SSC math question step by step in Bangla:

[question]

🛠️ 4. Tech Stack (Best Choice)

📱 Frontend

👉 Flutter (easy + fast)

👉 অথবা Kotlin (Android)

🧠 Backend

👉 Firebase (No coding backend)

🤖 AI

👉 OpenAI API

🔄 5. App Flow (User Journey)

Open App

   ↓

Login

   ↓

Select Board + Subject + Year

   ↓

Question List

   ↓

Click Question

   ↓

Answer + AI Explanation

🎨 6. UI Design Rules (Professional look)

👉 Color:

Blue Gradient (Primary)

White (Background)

👉 Style:

Rounded buttons

Shadow cards

Clean typography

👉 Inspiration:

ChatGPT style UI

🔥 7. Advanced Features (Pro Version)

👉 Image scan → question solve

👉 Voice input

👉 Offline mode 

এপপস এর নাম: SSC Master 

এখানে ai কে বোর্ড এর নাম লিখে দিলে সেই বোর্ড এর প্রশ্ন সহ উওর দিয়ে দিবে।

This project was built with [Lovable](https://lovable.dev).

## Voice assistant

The full-screen voice assistant uses the browser Speech Recognition API when available and falls back to authenticated server transcription when the browser does not support it and `MediaRecorder` is available. Voice questions are sent through the existing chat endpoint so the selected model, conversation history, and voice-session credit rules remain in effect. Replies use the existing streamed speech queue and server/device text-to-speech fallback. Provider credentials remain server-side.

Microphone access requires a secure browser context (normally HTTPS) and the user's permission. Android WebView/PWA behavior depends on the host's microphone and `MediaRecorder` support; physical Android devices have not been validated as part of this change.

Chat image uploads continue through the authenticated chat vision path. Use `/suggest <topic>` in chat to request practical study exercises; this uses the normal chat credit policy and does not claim exam predictions.

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/0618daf8-4f26-4c89-be41-ea978ba5e3b3).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
