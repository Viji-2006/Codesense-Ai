require("dotenv").config();
const express = require("express");
const path = require("path");

const app = express();
app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

function localAnalysis(task, language, code) {
  const lines = code.split(/\r?\n/);
  const notes = [];
  if (code.length === 0) return "Please provide some code.";
  if (language === "python" && code.includes("== None")) notes.push("In Python, prefer `is None` over `== None`.");
  if (language === "python" && code.match(/except\s*:/)) notes.push("Avoid a bare `except:`; catch specific exception types.");
  if (code.includes("eval(")) notes.push("Review use of eval(); evaluating untrusted input can be dangerous.");
  if (code.includes("password") && code.match(/password\s*=\s*["']/i)) notes.push("Avoid hardcoding passwords or secrets in source code.");
  if (language === "javascript" && code.includes("==") && !code.includes("===")) notes.push("Consider strict equality (`===`) where appropriate.");
  if (code.split("{").length !== code.split("}").length) notes.push("The number of opening and closing braces differs; check block structure.");
  if (task === "explain") {
    return `Local analysis (no AI API key configured)\\n\\nLanguage: ${language}\\nLines: ${lines.length}\\nCharacters: ${code.length}\\n\\nThis tool can identify a few common patterns, but cannot reliably explain arbitrary code. Configure ANTHROPIC_API_KEY for an AI-generated explanation.`;
  }
  return `Local heuristic ${task}\\n\\n${notes.length ? notes.map((n,i)=>`${i+1}. ${n}`).join("\\n") : "No basic heuristic flags were detected."}\\n\\nThis is not a complete static analysis or security audit. Configure ANTHROPIC_API_KEY for AI-assisted feedback.`;
}

async function claudeAnalysis(task, language, code) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return localAnalysis(task, language, code);

  const taskText = {
    explain: "Explain what this code does in clear, beginner-friendly steps. Mention inputs, outputs and important logic.",
    review: "Review this code for bugs, edge cases, readability, performance and security concerns. Separate confirmed issues from possible concerns.",
    improve: "Suggest an improved version of this code. Explain the changes and preserve the original intended behavior."
  }[task];

  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01"
    },
    body: JSON.stringify({
      model: process.env.ANTHROPIC_MODEL || "claude-3-5-sonnet-latest",
      max_tokens: 1800,
      messages: [{ role: "user", content: `${taskText}\n\nProgramming language: ${language}\n\nCode:\n\`\`\`${language}\n${code}\n\`\`\`` }]
    })
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.message || "AI provider request failed");
  return (data.content || []).filter(x => x.type === "text").map(x => x.text).join("\n");
}

app.post("/api/analyze", async (req, res) => {
  const { task, language, code } = req.body || {};
  if (!["explain", "review", "improve"].includes(task)) return res.status(400).json({ error: "Invalid task." });
  if (!["python", "java", "javascript", "c", "cpp"].includes(language)) return res.status(400).json({ error: "Unsupported language." });
  if (typeof code !== "string" || code.trim().length < 1) return res.status(400).json({ error: "Paste code to analyse." });
  if (code.length > 30000) return res.status(400).json({ error: "Code is too long (maximum 30,000 characters)." });
  try {
    const result = await claudeAnalysis(task, language, code);
    res.json({ result, mode: process.env.ANTHROPIC_API_KEY ? "ai" : "local" });
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

app.get("/api/health", (req, res) => res.json({ status: "ok", aiConfigured: Boolean(process.env.ANTHROPIC_API_KEY) }));
const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`CodeSense AI running at http://localhost:${port}`));
