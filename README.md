# CodeSense AI

A web-based AI coding assistant for explaining code, reviewing code, and suggesting improvements. It supports Python, Java, JavaScript, C and C++.

## Features
- Explain selected code in simple language
- Review code for likely bugs and readability issues
- Suggest improvements and optimized alternatives
- Copyable result panel
- Optional Anthropic Claude API integration
- Local heuristic fallback when no API key is configured

## Technology
- Node.js 18+
- Express
- HTML, CSS, JavaScript
- Anthropic Messages API (optional)

## Run
```bash
npm install
```
Copy `.env.example` to `.env` and add your Anthropic API key if you want AI-powered responses. Then:
```bash
npm start
```
Open `http://localhost:3000`.

Without an API key, the application uses a basic local rule-based analysis. It is not a substitute for a compiler, security scanner, or human code review.

## API
`POST /api/analyze`
```json
{
  "task": "explain",
  "language": "python",
  "code": "print('Hello')"
}
```
Tasks: `explain`, `review`, `improve`.
