for (const button of document.querySelectorAll("[data-copy-target]")) {
  const target = document.getElementById(button.dataset.copyTarget);
  const status = button.nextElementSibling;
  let reset;

  button.addEventListener("click", async () => {
    const isPrompt = target instanceof HTMLTextAreaElement;
    const text = isPrompt ? target.value : target.textContent;

    try {
      await navigator.clipboard.writeText(text.trim());
    } catch {
      clearTimeout(reset);
      button.removeAttribute("data-copied");
      const disclosure = target.closest("details");
      if (disclosure) disclosure.open = true;
      target.focus();
      if (isPrompt) target.select();
      else document.getSelection()?.selectAllChildren(target);
      status.textContent = "Text selected. Use your copy shortcut.";
      return;
    }

    clearTimeout(reset);
    button.setAttribute("data-copied", "");
    status.textContent = "Copied to clipboard.";
    reset = setTimeout(() => {
      button.removeAttribute("data-copied");
      status.textContent = "";
    }, 2000);
  });

  button.hidden = false;
}
