const $ = (id) => document.getElementById(id);
$("analyse").addEventListener("click", async () => {
  const code = $("code").value;
  const task = $("task").value;
  const language = $("language").value;
  if (!code.trim()) { $("result").textContent = "Paste some code before analysing."; return; }
  $("analyse").disabled = true;
  $("analyse").textContent = "Analysing…";
  $("result").classList.remove("empty");
  $("result").textContent = "Working on your code…";
  $("mode").textContent = "";
  try {
    const response = await fetch("/api/analyze", {
      method: "POST", headers: {"Content-Type":"application/json"},
      body: JSON.stringify({task, language, code})
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Analysis failed.");
    $("result").textContent = data.result;
    $("mode").textContent = data.mode === "ai" ? "Powered by configured Anthropic API" : "Local heuristic mode · Configure an API key for AI-generated analysis";
  } catch (error) {
    $("result").textContent = error.message;
  } finally {
    $("analyse").disabled = false;
    $("analyse").textContent = "Analyse code →";
  }
});
$("clear").addEventListener("click", () => {
  $("code").value = ""; $("result").textContent = "Your analysis will appear here."; $("result").classList.add("empty"); $("mode").textContent = "";
});
$("copy").addEventListener("click", async () => {
  await navigator.clipboard.writeText($("result").textContent);
  $("copy").textContent = "Copied!";
  setTimeout(() => $("copy").textContent = "Copy", 1200);
});
