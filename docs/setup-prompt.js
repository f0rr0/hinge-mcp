const setupCopy = document.querySelector(".setup-copy");
const setupDetails = document.querySelector(".setup-prompt");
const setupPrompt = setupDetails.querySelector("textarea");
const setupStatus = document.querySelector(".setup-copy-status");

setupCopy.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(setupPrompt.value);
    setupStatus.textContent = "Copied. Paste it into your agent.";
  } catch {
    setupDetails.open = true;
    setupPrompt.focus();
    setupPrompt.select();
    setupStatus.textContent = "Copy the selected text and paste it into your agent.";
  }
});

setupCopy.hidden = false;
